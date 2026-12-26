import { Keypair } from "@stellar/stellar-sdk";

async function main() {
  const issuer = Keypair.random(); // new account
  const res = await fetch(`https://friendbot.stellar.org?addr=${issuer.publicKey()}`); // free XLM
  if (!res.ok) throw new Error("Friendbot failed, run again");
  console.log(`ISSUER_SECRET=${issuer.secret()}`); // private
  console.log(`NEXT_PUBLIC_ISSUER=${issuer.publicKey()}`); // public
}

main();