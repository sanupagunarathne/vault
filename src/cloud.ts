import { createClient } from "@supabase/supabase-js";

import { valid } from "./connection";
export const url =
  import.meta.env.VITE_SUPABASE_URL || globalThis.localStorage?.vaultURL || "";
const key =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  globalThis.localStorage?.vaultKey ||
  "";
export const cloud =
  typeof window !== "undefined" && valid(url, key)
    ? createClient(url, key, { auth: { storage: sessionStorage } })
    : null;
