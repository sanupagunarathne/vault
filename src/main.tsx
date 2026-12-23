import { routes } from "./routes";
import { Accounts } from "./Accounts";
import { initialize, Preferences } from "./preferences";
import { Calendar as MonthView } from "./Calendar";
import { Reports } from "./Reports";
import { Plans } from "./Plans";
import { download } from "./support";
import { Commands, usePrivacy } from "./Commands";
import { Insights } from "./Insights";
import { Funds } from "./Funds";
import { createRoot } from "react-dom/client";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { HashRouter, NavLink, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  PiggyBank,
  Activity,
  Target,
  Calendar,
  FileText,
  Settings,
  LogOut,
  Plus,
  Menu,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { Auth, Welcome, type Save } from "./Auth";
import { cloud } from "./cloud";
import { load, post, today, entry, type Entry } from "./data";
import { active, decimal, kinds, type Actions } from "./ledger";
import { Editor, Ledger } from "./Transactions";
import { Dashboard } from "./Dashboard";
import "./style.css";
const client = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });
const pages = [
  "Overview",
  "Transactions",
  "Accounts",
  "Investment Reserve",
  "Insights",
  "Budgets",
  "Calendar",
  "Reports",
  "Settings",
];
const icons = [
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  PiggyBank,
  Activity,
  Target,
  Calendar,
  FileText,
  Settings,
];
function Workspace({ uid }: { uid: string }) {
  const guest = uid === "guest";
  const q = useQuery({
    queryKey: ["journal", uid],
    queryFn: guest ? async () => (await import("./guest")).readGuest() : load,
    networkMode: guest ? "always" : "online",
  });
  const save: Save = async (rows) => {
    if (!guest && !navigator.onLine) throw Error("Offline. Reconnect to save.");
    if (guest) await (await import("./guest")).writeGuest(rows);
    else await post(rows);
    await q.refetch();
  };
  if (q.error && !q.data)
    return (
      <section role="alert">
        {q.error.message}
        <button onClick={() => q.refetch()}>Retry</button>
      </section>
    );
  if (!q.data)
    return (
      <main aria-busy="true">
        <p>
          {q.fetchStatus === "paused"
            ? "Offline. Reconnect to continue."
            : "Loading journal…"}
        </p>
        <section className="animate-pulse h-44" />
      </main>
    );
  return (
    <>
      {guest && (
        <div className="guest-note">
          Temporary workspace · Refreshing clears all entries.{" "}
          <button
            onClick={() => {
              if (confirm("Discard this temporary workspace?"))
                location.reload();
            }}
          >
            Exit
          </button>
        </div>
      )}
      {q.error && (
        <section role="alert">
          Last refresh failed. Data may be stale. {q.error.message}
          <button onClick={() => q.refetch()}>Retry</button>
        </section>
      )}
      {q.data.length ? (
        <Shell guest={guest} raw={q.data} save={save} />
      ) : (
        <Welcome save={save} />
      )}
    </>
  );
}
function Shell({
  raw,
  save,
  guest,
}: {
  raw: Entry[];
  save: Save;
  guest: boolean;
}) {
  const rows = active(raw),
    profile = rows.find((r) => r.kind === "profile")!.details,
    day = today(profile.zone);
  const route = routes.indexOf(useLocation().pathname);
  const page = pages[route] ? route : 0;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  const [seed, set] = useState<Entry>(),
    [account, choose] = useState(""),
    [start, from] = useState(""),
    [end, to] = useState("");
  const privateMode = usePrivacy((s) => s.hidden);
  const money = (n: bigint) =>
    privateMode ? "••••" : profile.currency + " " + decimal(n);
  const open: Actions["open"] = (kind, initial = {}, edit = false) => {
    const item = entry(kind, day);
    set({
      ...item,
      ...(kind === "void" ? {} : initial),
      kind,
      id: item.id,
      replaces: edit ? initial.id : undefined,
    });
  };
  const a = { rows, day, money, open };
  const accounts = rows
    .filter((r) => r.kind === "opening")
    .map((r) => r.account);
  const [menu, showMenu] = useState(false);
  const [collapsed, toggle] = useState(false);
  const [online, connected] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => connected(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  const selected = rows.filter(
    (r) =>
      r.kind !== "profile" &&
      (!account || [r.account, r.destination].includes(account)) &&
      r.day >= start &&
      (!end || r.day <= end),
  );
  if (privateMode) return <Lock />;
  return (
    <div className={collapsed ? "shell collapsed" : "shell"}>
      <aside
        className={menu ? "expanded" : ""}
        onKeyDown={(e) => {
          if (e.key === "Escape") showMenu(false);
        }}
      >
        <button aria-label="Toggle sidebar" onClick={() => toggle(!collapsed)}>
          <img alt="" src="./vault.svg" width="31" />
          {!collapsed && "Vault"}
        </button>

        {pages.map((name, i) => {
          const Icon = icons[i];
          return (
            <NavLink
              onClick={() => showMenu(false)}
              aria-label={name}
              title={name}
              key={name}
              to={routes[i]}
            >
              <Icon size={17} />
              <span className="nav-label">{name}</span>
            </NavLink>
          );
        })}
        <button
          className="menu-toggle"
          aria-expanded={menu}
          onClick={() => {
            toggle(false);
            showMenu(!menu);
          }}
        >
          {menu ? <X size={17} /> : <Menu size={17} />}{" "}
          {menu ? "Close" : "More"}
        </button>
        <small className="mt-auto">{online ? "● Online" : "○ Offline"}</small>
        {!guest && (
          <button
            className="signout"
            title="Sign out"
            onClick={async () => {
              const { error } = await cloud!.auth.signOut({ scope: "local" });
              if (error) alert(error.message);
              else client.clear();
            }}
          >
            <LogOut size={16} /> {!collapsed && "Sign out"}
          </button>
        )}
      </aside>
      <main>
        <header>
          <div>
            <small>
              {profile.name} · {day}
            </small>
            <h1>{pages[page]}</h1>
          </div>
          <div className="utilities">
            <Commands
              {...a}
              pages={pages}
              theme={profile.theme}
              settings={page === 8}
            />
            {page !== 0 && page !== 1 && page !== 8 && (
              <button className="primary" onClick={() => open("expense")}>
                <Plus size={16} /> Expense
              </button>
            )}
          </div>
        </header>
        <motion.div
          transition={{
            duration: document.documentElement.classList.contains("quiet")
              ? 0
              : 0.16,
          }}
          key={page}
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 1 }}
        >
          {[0, 1, 7].includes(page) && (
            <details className="filter-panel">
              <summary>
                {account || "All accounts"} ·{" "}
                {start || end
                  ? [start || "Start", end || "Today"].join(" – ")
                  : "All dates"}
                　⌄
              </summary>
              <div className="tools">
                <select
                  aria-label="Filter account"
                  value={account}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="">All accounts</option>
                  {accounts.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <input
                  aria-label="From"
                  type="date"
                  value={start}
                  onChange={(e) => from(e.target.value)}
                />
                <input
                  aria-label="To"
                  type="date"
                  value={end}
                  onChange={(e) => to(e.target.value)}
                />
                <button
                  onClick={() => {
                    from("");
                    to("");
                    choose("");
                  }}
                >
                  Clear
                </button>
                <button
                  onClick={() => {
                    from(day.slice(0, 7) + "-01");
                    to(day);
                  }}
                >
                  This month
                </button>
              </div>
            </details>
          )}
          {page === 8 && <Preferences />}
          {page === 8 && (
            <section>
              <h2>Private backup</h2>
              <p>Contains unencrypted financial history. Store securely.</p>
              <button
                onClick={() => download("journal.json", JSON.stringify(raw))}
              >
                Download JSON
              </button>
              <details>
                <summary>Audit trail</summary>
                {raw
                  .filter((r) => r.kind !== "profile")
                  .map((r) => (
                    <p key={r.id}>
                      {r.created_at} · {r.id} · {r.kind}{" "}
                      {money(BigInt(r.amount))}{" "}
                      {r.replaces && " replaces " + r.replaces}
                    </p>
                  ))}
              </details>
            </section>
          )}
          {page === 5 && <Plans {...a} save={save} budget />}
          {page === 6 && <MonthView {...a} />}
          {page === 6 && <Plans {...a} save={save} />}
          {page === 7 && (
            <Reports
              scope={[
                account || "All accounts",
                start || "Beginning",
                end || "Latest",
              ].join(" · ")}
              {...a}
              rows={selected}
            />
          )}
          {page === 4 && !privateMode && <Insights {...a} />}
          {page === 3 && <Funds {...a} />}

          {page === 0 && <Dashboard {...a} selected={selected} />}
          {page === 0 &&
            rows.some((r) => ["payment", "expected"].includes(r.kind)) && (
              <Plans {...a} save={save} brief />
            )}
          {page === 1 && (
            <>
              <div className="tools">
                {kinds.map((k) => (
                  <button key={k} onClick={() => open(k)}>
                    +{" "}
                    {(
                      { received: "Income", opening: "Account" } as Record<
                        string,
                        string
                      >
                    )[k] || k}
                  </button>
                ))}
              </div>
              <Ledger {...a} rows={selected} />
            </>
          )}
          {page === 2 && <Accounts {...a} />}
        </motion.div>
      </main>
      {seed && (
        <Editor
          key={seed.id}
          {...a}
          seed={seed}
          save={save}
          close={() => set(undefined)}
        />
      )}
    </div>
  );
}
initialize();
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <Auth>
      {(uid) => (
        <HashRouter>
          <Workspace key={uid} uid={uid} />
        </HashRouter>
      )}
    </Auth>
  </QueryClientProvider>,
);

function Lock() {
  const unlock = () => usePrivacy.setState({ hidden: false });
  return (
    <main className="gate">
      <button
        onKeyDown={(e) => {
          if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "h") {
            e.preventDefault();
            unlock();
          }
        }}
        autoFocus
        onClick={unlock}
      >
        Privacy mode · Reveal workspace
      </button>
    </main>
  );
}
