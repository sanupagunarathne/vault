import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
test("owner isolation, append only, atomic constraints and retries", async () => {
  const db = new PGlite();
  const a = crypto.randomUUID(),
    b = crypto.randomUUID();
  await db.exec(
    `create role authenticated;create role anon;create schema auth;grant usage on schema auth to authenticated; create table auth.users(id uuid primary key);insert into auth.users values('${a}'),('${b}');create function auth.uid() returns uuid language sql as 'select current_setting(''app.uid'')::uuid';` +
      readFileSync("supabase/migrations/001_vault.sql", "utf8") +
      `set role authenticated; set app.uid='${a}'`,
  );
  const post = (
    kind: string,
    amount: number,
    id = crypto.randomUUID(),
    related: string | null = null,
    replaces: string | null = null,
  ) =>
    db.query(
      `insert into journal(id,day,kind,amount,account,fund,details,related,replaces) values($1,current_date,$2,$3,'Cash','CSE','{"zone":"Asia/Colombo"}',$4,$5)`,
      [id, kind, amount, related, replaces],
    );
  await post("profile", 0);
  await post("opening", 100);
  await post("reserve", 0);
  const id = crypto.randomUUID();
  await post("expense", 40, id);
  await expect(post("expense", 40, id)).rejects.toThrow(/duplicate/);
  await expect(post("allocate", 61)).rejects.toThrow(/Insufficient/);
  await expect(post("refund", 41, undefined, id)).rejects.toThrow(/refund/);
  await post("expense", 20, undefined, null, id);
  expect(
    (await db.query("select amount::int from effective where kind='expense'"))
      .rows,
  ).toEqual([{ amount: 20 }]);
  await expect(db.exec("delete from journal")).rejects.toThrow();
  await db.exec(`set app.uid='${b}'`);
  expect((await db.query("select * from journal")).rows).toHaveLength(0);
  await post("profile", 0);
  await expect(post("void", 0, undefined, null, id)).rejects.toThrow(
    /correction/,
  );
  await db.close();
}, 30000);
test("bulk onboarding and complete financial sequence in PostgreSQL", async () => {
  const db = new PGlite(),
    uid = crypto.randomUUID();
  await db.exec(
    `create role authenticated; create role anon;create schema auth;grant usage on schema auth to authenticated;create table auth.users(id uuid primary key); insert into auth.users values('${uid}');create function auth.uid() returns uuid language sql as 'select ''${uid}''::uuid';` +
      readFileSync("supabase/migrations/001_vault.sql", "utf8") +
      "set role authenticated;",
  );
  const make = (kind: string, amount: number, account = "Cash") => ({
    id: crypto.randomUUID(),
    kind,
    amount,
    account,
    details: { zone: "Asia/Colombo" },
    destination: "Bank",
    fund: "Invest",
    related: null as string | null,
  });
  const insert = (...rows: ReturnType<typeof make>[]) =>
    db.query(
      `insert into journal(id,kind,amount,account,details,destination,fund,related,day) select id,kind,amount,account,details,destination,fund,related,current_date from jsonb_populate_recordset(null::journal,$1)`,
      [JSON.stringify(rows)],
    );
  await insert(
    make("profile", 0),
    make("opening", 1000000),
    make("opening", 0, "Bank"),
    make("reserve", 0),
  );
  const expense = make("expense", 45000);
  await insert(make("received", 500000));
  await insert(make("allocate", 300000));
  await insert(expense);
  await insert(make("transfer", 200000));
  await insert(make("withdraw", 50000));
  await insert(make("deploy", 100000));
  await insert({ ...make("refund", 10000), related: expense.id });
  await expect(insert(make("withdraw", 150001))).rejects.toThrow(
    /Insufficient/,
  );
  await expect(insert(make("expense", 1215001))).rejects.toThrow(/Shortfall/);
  await expect(insert(make("transfer", 1, "Bank"))).rejects.toThrow(/another/);
  const { rows } = await db.query<import("./data").Entry>(
    "select *, amount::int as amount from effective",
  );
  const { position, totals } = await import("./ledger");
  expect(position(rows)).toEqual({
    liquid: 1365000n,
    spendable: 1215000n,
    reserved: 150000n,
    deployed: 100000n,
  });
  expect(totals(rows)).toMatchObject({ net: 35000n, received: 500000n });
  await db.close();
}, 30000);
