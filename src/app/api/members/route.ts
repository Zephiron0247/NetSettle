import { StrKey } from "@stellar/stellar-sdk";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

// Save a person's name and wallet address.
export async function POST(request: Request) {
  const { name, address } = await request.json();
  if (!name?.trim() || !StrKey.isValidEd25519PublicKey(address))
    return NextResponse.json({ error: "Bad input" }, { status: 400 });

  // If the name exists, update its address.
  await sql`insert into members (name, address) values (${name.trim()}, ${address})
            on conflict (name) do update set address = excluded.address`;
  return NextResponse.json({ ok: true });
}

// Is this wallet saved under this name?
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const rows = await sql`select 1 from members where address = ${query.get("address")} and name = ${query.get("name")}`;
  return NextResponse.json({ saved: rows.length > 0 });
}