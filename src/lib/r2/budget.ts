// R2's free plan takes 1M writes (class A operations) a month. Every writer counts its own here, in blocks noted
// before they are used, so runs side by side and runs that stop half way are all counted. The count is in the note's
// name (usage/<day>/<writer>-<n>_<writes>), so one listing reads them all. Counted over the last 31 days, which holds
// for any billing month. Past the limit only the job database's own save still writes.

export const R2_MONTH_WRITES = 800_000;
export const USAGE_PREFIX = "usage/";
const DAY = 24 * 60 * 60 * 1_000;
const DAYS = 31;
// Small first, so a run of a few writes isn't counted as a thousand.
const BLOCKS = [50, 250, 1_000] as const;

export class R2BudgetError extends Error {
  constructor(
    readonly used: number,
    limit: number,
  ) {
    super(
      `R2: ${used} writes in the last ${DAYS} days with this run, over our own limit of ${limit} (the free plan has 1M): nothing more was written.`,
    );
    this.name = "R2BudgetError";
  }
}

export type UsageNotes = {
  keys(): Promise<string[]>;
  note(key: string): Promise<void>;
  drop(key: string): Promise<void>;
};

const dayOf = (at: number) => new Date(at).toISOString().slice(0, 10);

export class R2Budget {
  private used: Promise<number> | null = null;
  private left = 0;
  private blocks = 0;
  private reserving: Promise<void> | null = null;

  constructor(
    private readonly notes: UsageNotes,
    private readonly writer: string,
    private readonly limit = R2_MONTH_WRITES,
    private readonly now = Date.now,
  ) {}

  private async read(): Promise<number> {
    const oldest = dayOf(this.now() - DAYS * DAY);
    let sum = 0;
    for (const key of await this.notes.keys()) {
      const found = /^usage\/(\d{4}-\d\d-\d\d)\/.+_(\d+)$/.exec(key);
      if (!found) continue;
      if (found[1]! < oldest) await this.notes.drop(key);
      else sum += Number(found[2]);
    }
    return sum;
  }

  // Throws when this many writes more would pass the limit: asked before a run's first write, so it is all or nothing.
  async room(planned: number): Promise<void> {
    const used = (await (this.used ??= this.read())) + planned;
    if (used > this.limit) throw new R2BudgetError(used, this.limit);
  }

  private async reserve(essential: boolean): Promise<void> {
    const size = BLOCKS[Math.min(this.blocks, BLOCKS.length - 1)]!;
    const used = (await (this.used ??= this.read())) + size;
    if (used > this.limit && !essential) throw new R2BudgetError(used, this.limit);
    const at = dayOf(this.now());
    await this.notes.note(`${USAGE_PREFIX}${at}/${this.writer}-${this.blocks}_${size}`);
    this.blocks += 1;
    this.used = Promise.resolve(used);
    this.left += size;
  }

  // One write, counted before it is sent.
  async spend(essential = false): Promise<void> {
    while (this.left <= 0)
      await (this.reserving ??= this.reserve(essential).finally(() => (this.reserving = null)));
    this.left -= 1;
  }
}
