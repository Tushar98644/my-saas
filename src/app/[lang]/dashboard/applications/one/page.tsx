import { pageTitle } from "../../page-title";

export const generateMetadata = () => pageTitle("application");

// One file for every application: the browser reads which one from the address.
export default function Page() {
  return null;
}
