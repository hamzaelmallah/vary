import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthForm } from "@/components/account/AuthForm";
import { VMark } from "@/components/brand/Logo";

export async function generateMetadata({ params }: PageProps<"/[locale]/login">): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "meta" }))("login"), robots: { index: false } };
}

export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("auth");
  const next = typeof sp.next === "string" ? sp.next : "/account";
  return (
    <div className="mx-auto max-w-md px-4 pt-36">
      <VMark className="h-8 w-12" title={null} />
      <h1 className="display mt-8 mb-10 text-2xl">{t("signInTitle")}</h1>
      {sp.error && <p role="alert" className="mb-6 text-sm text-danger">{t("invalid")}</p>}
      <AuthForm mode="login" next={next} />
    </div>
  );
}
