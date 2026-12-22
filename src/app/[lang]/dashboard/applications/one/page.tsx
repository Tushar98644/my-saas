import { pageTitle } from "../../page-title";

export const generateMetadata = () => pageTitle("application");

// One file for every application (next.config.ts, APPLICATION_VIEW): the browser reads which one from the address.
export default function Page() {
  return null;
}
