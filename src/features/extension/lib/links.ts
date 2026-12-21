export const CONNECT_PATH = "/extension/connect";
export const POST_PARAM = "post";
export const POST_RESUME_PARAM = "resume";
// Only a studio link carrying it starts tailoring.
export const POST_START_PARAM = "start";

const SAVED_HASH = "saved-";

export function savedPostBoardPath(postId: string): string {
  return `/dashboard/applications#${SAVED_HASH}${encodeURIComponent(postId)}`;
}

export function savedPostFromHash(hash: string): string | null {
  const value = decodeURIComponent(hash.replace(/^#/, ""));
  return value.startsWith(SAVED_HASH) ? value.slice(SAVED_HASH.length) || null : null;
}

// Fill with Otto for a Free account: the app's own upgrade path, on Pro.
export const FILL_UPGRADE_PATH = "/account?upgrade=1&plan=pro&interval=month";
