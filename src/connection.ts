export const valid = (url: string, key: string) =>
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
  /^sb_publishable_[a-zA-Z0-9_-]+$/.test(key);

export async function checkConnection(url: string, key: string) {
  if (!valid(url, key))
    throw Error(
      "Use the HTTPS Supabase project URL and an sb_publishable_ key.",
    );
  const options = {
    headers: { apikey: key },
    redirect: "error" as const,
    signal: AbortSignal.timeout(12000),
  };
  const auth = await fetch(url + "/auth/v1/settings", options);
  if (!auth.ok)
    throw Error(
      "Supabase Auth rejected the connection (" +
        auth.status +
        "). Check the project and publishable key.",
    );
  if (!(await auth.json()).external?.email)
    throw Error("Enable the email provider in Supabase Authentication.");
  const result = await fetch(
    url + "/rest/v1/journal?select=id&limit=0",
    options,
  );
  if (result.status === 404)
    throw Error(
      "The journal was not found. Check the 001_vault.sql migration and Data API settings.",
    );
  if (result.ok)
    throw Error(
      "Anonymous journal queries are allowed. Verify the VAULT migration and table permissions before connecting.",
    );
  if (
    ![401, 403].includes(result.status) ||
    (await result.json()).code !== "42501"
  )
    throw Error(
      "Could not verify journal permissions. Check Supabase Data API access.",
    );
}
