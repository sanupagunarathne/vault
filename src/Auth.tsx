import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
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
  const [mode, setMode] = useState("login"),
    [shown, reveal] = useState(false);
  function switchMode(m: string) {
    msg("");
    reveal(false);
    setMode(m);
  }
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
  const heading = reset
    ? "New password"
    : mode === "register"
      ? "Create your account"
      : mode === "forgot"
        ? "Reset your password"
        : "Welcome back";
  return (
    <main className="entry-page">
      <div className="vista">
        <div className="wordmark">
          <img src="./vault.svg" alt="" />
          Vault
        </div>
        <div className="headline">
          Your money,
          <br />
          made simple.
        </div>
        <p>Track spending, grow savings and see what’s yours to spend.</p>
      </div>
      <div className="entry-panel">
        {!cloud && !setup ? (
          <div className="intro">
            <h1>Get started</h1>
            <p>
              Explore Vault with a temporary workspace. Your entries disappear
              when you refresh.
            </p>
            <Button onClick={() => enter(true)}>
              Try a temporary workspace <ArrowRight size={18} />
            </Button>
            <button onClick={() => configure(true)}>Connect Supabase</button>
          </div>
        ) : !cloud ? (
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
        ) : (
          <form
            onSubmit={handleSubmit(async ({ email, password }) => {
              const auth = cloud!.auth;
              const { error } = await (reset
                ? auth.updateUser({ password })
                : mode === "register"
                  ? auth.signUp({ email, password })
                  : mode === "forgot"
                    ? auth.resetPasswordForEmail(email)
                    : auth.signInWithPassword({ email, password }));
              msg(error?.message || "Check your email for next steps.");
              if (!error) recover(false);
            })}
          >
            <h1>{heading}</h1>
            <p>
              {reset
                ? "Choose a new password to continue."
                : mode === "forgot"
                  ? "Enter your email to receive a reset link."
                  : mode === "register"
                    ? "Start tracking your money in one place."
                    : "Sign in to your Vault account."}
            </p>
            {!reset && (
              <label>
                Email
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  {...register("email")}
                />
              </label>
            )}
            {(reset || mode !== "forgot") && (
              <div className="pass">
                <label htmlFor="pass">Password</label>
                <input
                  id="pass"
                  autoComplete={
                    reset || mode === "register"
                      ? "new-password"
                      : "current-password"
                  }
                  type={shown ? "text" : "password"}
                  required
                  placeholder="Enter your password"
                  {...register("password")}
                />
                <button
                  type="button"
                  aria-label={shown ? "Hide password" : "Show password"}
                  onClick={() => reveal(!shown)}
                >
                  {shown ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            )}
            {!reset && mode === "login" && (
              <button
                className="text-link forgot"
                type="button"
                onClick={() => switchMode("forgot")}
              >
                Forgot password?
              </button>
            )}
            <p role="status">{message}</p>
            <Button disabled={formState.isSubmitting}>
              {formState.isSubmitting
                ? "Please wait…"
                : reset
                  ? "Save password"
                  : mode === "register"
                    ? "Create account"
                    : mode === "forgot"
                      ? "Send reset link"
                      : "Sign in"}{" "}
              <ArrowRight size={18} />
            </Button>
            {!reset && (
              <div className="switch">
                {mode === "login" ? "New to Vault? " : ""}
                <button
                  type="button"
                  className="text-link"
                  onClick={() =>
                    switchMode(mode === "login" ? "register" : "login")
                  }
                >
                  {mode === "login" ? "Create an account" : "Back to sign in"}
                </button>
              </div>
            )}
            <div className="trust" title={new URL(url).hostname}>
              <LockKeyhole size={14} /> Secure sign-in with Supabase
            </div>
          </form>
        )}
      </div>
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
        <div className="wordmark">
          <img src="./vault.svg" alt="" />
          Vault
        </div>
        <h1>Let’s get started</h1>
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
          First account
          <input name="nameAccount" defaultValue="Cash" required />
        </label>
        <label>
          Opening balance
          <input name="balance" defaultValue="0" required />
        </label>
        <details>
          <summary>More options</summary>{" "}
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
        </details>
        <Button>Create workspace</Button>
        <details>
          <summary>Restore a backup</summary>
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
        </details>
        <p role="alert">{error}</p>
      </form>
    </main>
  );
}
