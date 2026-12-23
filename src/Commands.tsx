import { EyeOff, Search } from "lucide-react";
import { routes } from "./routes";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { create } from "zustand";
import { themes } from "./data";
import { type Actions, position, investment } from "./ledger";
import { Modal, Ledger } from "./Transactions";
import { parse } from "./parser";
import { shift } from "./analysis";
export const usePrivacy = create<{ hidden: boolean }>(() => ({
  hidden: false,
}));
const colors = [
  "101122 1B1D33 C4AEFF 8FB3FF",
  "090E13 121C23 34D399 60A5FA",
  "080E1C 141E32 60A5FA 2DD4BF",
  "141210 25201B E5A15A D0BA9E",
  "100D18 211A2D A78BFA 22D3EE",
  "101316 21262B DCE5EE 8EA9C0",
  "061820 102B36 22D3EE 34D399",
];
export const shortcuts = [0, "expense", "received", 1, 4, 3, 7, 2, 5, 8];
export function Commands({
  pages,
  theme,
  settings,
  ...a
}: Actions & { pages: string[]; theme: string; settings: boolean }) {
  const [visible, show] = useState(false),
    [input, type] = useState(""),
    [error, msg] = useState(""),
    [history, store] = useState<string[]>([]);
  const [keys, enable] = useState(localStorage.keysEnabled === "yes");
  const navigate = useNavigate();
  function action(item: number | string) {
    show(false);
    type("");
    msg("");
    if (typeof item === "number") navigate(routes[item]);
    else if (item === "Privacy") usePrivacy.setState({ hidden: true });
    else a.open(item);
  }
  function paint(t: string) {
    colors[themes.indexOf(t)]
      ?.split(" ")
      .forEach((c, i) =>
        document.documentElement.style.setProperty(
          "--" + ["bg", "card", "accent", "blue"][i],
          "#" + c,
        ),
      );
  }
  useEffect(() => {
    paint(localStorage.vaultTheme || theme);
  }, [theme]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        usePrivacy.setState((s) => ({ hidden: !s.hidden }));
        return;
      }
      if (
        document.querySelector("dialog[open]") ||
        usePrivacy.getState().hidden
      )
        return;
      if (e.ctrlKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show(true);
        return;
      }
      if (
        keys &&
        !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName) &&
        /^F([1-9]|10)$/.test(e.key)
      ) {
        e.preventDefault();
        action(shortcuts[+e.key.slice(1) - 1]);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const query = input.trim().toLowerCase(),
    commands = [
      ...pages,
      "expense",
      "received",
      "transfer",
      "allocate",
      "goal",
      "Privacy",
    ];
  const matches = commands.filter((c) => c.toLowerCase().includes(query));
  const now = a.day,
    monday = shift(now, -((new Date(now).getUTCDay() + 6) % 7));
  const start = query.endsWith("this week")
    ? monday
    : query.endsWith("this month")
      ? now.slice(0, 7) + "-01"
      : "";
  const results = a.rows.filter(
    (r) =>
      r.kind === "expense" &&
      r.day >= start &&
      (!query.includes("food") || r.details.category === "Food"),
  );
  if (query.includes("largest")) results.sort((a, b) => b.amount - a.amount);
  return (
    <>
      <button
        title="Search and commands (Ctrl K)"
        aria-label="Search and commands"
        onClick={() => show(true)}
      >
        <Search size={18} />
      </button>
      <button
        title="Hide values"
        aria-label="Hide values"
        onClick={() => action("Privacy")}
      >
        <EyeOff size={18} />
      </button>
      {settings && (
        <section>
          <label>
            Theme
            <select
              defaultValue={localStorage.vaultTheme || theme}
              onChange={(e) => {
                localStorage.vaultTheme = e.target.value;
                paint(e.target.value);
              }}
            >
              {themes.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={keys}
              onChange={() => {
                localStorage.keysEnabled = keys ? "no" : "yes";
                enable(!keys);
              }}
            />{" "}
            Function keys
          </label>
          <details>
            <summary>Keyboard shortcuts</summary>
            {shortcuts.map((v, i) => (
              <p key={i}>
                F{i + 1} · {typeof v === "number" ? pages[v] : v}
              </p>
            ))}
            Ctrl Shift H · Privacy / Esc · Close
          </details>
        </section>
      )}
      {visible && (
        <Modal close={() => show(false)}>
          <h2>Command terminal</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (query && matches.length) {
                action(
                  pages.includes(matches[0])
                    ? pages.indexOf(matches[0])
                    : matches[0],
                );
                return;
              }
              if (!query || query.startsWith("show ")) return;
              try {
                const seed = parse(input, a.rows, a.day);
                store([input, ...history.slice(0, 9)]);
                show(false);
                type("");
                a.open(seed.kind, seed);
              } catch (e) {
                msg(String(e));
              }
            }}
          >
            <input
              autoFocus
              className="w-full"
              aria-label="Command"
              value={input}
              onChange={(e) => {
                type(e.target.value);
                msg("");
              }}
              placeholder="spent 450 on lunch using cash"
            />
            <p role="alert">{error}</p>
          </form>
          {matches.map((c) => (
            <button
              key={c}
              onClick={() => action(pages.includes(c) ? pages.indexOf(c) : c)}
            >
              {c}
            </button>
          ))}
          {query.startsWith("show ") &&
            (query === "show available balance" ? (
              <p>{a.money(position(a.rows).spendable)}</p>
            ) : query === "show my investment reserves" ? (
              <p>{a.money(investment(a.rows))}</p>
            ) : /^show (food |largest )?expenses( this (week|month))?$/.test(
                query,
              ) ? (
              <Ledger
                {...a}
                rows={results}
                open={(...args) => {
                  show(false);
                  a.open(...args);
                }}
              />
            ) : (
              <p>Try show expenses this week</p>
            ))}
          <h2>Suggestions</h2>
          {[
            ...history,
            "spent 450 on lunch using cash",
            "show expenses this week",
            "show available balance",
          ].map((x, i) => (
            <button key={i} onClick={() => type(x)}>
              {x}
            </button>
          ))}
        </Modal>
      )}
    </>
  );
}
