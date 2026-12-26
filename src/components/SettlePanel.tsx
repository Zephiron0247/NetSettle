"use client";

import { useEffect, useState } from "react";
import { connect, sign } from "@/lib/wallet";

type Pending = { xdr: string; waiting: string[] } | null; // waiting settlement, if any

export default function SettlePanel({ onSettled }: { onSettled: () => void }) {
  const [pending, setPending] = useState<Pending>(null);
  const [message, setMessage] = useState("");
  const [hash, setHash] = useState(""); // proof of payment

  // Ask the server what is waiting.
  const load = () => fetch("/api/settle").then((r) => r.json()).then(setPending);
  useEffect(() => { load(); }, []); // once, when the page opens

  async function start() {
    setHash("");
    const res = await fetch("/api/settle", { method: "POST" });
    setMessage(res.ok ? "" : (await res.json()).error);
    load();
  }

  async function signNow() {
    try {
      const address = await connect(); // pick your wallet
      const signedXdr = await sign(pending!.xdr, address); // approve in wallet
      setMessage("Sending...");
      const res = await fetch("/api/settle", { method: "PUT", body: JSON.stringify({ signedXdr, address }) });
      const data = await res.json();
      setMessage(data.error ?? "");
      if (data.hash) {
        const mine = JSON.parse(sessionStorage.getItem("myHashes") ?? "[]"); // this tab's past proofs
        sessionStorage.setItem("myHashes", JSON.stringify([...mine, data.hash])); // add the new one
        setHash(data.hash); // show the proof link
        onSettled(); // refresh bills and history
      }
    } catch (e) {
      console.error(e);
      setMessage("Signing failed.");
    }
  }

  const button = "bg-green-600 text-white rounded px-4 py-2 mr-2";

  return (
    <section className="border rounded p-4 space-y-2">
      <button className={button} onClick={start}>Start settlement</button>
      {pending && (
        <>
          <button className={button} onClick={signNow}>Approve and sign</button>
          <p>Waiting for: {pending.waiting.join(", ")}</p>
        </>
      )}
      {hash && <a className="underline" href={`https://stellar.expert/explorer/testnet/tx/${hash}`} target="_blank">Settled! View proof</a>}
      <p>{message}</p>
    </section>
  );
}