/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly DATABASE_URL: string;
  readonly JWT_SECRET: string;
  readonly RESEND_API_KEY?: string;
  readonly EMAIL_FROM?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
