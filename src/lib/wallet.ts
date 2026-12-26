import { Networks } from "@stellar/stellar-sdk";

let ready = false; // set up the wallet kit only once

// Loaded only when needed, because wallets exist only in the browser.
async function getKit() {
  const { StellarWalletsKit } = await import("@creit-tech/stellar-wallets-kit/sdk");
  const { FreighterModule } = await import("@creit-tech/stellar-wallets-kit/modules/freighter");
  const types = await import("@creit-tech/stellar-wallets-kit/types");
  if (!ready) {
    StellarWalletsKit.init({ modules: [new FreighterModule()] }); // only Freighter (now Varial)
    StellarWalletsKit.setNetwork(types.Networks.TESTNET);
    ready = true;
  }
  return StellarWalletsKit;
}

// Opens the wallet popup and returns the user's address.
export async function connect() {
  const kit = await getKit();
  const { address } = await kit.authModal();
  return address;
}

// Asks the wallet to sign. "xdr" is a transaction written as text.
export async function sign(xdr: string, address: string) {
  const kit = await getKit();
  const { signedTxXdr } = await kit.signTransaction(xdr, { networkPassphrase: Networks.TESTNET, address });
  return signedTxXdr;
}