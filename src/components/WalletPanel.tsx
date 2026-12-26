"use client";

import { useState } from "react";
import { Networks, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { NUSD, newTransaction, server } from "@/lib/stellar";
import { connect, sign } from "@/lib/wallet";

export default function WalletPanel() {
  const [address, setAddress] = useState("");
  const [name, setName] = useState("");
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

      // 3. Ask our server for test money.
      setStatus("Sending test money...");
      const res = await fetch("/api/faucet", { method: "POST", body: JSON.stringify({ address }) });
      if (!res.ok) throw new Error("Faucet failed");

      // 4. Remember this name and address.
      const saved = await fetch("/api/members", { method: "POST", body: JSON.stringify({ name: name.trim(), address }) });
      if (!saved.ok) throw new Error("Could not save member");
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