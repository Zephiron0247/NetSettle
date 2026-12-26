import { hash } from "@stellar/stellar-sdk";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { server } from "@/lib/stellar";

export async function GET() {
  // Last 5 paid settlements, newest first.
  const rows = await sql`select hash, bill_ids from settlements where hash is not null order by id desc limit 5`;

  const history = await Promise.all(rows.map(async (row) => {
    // Same columns and order as when the fingerprint was made.
    const bills = await sql`select id, debtor as "from", creditor as "to", cents from invoices where id = any(${row.bill_ids}) order by id`;
    const now = Buffer.from(hash(Buffer.from(JSON.stringify(bills)))).toString("base64"); // fingerprint today
    const tx = await server.transactions().transaction(row.hash).call(); // what Stellar stored
    return { hash: row.hash, count: bills.length, verified: tx.memo === now };
  }));

  return NextResponse.json(history);
}