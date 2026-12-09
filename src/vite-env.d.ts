/// <reference types="vite/client" />

declare const __SITE_URL__: string;

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_SITE_URL?: string;
  readonly VITE_WHATSAPP_NUMBER?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
