import { Keypair, Networks, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { netPayments } from "@/lib/netting";
import { NUSD, newTransaction, server } from "@/lib/stellar";

// Sends an error message back to the page.
const fail = (error: string) => NextResponse.json({ error }, { status: 400 });
// Turns a transaction's fingerprint into text, so two can be compared.
const fingerprint = (tx: { hash(): Uint8Array }) => Buffer.from(tx.hash()).toString("hex");

// GET: is a settlement waiting for signatures?
export async function GET() {
  const [row] = await sql`select * from settlements where hash is null order by id desc limit 1`;
  if (!row) return NextResponse.json(null); // nothing waiting
  const members = await sql`select name, address from members`;
  // Names of payers who have not signed yet.
  const waiting = members.filter((m) => row.payers.includes(m.address) && !row.signed.includes(m.address)).map((m) => m.name);
  return NextResponse.json({ xdr: row.xdr, waiting });
}

// POST: build a new settlement.
export async function POST() {
  const bills = await sql`select id, debtor as "from", creditor as "to", cents from invoices where settled = false`;
  const payments = netPayments(bills.map((b) => ({ from: b.from, to: b.to, cents: b.cents })));
  if (payments.length === 0) return fail("Nothing to pay");

  const members = await sql`select name, address from members`;
  const addressOf = new Map(members.map((m) => [m.name, m.address])); // name -> wallet

  const app = Keypair.fromSecret(process.env.ISSUER_SECRET!); // our app pays the fee
  const builder = await newTransaction(app.publicKey());
  for (const p of payments) {
    const from = addressOf.get(p.from);
    const to = addressOf.get(p.to);
    if (!from || !to) return fail(`${p.from} and ${p.to} must both join first`);
    // One payment, taken from the payer's wallet.
    builder.addOperation(Operation.payment({ source: from, destination: to, asset: NUSD, amount: (p.cents / 100).toFixed(2) }));
  }
  const tx = builder.setTimeout(86400).build(); // valid for one day
  tx.sign(app); // app signs first

  const payers = [...new Set(payments.map((p) => addressOf.get(p.from)!))]; // no duplicates
  await sql`delete from settlements where hash is null`; // drop any old unfinished one
  await sql`insert into settlements (xdr, payers, bill_ids) values (${tx.toXDR()}, ${payers}, ${bills.map((b) => b.id)})`;
  return NextResponse.json({ ok: true });
}

// PUT: receive one payer's signature.
export async function PUT(request: Request) {
  const { signedXdr, address } = await request.json();
  const [row] = await sql`select * from settlements where hash is null order by id desc limit 1`;
  if (!row || !row.payers.includes(address)) return fail("This wallet has nothing to sign");

  const before = TransactionBuilder.fromXDR(row.xdr, Networks.TESTNET);
  const after = TransactionBuilder.fromXDR(signedXdr, Networks.TESTNET);
  // Same transaction, with one more signature? Otherwise reject it.
  if (fingerprint(before) !== fingerprint(after) || after.signatures.length <= before.signatures.length)
    return fail("Invalid signature");

  const signed = [...new Set([...row.signed, address])];
  await sql`update settlements set xdr = ${signedXdr}, signed = ${signed} where id = ${row.id}`;
  if (signed.length < row.payers.length) return NextResponse.json({ ok: true }); // wait for others

  try {
    const result = await server.submitTransaction(after); // all payments happen, or none
    await sql`update settlements set hash = ${result.hash} where id = ${row.id}`;
    await sql`update invoices set settled = true where id = any(${row.bill_ids})`;
    return NextResponse.json({ hash: result.hash });
  } catch (e) {
    console.error((e as any).response?.data?.extras?.result_codes ?? e); // the reason
    await sql`delete from settlements where id = ${row.id}`; // so you can start again
    return fail("Payment failed. Check the terminal and start again.");
  }
}