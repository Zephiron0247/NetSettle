import { hash } from "@stellar/stellar-sdk";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { isValidGroupId } from "@/lib/group";
import { server } from "@/lib/stellar";

export async function GET(request: Request) {
  const g = new URL(request.url).searchParams.get("g");
  if (!isValidGroupId(g))
    return NextResponse.json({ error: "Missing or invalid group id" }, { status: 400 });

  // Last 5 paid settlements for this group, newest first.
  const rows = await sql`select hash, bill_ids from settlements where group_id = ${g} and hash is not null order by id desc limit 5`;

  const history = await Promise.all(rows.map(async (row) => {
    // Same columns and order as when the fingerprint was made (no group_id).
    const bills = await sql`select id, debtor as "from", creditor as "to", cents from invoices where group_id = ${g} and id = any(${row.bill_ids}) order by id`;
    const now = Buffer.from(hash(Buffer.from(JSON.stringify(bills)))).toString("base64"); // fingerprint today
    const tx = await server.transactions().transaction(row.hash).call(); // what Stellar stored
    return { hash: row.hash, count: bills.length, verified: tx.memo === now };
  }));

  return NextResponse.json(history);
}
