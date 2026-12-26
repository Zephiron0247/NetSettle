import { Keypair, Operation, StrKey } from "@stellar/stellar-sdk";
import { NextResponse } from "next/server";
import { NUSD, newTransaction, server } from "@/lib/stellar";

export async function POST(request: Request) {
  const { address } = await request.json();
  // Reject anything that is not a Stellar address.
  if (!StrKey.isValidEd25519PublicKey(address)) return NextResponse.json({ error: "Bad address" }, { status: 400 });

  const issuer = Keypair.fromSecret(process.env.ISSUER_SECRET!);
  const tx = (await newTransaction(issuer.publicKey()))
    .addOperation(Operation.payment({ destination: address, asset: NUSD, amount: "1000" })) // send 1000 NUSD
    .setTimeout(60)
    .build();
  tx.sign(issuer);
  await server.submitTransaction(tx);
  return NextResponse.json({ ok: true });
}