import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { isValidGroupId } from "@/lib/group";

const badGroup = () =>
  NextResponse.json({ error: "Missing or invalid group id" }, { status: 400 });

// Read all unpaid bills for this group.
export async function GET(request: Request) {
  const g = new URL(request.url).searchParams.get("g");
  if (!isValidGroupId(g)) return badGroup();

  const rows = await sql`select id, debtor as "from", creditor as "to", cents from invoices where group_id = ${g} and settled = false order by id`;
  return NextResponse.json(rows);
}

// Add a bill to this group.
export async function POST(request: Request) {
  const g = new URL(request.url).searchParams.get("g");
  if (!isValidGroupId(g)) return badGroup();

  const { from, to, cents } = await request.json();
  // Check the input again here, because anyone with the group link can call this address.
  if (!from?.trim() || !to?.trim() || from.trim() === to.trim() || !Number.isInteger(cents) || cents <= 0)
    return NextResponse.json({ error: "Bad bill" }, { status: 400 });

  await sql`insert into invoices (group_id, debtor, creditor, cents) values (${g}, ${from.trim()}, ${to.trim()}, ${cents})`;
  return NextResponse.json({ ok: true });
}

// Remove a bill in this group, e.g. /api/bills?g=...&id=3
export async function DELETE(request: Request) {
  const params = new URL(request.url).searchParams;
  const g = params.get("g");
  if (!isValidGroupId(g)) return badGroup();

  const id = Number(params.get("id"));
  await sql`delete from invoices where id = ${id} and group_id = ${g} and settled = false`; // paid bills stay
  return NextResponse.json({ ok: true });
}
