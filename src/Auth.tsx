import { Button } from "./components/ui/button";
import { restore } from "./support";
import { useForm } from "react-hook-form";
import { useEffect, useState, type ReactNode } from "react";
import { checkConnection } from "./connection";
import { cloud, url } from "./cloud";
import { entry, minor, today, themes, type Entry } from "./data";
export function Auth({ children }: { children: (uid: string) => ReactNode }) {
  const [guest, enter] = useState(false),
    [setup, configure] = useState(false);
  const [checking, setChecking] = useState(false);
  const [uid, set] = useState(""),
    [message, msg] = useState(""),
    [reset, recover] = useState(false);
  const { register, handleSubmit, formState } = useForm<{
    email: string;
    password: string;
  }>();
  useEffect(() => {
    const sub = cloud?.auth.onAuthStateChange((event, s) => {
      set(s?.user.id || "");
      if (event === "PASSWORD_RECOVERY") recover(true);
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  if (uid && !reset) return children(uid);
  if (guest) return children("guest");
  if (!cloud && !setup)
    return (
      <main className="landing">
        <div className="hero">
          <strong>◈　VAULT</strong>
          <h1>
            Know what’s yours
            <br /> <em>to spend.</em>
          </h1>
          <p>
            Track daily expenses, set money aside for investments and see how
            long your balance could last.
          </p>
          <div className="tools">
            <Button onClick={() => enter(true)}>
              Try a temporary workspace →
            </Button>
            <button onClick={() => configure(true)}>Connect Supabase</button>
          </div>
          <small>
            Temporary entries stay in this tab and disappear on refresh.
          </small>
        </div>
        <svg aria-hidden="true" viewBox="0 0 500 540" fill="none">
          {Array.from({ length: 32 }, (_, i) => (
            <rect
              key={i}
              x={70 + i * 4.7}
              y={90 + i * 4.7}
              width={360 - i * 9.4}
              height={360 - i * 9.4}
              rx={65 - i * 1.7}
              stroke="currentColor"
              opacity={0.28 + i * 0.02}
              transform={"rotate(" + (45 + i * 2.6) + " 250 270)"}
            />
          ))}
        </svg>
      </main>
    );
  if (!cloud)
    return (
      <main className="gate">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget),
              host = String(data.get("host")).trim().replace(/\/$/, ""),
              key = String(data.get("key")).trim();
            setChecking(true);
            msg("");
            try {
              await checkConnection(host, key);
              localStorage.vaultURL = host;
              localStorage.vaultKey = key;
              location.reload();
            } catch (error) {
              msg(
                error instanceof Error
                  ? error.message
                  : "Could not connect to Supabase.",
              );
            } finally {
              setChecking(false);
            }
          }}
        >
          <strong>◈　VAULT</strong>
          <h1>Connect your workspace</h1>
          <p>
            Use your own Supabase project with the VAULT migration installed.
            Only enter the public client key.
          </p>
          <label>
            Project URL
            <input
              type="url"
              required
              name="host"
              placeholder="https://project.supabase.co"
            />
          </label>
          <label>
            Publishable key
            <input required name="key" placeholder="sb_publishable_…" />
          </label>
          <p role="alert">{message}</p>
          <Button disabled={checking}>
            {checking ? "Checking…" : "Connect"}
          </Button>{" "}
          <button
            type="button"
            disabled={checking}
            onClick={() => configure(false)}
          >
            Back
          </button>
        </form>
      </main>
    );
  return (
    <main className="gate">
      <form
        onSubmit={handleSubmit(async ({ email, password }, e) => {
          const op = (e?.nativeEvent as SubmitEvent).submitter?.textContent;
          const auth = cloud!.auth;
          const { error } = await (reset
            ? auth.updateUser({ password })
            : op === "Register"
              ? auth.signUp({ email, password })
              : op === "Reset password"
                ? auth.resetPasswordForEmail(email)
                : auth.signInWithPassword({ email, password }));
          msg(error?.message || "Check your email for next steps.");
          if (!error) recover(false);
        })}
      >
        <strong>◈　VAULT</strong>
        <h1>{reset ? "New password" : "Personal finance"}</h1>
        <small>{new URL(url).hostname}</small>
        {!reset && (
          <label>
            Email
            <input type="email" required {...register("email")} />
          </label>
        )}
        <label>
          Password
          <input type="password" {...register("password")} />
        </label>
        <fieldset disabled={formState.isSubmitting}>
          <Button>{reset ? "Save password" : "Sign in"}</Button>
          {!reset && (
            <>
              <button>Register</button>
              <button>Reset password</button>
            </>
          )}
        </fieldset>
        <p role="status">{message}</p>
      </form>
    </main>
  );
}
export type Save = (rows: Entry[]) => Promise<void>;
export function Welcome({ save }: { save: Save }) {
  const [error, msg] = useState("");
  return (
    <main className="gate">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<
            string,
            string
          >;
          try {
            const day = today(d.zone);
            const rows = [
              entry("profile", day, d),
              {
                ...entry("opening", day),
                amount: minor(d.balance),
                account: d.nameAccount.trim(),
              },
            ];
            if (d.reserve.trim())
              rows.push({ ...entry("reserve", day), fund: d.reserve.trim() });
            await save(rows);
          } catch (e) {
            msg(String(e));
          }
        }}
      >
        <strong>◈　VAULT　 /　 01</strong>
        <h1>Set up your workspace</h1>
        <label>
          Display name
          <input name="name" required />
        </label>
        <label>
          Currency
          <select name="currency">
            {["LKR", "USD", "EUR", "GBP", "INR", "AUD"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Timezone
          <input name="zone" required defaultValue="Asia/Colombo" />
        </label>
        <label>
          Profile
          <select name="profile">
            {[
              "Student",
              "Fixed income",
              "Irregular income",
              "Mixed income",
              "Existing savings only",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          First account
          <input name="nameAccount" defaultValue="Cash" required />
        </label>
        <label>
          Opening balance
          <input name="balance" defaultValue="0" required />
        </label>
        <label>
          Investment reserve (optional)
          <input name="reserve" />
        </label>
        <label>
          Theme
          <select name="theme">
            {themes.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <Button>Create workspace</Button>
        <label>
          Restore into empty workspace
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file && confirm("Import all entries from this backup?"))
                try {
                  await save(restore(await file.text()));
                } catch (e) {
                  msg(String(e));
                }
            }}
          />
        </label>
        <p role="alert">{error}</p>
      </form>
    </main>
  );
}
