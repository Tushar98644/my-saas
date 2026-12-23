import { LOGIN_VARIANTS } from "@/features/account/components/sign-in/login-heading";
import { ROUTES } from "@/components/site/routes";
import { languagesOf, lightPage } from "@/lean/app/route";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = async () =>
  (await languagesOf(ROUTES.login)).flatMap(({ lang }) =>
    LOGIN_VARIANTS.map((variant) => ({ lang, variant })),
  );
export const GET = lightPage("(site)/login/[variant]");
