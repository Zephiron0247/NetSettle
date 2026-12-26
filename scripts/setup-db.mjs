import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL); // same database the app uses

// Remove the old tables.
await sql`drop table if exists settlements, invoices, members`;

// Who is who, inside each group.
await sql`create table members (
  group_id text not null, name text not null, address text not null,
  primary key (group_id, name))`;

// The bills.
await sql`create table invoices (
  id integer generated always as identity primary key,
  group_id text not null, debtor text not null, creditor text not null,
  cents integer not null check (cents > 0),
  settled boolean not null default false,
  check (debtor <> creditor))`;

// Settlements and their approvals.
await sql`create table settlements (
  id integer generated always as identity primary key,
  group_id text not null, xdr text not null, payers text[] not null,
  signed text[] not null default '{}', bill_ids integer[] not null, hash text)`;

console.log("Tables ready");