import { sum } from "./ledger";
import type { Entry } from "./data";
export function shift(day: string, n: number) {
  return new Date(Date.parse(day) + 86400000 * n).toISOString().slice(0, 10);
}
const mean = (ns: bigint[]) =>
  ns.length ? ns.reduce((a, b) => a + b, 0n) / BigInt(ns.length) : 0n;
function median(ns: bigint[]) {
  const sorted = ns.toSorted((a, b) => Number(a - b));
  return mean(
    sorted.slice(
      Math.floor((ns.length - 1) / 2),
      Math.floor(ns.length / 2) + 1,
    ),
  );
}
export function analyze(rows: Entry[], day: string, threshold: bigint) {
  const expenses = rows
    .filter((r) => r.kind === "expense" && r.day <= day)
    .sort(
      (a, b) =>
        a.day.localeCompare(b.day) ||
        (a.created_at || "").localeCompare(b.created_at || ""),
    );
  const ns = expenses.map((r) => BigInt(r.amount)),
    daily = new Map<string, bigint>(),
    shops = new Map<string, Entry[]>();
  for (const r of expenses) {
    daily.set(r.day, (daily.get(r.day) || 0n) + BigInt(r.amount));
    const name = r.details.merchant?.trim().toLowerCase();
    if (name) shops.set(name, [...(shops.get(name) || []), r]);
  }
  const series = Array.from(
    { length: 56 },
    (_, i) => daily.get(shift(day, i - 55)) || 0n,
  );
  const recent = series.slice(-28),
    velocity = mean(recent);
  const enough =
    !!expenses.length &&
    expenses[0].day <= shift(day, -27) &&
    recent.filter(Boolean).length >= 7;
  const forecast =
    enough &&
    expenses[0].day <= shift(day, -55) &&
    series.slice(0, 28).filter(Boolean).length >= 7;
  const error = (window: number) =>
    mean(
      recent.map((v, i) => {
        const diff = v - mean(series.slice(i + 28 - window, i + 28));
        return diff < 0n ? -diff : diff;
      }),
    );
  const history = new Map<string, bigint[]>();
  const anomalies = expenses.filter((r) => {
    const k = r.details.category || "Other",
      prev = history.get(k) || [];
    history.set(k, [...prev, BigInt(r.amount)].slice(-30));
    if (prev.length < 10) return false;
    const mid = median(prev),
      mad = median(prev.map((v) => (v > mid ? v - mid : mid - v)));
    return BigInt(r.amount) > mid + 4n * mad && BigInt(r.amount) > 2n * mid;
  });
  const recurring = [...shops].filter(([, list]) => {
    const [a, b, c] = list.slice(-3);
    if (!c || a.amount !== b.amount || b.amount !== c.amount) return false;
    const gap = (Date.parse(b.day) - Date.parse(a.day)) / 86400000;
    return (
      gap >= 6 &&
      Math.abs((Date.parse(c.day) - Date.parse(b.day)) / 86400000 - gap) <= 3
    );
  });
  const micro = expenses.filter((r) => BigInt(r.amount) <= threshold);
  return {
    count: ns.length,
    avg: mean(ns),
    median: median(ns),
    micro: sum(micro),
    small: micro.length,
    shops,
    recurring,
    anomalies,
    velocity: enough ? velocity : null,
    prior: forecast ? mean(series.slice(0, 28)) : null,
    errors: forecast ? [error(7), error(28)] : null,
    week: mean(series.slice(-7)),
  };
}
export function comparison(rows: Entry[], day: string) {
  const start = day.slice(0, 7) + "-01",
    last = shift(start, -1),
    prior = last.slice(0, 7) + "-01";
  const days = Math.min(+day.slice(-2), +last.slice(-2));
  const gross = (from: string) =>
    sum(
      rows.filter((r) => r.day >= from && r.day <= shift(from, days - 1)),
      "expense",
    );
  return {
    days,
    current: gross(start),
    previous: rows.some((r) => r.kind === "opening" && r.day <= prior)
      ? gross(prior)
      : null,
  };
}
export function projection(rows: Entry[], day: string, cash: bigint) {
  const daily = new Map<string, bigint>();
  // Scheduled postings are projected separately from discretionary history.
  for (const r of rows)
    if (r.kind === "expense" && !r.related && r.day <= day)
      daily.set(r.day, (daily.get(r.day) || 0n) + BigInt(r.amount));
  const values = [7, 14, 30, 90].map((n) => {
    const start = shift(day, 1 - n);
    const sample = [...daily].filter(([d]) => d >= start);
    return {
      days: n,
      rate:
        rows.some((r) => r.kind === "opening" && r.day <= start) &&
        sample.length >= Math.min(n, 7)
          ? sample.reduce((v, [, x]) => v + x, 0n) / BigInt(n)
          : null,
    };
  });
  const rate = values[2].rate;
  const scenarios: Record<string, string> = {};
  if (rate && rate > 0n) {
    const dues = rows
      .filter((r) => r.kind === "payment")
      .map((r) => ({ ...r }));
    const scheduled = new Map<string, bigint>();
    for (const r of dues) {
      let due = r.day;
      const end = shift(day, 365);
      while (due <= end) {
        const d = due < day ? day : due;
        scheduled.set(d, (scheduled.get(d) || 0n) + BigInt(r.amount));
        if (
          !["Weekly", "Monthly", "Quarterly", "Yearly"].includes(
            r.details.frequency,
          )
        )
          break;
        due = advance(due, r.details.frequency);
      }
    }
    for (const pct of [80, 100, 120]) {
      let remaining = cash,
        days = 0;
      while (days < 365) {
        remaining -=
          (rate * BigInt(pct) + 99n) / 100n +
          (scheduled.get(shift(day, days)) || 0n);
        if (remaining < 0n) break;
        days++;
      }
      scenarios[pct + "%"] = days === 365 ? "365+" : String(days);
    }
  }
  return { values, scenarios };
}
import { advance } from "./support";
