const APP_PAGES = /^\/(?:studio|dashboard|account|login)(?:\/|$)/;

export function isAppPage(pathname: string): boolean {
  return APP_PAGES.test(pathname);
}
