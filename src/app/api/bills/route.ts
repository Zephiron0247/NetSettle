import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

// Read all unpaid bills.
export async function GET() {
  const rows = await sql`select id, debtor as "from", creditor as "to", cents from invoices where settled = false order by id`;
  return NextResponse.json(rows);
}

// Add a bill.
export async function POST(request: Request) {
  const { from, to, cents } = await request.json();
  // Check the input again here, because anyone can call this address.
  if (!from?.trim() || !to?.trim() || from.trim() === to.trim() || !Number.isInteger(cents) || cents <= 0)
    return NextResponse.json({ error: "Bad bill" }, { status: 400 });

  await sql`insert into invoices (debtor, creditor, cents) values (${from.trim()}, ${to.trim()}, ${cents})`;
  return NextResponse.json({ ok: true });
}

// Remove a bill, e.g. /api/bills?id=3
export async function DELETE(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
    await sql`delete from invoices where id = ${id} and settled = false`; // paid bills stay
  return NextResponse.json({ ok: true });
}