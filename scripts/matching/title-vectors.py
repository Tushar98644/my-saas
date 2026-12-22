"""JobBERT-v2 job-title vectors for matching (docs/matching.md).

Runs the ONNX build of TechWolf/JobBERT-v2 (MIT) on the CPU: mean pooling, then the model's
"anchor" dense layer for titles, then a fixed basis that keeps 256 of its 1024 dimensions, stored
as int8. Never runs on a user request: the daily workflow calls it.

  python3 scripts/matching/title-vectors.py fetch MODEL_DIR
  python3 scripts/matching/title-vectors.py fit MODEL_DIR IN.json      (IN.json: scripts/matching/title-vectors.ts;
      writes the basis and occupations, so every stored title is then embedded again)
  python3 scripts/matching/title-vectors.py embed MODEL_DIR IN.json OUT.json [--known DIR] [--seconds N]
      (--known: what follow left there, not embedded again; --seconds: starts no new block of titles after that long,
      and writes those done)
  python3 scripts/matching/title-vectors.py follow MODEL_DIR DIR STOP
      (beside the merge, title-vectors-ci.ts tradeTitles: embeds DIR/waiting.json, read again before every block, into
      DIR/block-N.json files, until the file STOP is there)

Needs onnxruntime, tokenizers, numpy and safetensors (pip install -r scripts/matching/title-vectors.txt).
"""

import base64
import glob
import json
import os
import sys
import time
import urllib.request

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
BASIS = os.path.join(HERE, "title-vectors.basis")
OCCUPATIONS = os.path.join(ROOT, "src", "data", "job-titles", "vectors.json")

DIMS = 256
TOP_OCCUPATIONS = 3
BATCH = 128
# Embedded in the order asked, a block at a time; a block's titles go by length, so a batch is not padded to one long
# title among short ones.
BLOCK = 4096
MAX_TOKENS = 48

# Pinned so every day's vectors come from the same weights as the stored basis.
ONNX_REPO = ("onnx-community/JobBERT-v2-ONNX", "c684fd620bf6673f19c713ce30a1a5fb6f169f27")
MODEL_FILES = {
    "onnx/model_int8.onnx": ONNX_REPO,
    "tokenizer.json": ONNX_REPO,
    "anchor.safetensors": ("TechWolf/JobBERT-v2", "a480476925abdf9d97621e56aa38abbb572fe343"),
}
ANCHOR_PATH = "2_Asym/140216480444672_Dense/model.safetensors"


def fetch(model_dir):
    for name, (repo, revision) in MODEL_FILES.items():
        target = os.path.join(model_dir, name)
        if os.path.exists(target):
            continue
        os.makedirs(os.path.dirname(target), exist_ok=True)
        path = ANCHOR_PATH if name == "anchor.safetensors" else name
        url = f"https://huggingface.co/{repo}/resolve/{revision}/{path}"
        print(f"Downloading {url}", file=sys.stderr)
        urllib.request.urlretrieve(url, target + ".part")
        os.replace(target + ".part", target)


class Model:
    def __init__(self, model_dir):
        import onnxruntime as ort
        from safetensors.numpy import load_file
        from tokenizers import Tokenizer

        self.tokenizer = Tokenizer.from_file(os.path.join(model_dir, "tokenizer.json"))
        self.tokenizer.enable_truncation(max_length=MAX_TOKENS)
        pad = self.tokenizer.token_to_id("<pad>")
        self.tokenizer.enable_padding(pad_id=pad, pad_token="<pad>")
        options = ort.SessionOptions()
        options.intra_op_num_threads = int(os.environ.get("TITLE_VECTOR_THREADS", "4"))
        self.session = ort.InferenceSession(
            os.path.join(model_dir, "onnx", "model_int8.onnx"),
            options,
            providers=["CPUExecutionProvider"],
        )
        dense = load_file(os.path.join(model_dir, "anchor.safetensors"))
        self.weight = dense["linear.weight"]
        self.bias = dense["linear.bias"]

    def embed(self, texts):
        out = []
        for start in range(0, len(texts), BATCH):
            batch = self.tokenizer.encode_batch(texts[start : start + BATCH])
            ids = np.array([item.ids for item in batch], dtype=np.int64)
            mask = np.array([item.attention_mask for item in batch], dtype=np.int64)
            hidden = self.session.run(None, {"input_ids": ids, "attention_mask": mask})[0]
            weights = mask[..., None].astype(np.float32)
            pooled = (hidden * weights).sum(1) / np.clip(weights.sum(1), 1e-9, None)
            vectors = np.tanh(pooled @ self.weight.T + self.bias)
            out.append(vectors / np.linalg.norm(vectors, axis=1, keepdims=True))
        return np.concatenate(out) if out else np.zeros((0, self.weight.shape[0]), np.float32)


def read_basis():
    return np.fromfile(BASIS, dtype="<f4").reshape(DIMS, -1)


def project(vectors, basis):
    cut = vectors @ basis.T
    return cut / np.clip(np.linalg.norm(cut, axis=1, keepdims=True), 1e-9, None)


def to_int8(vectors):
    peak = np.clip(np.abs(vectors).max(axis=1, keepdims=True), 1e-9, None)
    return np.round(vectors / peak * 127).astype(np.int8)


def from_int8(codes):
    floats = codes.astype(np.float32)
    return floats / np.clip(np.linalg.norm(floats, axis=1, keepdims=True), 1e-9, None)


def read_occupations():
    with open(OCCUPATIONS) as file:
        data = json.load(file)
    codes = np.frombuffer(base64.b64decode(data["vectors"]), dtype=np.int8)
    return data["codes"], from_int8(codes.reshape(len(data["codes"]), DIMS))


def fit(model_dir, source):
    """Fits the basis on occupation names and a sample of job titles, then writes each
    occupation's centre: its names weighted twice, Otto's own names and its shortest aliases."""
    with open(source) as file:
        data = json.load(file)
    model = Model(model_dir)
    texts, owners, weights = [], [], []
    for code, entry in data["occupations"].items():
        for text in entry["names"]:
            texts.append(text)
            owners.append(code)
            weights.append(2.0)
        for text in entry["others"]:
            texts.append(text)
            owners.append(code)
            weights.append(1.0)
    started = time.time()
    occupation_vectors = model.embed(texts)
    sample_vectors = model.embed(data["sample"])
    print(
        f"Embedded {len(texts) + len(data['sample'])} texts in {time.time() - started:.0f} s",
        file=sys.stderr,
    )
    stacked = np.concatenate([occupation_vectors, sample_vectors]).astype(np.float64)
    _, _, right = np.linalg.svd(stacked, full_matrices=False)
    basis = right[:DIMS].astype("<f4")
    basis.tofile(BASIS)

    codes = list(data["occupations"].keys())
    index = {code: i for i, code in enumerate(codes)}
    centres = np.zeros((len(codes), occupation_vectors.shape[1]), np.float64)
    for vector, code, weight in zip(occupation_vectors, owners, weights):
        centres[index[code]] += weight * vector
    centres /= np.clip(np.linalg.norm(centres, axis=1, keepdims=True), 1e-9, None)
    cut = to_int8(project(centres, basis))
    with open(OCCUPATIONS, "w") as file:
        json.dump(
            {
                "source": "TechWolf/JobBERT-v2 (MIT) over O*NET 31.0 and ESCO v1.2.1 occupation names",
                "dims": DIMS,
                "codes": codes,
                "vectors": base64.b64encode(cut.tobytes()).decode("ascii"),
            },
            file,
            separators=(",", ":"),
        )
        file.write("\n")


def nearest(vectors, centres, top):
    sims = vectors @ centres.T
    best = np.argsort(-sims, axis=1)[:, :top]
    return best, np.take_along_axis(sims, best, axis=1)


class Embedder:
    def __init__(self, model_dir):
        self.model = Model(model_dir)
        self.basis = read_basis()
        self.codes, self.centres = read_occupations()

    def rows(self, keys):
        block = sorted(keys, key=len)
        vectors = to_int8(project(self.model.embed(block), self.basis))
        occupations, near = nearest(from_int8(vectors), self.centres, TOP_OCCUPATIONS)
        return [
            [
                key,
                base64.b64encode(vectors[i].tobytes()).decode("ascii"),
                [self.codes[j] for j in occupations[i]],
                [round(float(x), 4) for x in near[i]],
            ]
            for i, key in enumerate(block)
        ]


def write(target, rows):
    # Whole or not at all: a run ended half way through leaves no file.
    with open(target + ".part", "w") as file:
        json.dump({"dims": DIMS, "vectors": rows}, file, separators=(",", ":"))
    os.replace(target + ".part", target)


def report(embedded, started, more=""):
    seconds = time.time() - started
    print(
        f"Embedded {embedded} titles in {seconds:.1f} s ({seconds / max(embedded, 1) * 1000:.1f} s per 1,000){more}",
        file=sys.stderr,
    )


def embed(model_dir, source, target, known=None, limit=None):
    started = time.time()
    with open(source) as file:
        asked = json.load(file)["keys"]
    done = {}
    for name in glob.glob(os.path.join(known, "block-*.json")) if known else []:
        with open(name) as file:
            done.update((row[0], row) for row in json.load(file)["vectors"])
    rows = [done[key] for key in asked if key in done]
    keys = [key for key in asked if key not in done]
    embedder = Embedder(model_dir) if keys else None
    embedded = 0
    for start in range(0, len(keys), BLOCK):
        if limit is not None and time.time() - started >= limit:
            break
        block = embedder.rows(keys[start : start + BLOCK])
        rows += block
        embedded += len(block)
    write(target, rows)
    left = len(keys) - embedded
    report(embedded, started, f", {len(rows) - embedded} known already, {left} left for the next run")


def follow(model_dir, folder, stop):
    embedder = Embedder(model_dir)
    asked = os.path.join(folder, "waiting.json")
    # A block is listed as waiting until the merge has saved it.
    done = set()
    working = blocks = 0
    while not os.path.exists(stop):
        keys = []
        if os.path.exists(asked):
            with open(asked) as file:
                keys = [key for key in json.load(file)["keys"] if key not in done][:BLOCK]
        if not keys:
            time.sleep(5)
            continue
        started = time.time()
        write(os.path.join(folder, f"block-{blocks}.json"), embedder.rows(keys))
        done.update(keys)
        blocks += 1
        working += time.time() - started
    report(len(done), time.time() - working)


def option(name):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else None


def main():
    if len(sys.argv) < 3:
        print(__doc__, file=sys.stderr)
        sys.exit(1)
    step, model_dir = sys.argv[1], sys.argv[2]
    if step == "fetch":
        fetch(model_dir)
    elif step == "fit":
        fit(model_dir, sys.argv[3])
    elif step == "embed":
        seconds = option("--seconds")
        embed(
            model_dir,
            sys.argv[3],
            sys.argv[4],
            known=option("--known"),
            limit=float(seconds) if seconds else None,
        )
    elif step == "follow":
        follow(model_dir, sys.argv[3], sys.argv[4])
    else:
        print(__doc__, file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
