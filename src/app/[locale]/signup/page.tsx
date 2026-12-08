import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthForm } from "@/components/account/AuthForm";
import { VMark } from "@/components/brand/Logo";

export async function generateMetadata({ params }: PageProps<"/[locale]/signup">): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "meta" }))("signup"), robots: { index: false } };
}

export default async function SignupPage({ params, searchParams }: PageProps<"/[locale]/signup">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("auth");
  const next = typeof sp.next === "string" ? sp.next : "/account";
  return (
    <div className="mx-auto max-w-md px-4 pt-36">
      <VMark className="h-8 w-12" title={null} />
      <h1 className="display mt-8 mb-10 text-2xl">{t("signUpTitle")}</h1>
      <AuthForm mode="signup" next={next} />
    </div>
  );
}
