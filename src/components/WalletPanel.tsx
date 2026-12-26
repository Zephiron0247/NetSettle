"use client"; // runs in the browser

import { useState } from "react";
import { Networks, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { NUSD, newTransaction, server } from "@/lib/stellar";
import { connect, sign } from "@/lib/wallet";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms)); // pause

// Checks every 2 seconds until the name is in the database.
async function waitUntilSaved(name: string, address: string) {
  for (let i = 0; i < 30; i++) {
    await wait(2000);
    const res = await fetch(`/api/members?address=${address}&name=${encodeURIComponent(name)}&t=${Date.now()}`, { cache: "no-store" });
    if ((await res.json()).saved) return; // found it
  }
  throw new Error("Timed out"); // gave up after about a minute
}

export default function WalletPanel() {
  const [address, setAddress] = useState(""); // connected wallet
  const [name, setName] = useState(""); // typed name
  const [status, setStatus] = useState(""); // message shown to the user

  async function join() {
    try {
      if (!name.trim()) return setStatus("Type your name first.");

      // 1. New wallets don't exist on testnet yet, so Friendbot creates them.
      setStatus("Preparing account...");
      await server.loadAccount(address).catch(() => fetch(`https://friendbot.stellar.org?addr=${address}`));

      // 2. Trustline: "I accept NUSD". The wallet asks you to approve.
      setStatus("Approve in your wallet...");
      const tx = (await newTransaction(address))
        .addOperation(Operation.changeTrust({ asset: NUSD }))
        .setTimeout(120)
        .build();
      const signed = await sign(tx.toXDR(), address);
      await server.submitTransaction(TransactionBuilder.fromXDR(signed, Networks.TESTNET));

      // 3 and 4. Get test money, then save the name.
      setStatus("Sending test money...");
      const myName = name.trim();
      const send = async () => {
        const res = await fetch("/api/faucet", { method: "POST", body: JSON.stringify({ address }) });
        if (!res.ok) throw new Error("Faucet failed");
        const saved = await fetch("/api/members", { method: "POST", body: JSON.stringify({ name: myName, address }) });
        if (!saved.ok) throw new Error("Could not save member");
      };
      await Promise.race([send(), waitUntilSaved(myName, address)]); // whichever confirms first

      setStatus(`✅ Joined as ${myName}`);
      await wait(2000); // show the tick briefly
      setAddress(""); // clear the panel for the next account
      setName("");
      setStatus("");
    } catch (e) {
      console.error(e); // details in the browser console (F12)
      setStatus("Something failed. Check the console.");
    }
  }

  const button = "bg-blue-600 text-white rounded px-4 py-2";

  return (
    <section className="border rounded p-4 space-y-2">
      {!address ? (
        <button className={button} onClick={async () => setAddress(await connect())}>Connect wallet</button>
      ) : (
        <>
          <p className="text-sm break-all">{address}</p>
          <div className="flex gap-2">
            <input className="border rounded p-2 bg-transparent" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
            <button className={button} onClick={join}>Join</button>
          </div>
        </>
      )}
      <p>{status}</p>
    </section>
  );
}