import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLoginVariant } from "@/features/account/components/sign-in/login-heading";
import { ROUTES } from "@/components/site/routes";
import { requirePublished } from "@/i18n/publish";
import { LoginScreen, loginMetadata } from "@/features/auth/components/login-screen";

export async function generateMetadata(): Promise<Metadata> {
  return loginMetadata();
}

export default async function LoginVariantPage({
  params,
}: {
  params: Promise<{ variant: string }>;
}) {
  await requirePublished(ROUTES.login);
  const { variant } = await params;
  if (!isLoginVariant(variant)) notFound();
  return <LoginScreen variant={variant} />;
}
