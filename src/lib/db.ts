import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { Pool, type PoolClient } from "pg";
import { required } from "./env";

let pool: Pool | undefined;
let ready: Promise<void> | undefined;

function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: required("DATABASE_URL", process.env.DATABASE_URL),
      max: 5,
    });
    // Without a listener, a dropped idle connection would crash the process.
    pool.on("error", (error) => console.error("Idle database client", error));
    attachDatabasePool(pool);
  }
  return pool;
}

async function transaction<T>(run: (client: PoolClient) => Promise<T>) {
  const client = await getPool().connect();
  let broken = false;
  try {
    await client.query("begin");
    const result = await run(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => {
      broken = true;
    });
    throw error;
  } finally {
    client.release(broken);
  }
}

/** Creates the tables on first use, so there is no migration step to run. */
function ensureTables() {
  ready ??= transaction(async (client) => {
    // Two cold starts at once would otherwise race to create them.
    await client.query("select pg_advisory_xact_lock(7203115)");
    await client.query(`
      create table if not exists trips (
        id text primary key,
        name text not null,
        currency text not null,
        created_at timestamptz not null default now()
      );
      create table if not exists members (
        id text primary key,
        trip_id text not null references trips (id) on delete cascade,
        name text not null,
        position integer generated always as identity
      );
      create index if not exists members_trip on members (trip_id);
      create table if not exists expenses (
        id text primary key,
        trip_id text not null references trips (id) on delete cascade,
        kind text not null,
        description text not null,
        amount bigint not null check (amount > 0),
        paid_by text not null references members (id),
        split_mode text not null,
        splits jsonb not null,
        spent_on text not null,
        created_at timestamptz not null default now()
      );
      create index if not exists expenses_trip on expenses (trip_id);
    `);
  }).catch((error) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

export async function withDb<T>(run: (client: PoolClient) => Promise<T>) {
  await ensureTables();
  return transaction(run);
}
