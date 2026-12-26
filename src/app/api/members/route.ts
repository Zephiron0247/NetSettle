import { StrKey } from "@stellar/stellar-sdk";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { isValidGroupId } from "@/lib/group";

const badGroup = () =>
  NextResponse.json({ error: "Missing or invalid group id" }, { status: 400 });

// Save a person's name and wallet address.
export async function POST(request: Request) {
  const g = new URL(request.url).searchParams.get("g");
  if (!isValidGroupId(g)) return badGroup();

  const { name, address } = await request.json();
  if (!name?.trim() || !StrKey.isValidEd25519PublicKey(address))
    return NextResponse.json({ error: "Bad input" }, { status: 400 });

  // If the name exists in this group, update its address.
  await sql`insert into members (group_id, name, address) values (${g}, ${name.trim()}, ${address})
            on conflict (group_id, name) do update set address = excluded.address`;
  return NextResponse.json({ ok: true });
}

// Is this wallet saved under this name in this group?
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const g = query.get("g");
  if (!isValidGroupId(g)) return badGroup();

  const rows = await sql`select 1 from members where group_id = ${g} and address = ${query.get("address")} and name = ${query.get("name")}`;
  return NextResponse.json({ saved: rows.length > 0 });
}
