import { Asset, BASE_FEE, Horizon, Networks, TransactionBuilder } from "@stellar/stellar-sdk";

export const server = new Horizon.Server("https://horizon-testnet.stellar.org"); // testnet connection
export const NUSD = new Asset("NUSD", process.env.NEXT_PUBLIC_ISSUER!); // our test currency

// Starts an empty transaction for this address.
export async function newTransaction(address: string) {
  const account = await server.loadAccount(address);
  return new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET });
}