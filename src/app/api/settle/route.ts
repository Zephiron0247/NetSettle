import { Keypair, Memo, Networks, Operation, TransactionBuilder, hash } from "@stellar/stellar-sdk";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { isValidGroupId } from "@/lib/group";
import { netPayments } from "@/lib/netting";
import { NUSD, newTransaction, server } from "@/lib/stellar";

// Sends an error message back to the page.
const fail = (error: string) => NextResponse.json({ error }, { status: 400 });
const badGroup = () => fail("Missing or invalid group id");
// Turns a transaction's fingerprint into text, so two can be compared.
const fingerprint = (tx: { hash(): Uint8Array }) => Buffer.from(tx.hash()).toString("hex");

// GET: is a settlement waiting for signatures in this group?
export async function GET(request: Request) {
  const g = new URL(request.url).searchParams.get("g");
  if (!isValidGroupId(g)) return badGroup();

  const [row] = await sql`select * from settlements where group_id = ${g} and hash is null order by id desc limit 1`;
  if (!row) return NextResponse.json(null); // nothing waiting
  const members = await sql`select name, address from members where group_id = ${g}`;
  // Names of payers who have not signed yet.
  const waiting = members.filter((m) => row.payers.includes(m.address) && !row.signed.includes(m.address)).map((m) => m.name);
  return NextResponse.json({ xdr: row.xdr, waiting });
}

// POST: build a new settlement for this group.
export async function POST(request: Request) {
  const g = new URL(request.url).searchParams.get("g");
  if (!isValidGroupId(g)) return badGroup();

  // Do NOT include group_id here, so the bill fingerprint stays unchanged.
  const bills = await sql`select id, debtor as "from", creditor as "to", cents from invoices where group_id = ${g} and settled = false order by id`;
  if (bills.length === 0) return fail("No bills to settle");

  const payments = netPayments(bills.map((b) => ({ from: b.from, to: b.to, cents: b.cents })));
  const members = await sql`select name, address from members where group_id = ${g}`;
  const addressOf = new Map(members.map((m) => [m.name, m.address])); // name -> wallet

  // Everyone named in any bill must approve.
  const names = [...new Set(bills.flatMap((b) => [b.from, b.to]))];
  const missing = names.filter((n) => !addressOf.has(n));
  if (missing.length) return fail(`These must join first: ${missing.join(", ")}`);
  const signers = names.map((n) => addressOf.get(n)!);

  // Source is the first signer so faucet and other groups do not invalidate this sequence number.
  const builder = await newTransaction(signers[0]);

  // A step that changes nothing, but needs that person's signature.
  for (const address of signers) builder.addOperation(Operation.bumpSequence({ bumpTo: "0", source: address }));

  // The real payments.
  for (const p of payments)
    builder.addOperation(Operation.payment({ source: addressOf.get(p.from)!, destination: addressOf.get(p.to)!, asset: NUSD, amount: (p.cents / 100).toFixed(2) }));

  // Fingerprint of the bills: change any bill and it changes.
  const receipt = Buffer.from(hash(Buffer.from(JSON.stringify(bills)))).toString("hex");
  const tx = builder.addMemo(Memo.hash(receipt)).setTimeout(86400).build(); // valid for one day

  await sql`delete from settlements where group_id = ${g} and hash is null`; // drop any old unfinished one for this group
  await sql`insert into settlements (group_id, xdr, payers, bill_ids) values (${g}, ${tx.toXDR()}, ${signers}, ${bills.map((b) => b.id)})`;
  return NextResponse.json({ ok: true });
}

// PUT: receive one person's approval and send back the new list.
export async function PUT(request: Request) {
  const g = new URL(request.url).searchParams.get("g");
  if (!isValidGroupId(g)) return badGroup();

  const { signedXdr, address } = await request.json();
  const [row] = await sql`select * from settlements where group_id = ${g} and hash is null order by id desc limit 1`;
  if (!row || !row.payers.includes(address)) return fail("This wallet has nothing to sign");
  if (row.signed.includes(address)) return fail("This account has already approved");

  const before = TransactionBuilder.fromXDR(row.xdr, Networks.TESTNET); // saved copy
  const after = TransactionBuilder.fromXDR(signedXdr, Networks.TESTNET); // signed copy
  const key = Keypair.fromPublicKey(address);
  // Is there a real signature from this wallet?
  const reallySigned = after.signatures.some((s: any) =>
    key.verify(after.hash(), typeof s.signature === "function" ? s.signature() : s.signature));
  if (fingerprint(before) !== fingerprint(after) || !reallySigned)
    return fail("Select the right account and try again");

  const signed = [...row.signed, address];
  await sql`update settlements set xdr = ${signedXdr}, signed = ${signed} where id = ${row.id} and group_id = ${g}`;

  const members = await sql`select name, address from members where group_id = ${g}`;
  const name = members.find((m) => m.address === address)?.name; // who approved
  if (signed.length < row.payers.length) {
    const waiting = members.filter((m) => row.payers.includes(m.address) && !signed.includes(m.address)).map((m) => m.name);
    return NextResponse.json({ name, pending: { xdr: signedXdr, waiting } }); // updated list
  }

  try {
    const result = await server.submitTransaction(after); // all payments happen, or none
    await sql`update settlements set hash = ${result.hash} where id = ${row.id} and group_id = ${g}`;
    await sql`update invoices set settled = true where id = any(${row.bill_ids}) and group_id = ${g}`;
    return NextResponse.json({ name, pending: null, hash: result.hash }); // nobody left
  } catch (e) {
    console.error((e as any).response?.data?.extras?.result_codes ?? e); // the reason
    await sql`delete from settlements where id = ${row.id} and group_id = ${g}`; // so you can start again
    return fail("Payment failed. Start again.");
  }
}
