/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** z. B. https://abcd1234.supabase.co – fehlt er, ist die Synchronisierung aus. */
  readonly VITE_SUPABASE_URL?: string;
  /** Öffentlicher «anon»-Schlüssel des Supabase-Projekts. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
