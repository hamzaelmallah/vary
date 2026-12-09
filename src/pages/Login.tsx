import { useSearchParams } from "react-router";
import { AuthForm, safeNext } from "@/components/account/AuthForm";
import { VMark } from "@/components/brand/Logo";
import { useTranslations } from "@/i18n";
import { Seo } from "@/lib/head";

export default function LoginPage() {
  const t = useTranslations("auth");
  const tm = useTranslations("meta");
  const [sp] = useSearchParams();
  return (
    <div className="mx-auto max-w-md px-4 pt-36">
      <Seo title={tm("login")} description={tm("description")} path="/login" noindex />
      <VMark className="h-8 w-12" title={null} />
      <h1 className="display mt-8 mb-10 text-2xl">{t("signInTitle")}</h1>
      {sp.get("error") && <p role="alert" className="mb-6 text-sm text-danger">{t("linkExpired")}</p>}
      <AuthForm mode="login" next={safeNext(sp.get("next"))} />
    </div>
  );
}
