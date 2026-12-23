import { PGlite } from "@electric-sql/pglite";
import schema from "../supabase/migrations/001_vault.sql?raw";
import type { Entry } from "./data";

// This session exists entirely in memory, with no access to the hosted journal.
async function start() {
  const db = new PGlite();
  const uid = crypto.randomUUID();
  await db.exec(
    `create role authenticated; create role anon;
 create schema auth; grant usage on schema auth to authenticated;
 create table auth.users(id uuid primary key);
 insert into auth.users values('${uid}');
 create function auth.uid() returns uuid language sql as 'select ''${uid}''::uuid';` +
      schema +
      "set role authenticated;",
  );
  return db;
}
let session: ReturnType<typeof start> | undefined;
async function database() {
  try {
    return await (session ??= start());
  } catch (error) {
    session = undefined;
    throw error;
  }
}
export async function readGuest() {
  const db = await database();
  const { rows } = await db.query<Entry>(
    "select id,day::text,kind,amount::float8,account,destination,fund,details,related,replaces,acknowledged,created_at::text from journal order by created_at desc,id",
  );
  return rows;
}
export async function writeGuest(rows: Entry[]) {
  const db = await database();
  await db.query(
    `insert into journal(id,kind,day,amount,account,destination,fund,details,acknowledged,replaces,related)
 select id,kind,day,amount,account,destination,fund,details,coalesce(acknowledged,false),replaces,related from jsonb_populate_recordset(null::journal,$1)`,
    [JSON.stringify(rows)],
  );
}
