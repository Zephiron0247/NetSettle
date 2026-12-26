import { Asset, BASE_FEE, Horizon, Keypair, Networks, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { Invoice, netPayments } from "../src/lib/netting";

// Our connection to the Stellar test network.
const server = new Horizon.Server("https://horizon-testnet.stellar.org");

// Friendbot creates the account and gives it free test XLM (used for fees).
async function fund(account: Keypair) {
  const res = await fetch(`https://friendbot.stellar.org?addr=${account.publicKey()}`);
  if (!res.ok) throw new Error("Friendbot failed, wait a minute and run again");
}

// Starts a new, empty transaction paid for by "source".
async function newTransaction(source: Keypair) {
  const account = await server.loadAccount(source.publicKey()); // gets the account's next number
  return new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET });
}

async function main() {
  // A keypair = public key (address) + secret key (used to sign).
  const app = Keypair.random(); // our app: creates the test money and pays fees
  const people: Record<string, Keypair> = {
    Asha: Keypair.random(),
    Bolt: Keypair.random(),
    Cedar: Keypair.random(),
    Delta: Keypair.random(),
  };

  console.log("Creating 5 test accounts...");
  for (const account of [app, ...Object.values(people)]) await fund(account);

  // Our own test currency, issued by the app account.
  const NUSD = new Asset("NUSD", app.publicKey());

  console.log("Giving everyone test money...");
  const setup = await newTransaction(app);
  for (const person of Object.values(people)) {
    // Trustline: the person agrees to hold NUSD.
    setup.addOperation(Operation.changeTrust({ asset: NUSD, source: person.publicKey() }));
    // The app sends them 1000 NUSD.
    setup.addOperation(Operation.payment({ destination: person.publicKey(), asset: NUSD, amount: "1000" }));
  }
  const setupTx = setup.setTimeout(60).build(); // expires in 60 seconds if not submitted
  setupTx.sign(app, ...Object.values(people)); // everyone involved must sign
  await server.submitTransaction(setupTx);

  // The five bills.
  const invoices: Invoice[] = [
    { from: "Asha", to: "Bolt", cents: 10000 },
    { from: "Bolt", to: "Cedar", cents: 8000 },
    { from: "Cedar", to: "Asha", cents: 5000 },
    { from: "Cedar", to: "Delta", cents: 3000 },
    { from: "Delta", to: "Bolt", cents: 2000 },
  ];

  const payments = netPayments(invoices); // 5 bills become 2 payments
  console.log("Payments needed:", payments);

  const settlement = await newTransaction(app);
  for (const pay of payments) {
    // One operation per payment. "source" is the person whose money moves.
    settlement.addOperation(
      Operation.payment({
        source: people[pay.from].publicKey(),
        destination: people[pay.to].publicKey(),
        asset: NUSD,
        amount: (pay.cents / 100).toFixed(2), // cents back to "40.00"
      })
    );
  }
  const tx = settlement.setTimeout(60).build();

  // Only the app (fee) and the people who pay need to sign.
  const payerNames = [...new Set(payments.map((pay) => pay.from))]; // no duplicates
  tx.sign(app, ...payerNames.map((name) => people[name]));

  const result = await server.submitTransaction(tx); // all payments happen, or none
  console.log(`Settled! https://stellar.expert/explorer/testnet/tx/${result.hash}`);
}

// If anything fails, show Stellar's reason.
main().catch((error) => {
  console.error(error.response?.data?.extras?.result_codes ?? error);
  process.exit(1);
});