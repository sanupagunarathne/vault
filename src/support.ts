import { z } from "zod";
import type { Entry } from "./data";
import { decimal } from "./ledger";
import { shift } from "./analysis";
export function advance(day: string, frequency: string) {
  if (frequency === "Weekly") return shift(day, 7);
  const date = new Date(day),
    n = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(
    date.getUTCMonth() +
      (frequency === "Quarterly" ? 3 : frequency === "Yearly" ? 12 : 1),
  );
  const last = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(last, n));
  return date.toISOString().slice(0, 10);
}
export function download(name: string, data: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([data], { type: "application/octet-stream" }),
  );
  a.download = "vault-" + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export function csv(rows: Entry[]) {
  return [
    "Date,Type,Amount,Account,Destination,Fund,Description,Category,Merchant,Tags",
    ...rows.map((r) =>
      [
        r.day,
        r.kind,
        decimal(BigInt(r.amount)),
        r.account,
        r.destination,
        r.fund,
        r.details.description,
        r.details.category,
        r.details.merchant,
        r.details.tags,
      ]
        .map(
          (x) =>
            '"' +
            String(x || "")
              .replace(/^[\s]*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    ),
  ].join("\r\n");
}
const schema = z.array(
  z.object({
    id: z.uuid(),
    day: z.iso.date(),
    kind: z.string(),
    amount: z.number().int().nonnegative().max(999999999999999),
    account: z.string(),
    destination: z.string(),
    fund: z.string(),
    related: z.uuid().nullish(),
    replaces: z.uuid().nullish(),
    acknowledged: z.boolean(),
    details: z.record(z.string(), z.string()),
  }),
);
export function restore(text: string) {
  const data = schema.parse(JSON.parse(text)).reverse();
  if (data[0]?.kind !== "profile" || !data.some((r) => r.kind === "opening"))
    throw Error("Invalid workspace");
  return data.map((r) => ({
    ...r,
    related: r.related || undefined,
    replaces: r.replaces || undefined,
  }));
}
