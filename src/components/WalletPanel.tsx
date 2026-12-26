"use client"; // runs in the browser

import { useState } from "react";
import { Networks, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { NUSD, newTransaction, server } from "@/lib/stellar";
import { connect, sign } from "@/lib/wallet";
import { AlertIcon, CheckIcon, SpinnerIcon } from "@/components/StatusIcon";

type ActionState = "idle" | "loading" | "success" | "error";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms)); // pause

// Checks every 2 seconds until the name is in the database.
async function waitUntilSaved(groupId: string, name: string, address: string) {
  for (let i = 0; i < 30; i++) {
    await wait(2000);
    const res = await fetch(
      `/api/members?g=${encodeURIComponent(groupId)}&address=${address}&name=${encodeURIComponent(name)}&t=${Date.now()}`,
      { cache: "no-store" }
    );
    if ((await res.json()).saved) return; // found it
  }
  throw new Error("Timed out"); // gave up after about a minute
}

export default function WalletPanel({ groupId }: { groupId: string }) {
  const [address, setAddress] = useState(""); // connected wallet
  const [name, setName] = useState(""); // typed name
  const [status, setStatus] = useState(""); // message shown to the user
  const [connectState, setConnectState] = useState<ActionState>("idle");
  const [joinState, setJoinState] = useState<ActionState>("idle");

  async function handleConnect() {
    setConnectState("loading");
    setStatus("Opening wallet...");
    try {
      const connectedAddress = await connect();
      setAddress(connectedAddress);
      setConnectState("success");
      setStatus("");
    } catch (e) {
      console.error(e);
      setConnectState("error");
      setStatus("Could not connect wallet. Try again.");
    }
  }

  async function join() {
    try {
      if (!name.trim()) {
        setJoinState("error");
        setStatus("Type your name first.");
        return;
      }

      setJoinState("loading");

      // 1. New wallets don't exist on testnet yet, so Friendbot creates them.
      setStatus("Preparing account...");
      await server
        .loadAccount(address)
        .catch(() => fetch(`https://friendbot.stellar.org?addr=${address}`));

      // 2. Trustline: "I accept NUSD". The wallet asks you to approve.
      setStatus("Approve in your wallet...");
      const tx = (await newTransaction(address))
        .addOperation(Operation.changeTrust({ asset: NUSD }))
        .setTimeout(120)
        .build();
      const signed = await sign(tx.toXDR(), address);
      await server.submitTransaction(
        TransactionBuilder.fromXDR(signed, Networks.TESTNET)
      );

      // 3 and 4. Get test money, then save the name.
      setStatus("Sending test money...");
      const myName = name.trim();
      const send = async () => {
        const res = await fetch("/api/faucet", {
          method: "POST",
          body: JSON.stringify({ address }),
        });
        if (!res.ok) throw new Error("Faucet failed");
        const saved = await fetch(`/api/members?g=${encodeURIComponent(groupId)}`, {
          method: "POST",
          body: JSON.stringify({ name: myName, address }),
        });
        if (!saved.ok) throw new Error("Could not save member");
      };
      await Promise.race([send(), waitUntilSaved(groupId, myName, address)]); // whichever confirms first

      setJoinState("success");
      setStatus(`Joined as ${myName}`);
      await wait(2000); // show confirmation briefly
      setAddress(""); // clear the panel for the next account
      setName("");
      setStatus("");
      setConnectState("idle");
      setJoinState("idle");
    } catch (e) {
      console.error(e); // details in the browser console (F12)
      setJoinState("error");
      setStatus("Something failed. Check the console.");
    }
  }

  const activeState = address ? joinState : connectState;

  return (
    <section
      aria-labelledby="step-join-title"
      className="rounded-[8px] border border-border bg-surface p-6"
    >
      <div className="flex items-baseline gap-4">
        <span className="text-sm font-semibold tabular-nums text-muted">1</span>
        <div>
          <h3 id="step-join-title" className="text-lg font-semibold text-text">
            Join
          </h3>
          <p className="mt-2 text-sm text-muted">
            Connect a Stellar Testnet wallet and register your name to get test NUSD.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {!address ? (
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleConnect}
              disabled={!groupId || connectState === "loading"}
              className="btn-filled inline-flex cursor-pointer items-center gap-2 rounded-[8px] bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:cursor-not-allowed disabled:opacity-60"
            >
              {connectState === "loading" && <SpinnerIcon />}
              {connectState === "loading" ? "Connecting..." : "Connect wallet"}
            </button>
            <StatusMessage state={activeState} message={status} />
          </div>
        ) : (
          <>
            <p className="break-all rounded-[8px] border border-border bg-bg px-4 py-2 text-sm text-muted">
              {address}
            </p>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="w-full sm:max-w-xs">
                <label
                  htmlFor="member-name"
                  className="mb-2 block text-sm font-medium text-text"
                >
                  Your name
                </label>
                <input
                  id="member-name"
                  className="w-full rounded-[8px] border border-border bg-bg px-4 py-2 text-base text-text placeholder:text-muted"
                  placeholder="Asha"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (joinState === "error") {
                      setJoinState("idle");
                      setStatus("");
                    }
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={join}
                  disabled={!groupId || joinState === "loading" || joinState === "success"}
                  className="btn-filled inline-flex cursor-pointer items-center gap-2 rounded-[8px] bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {joinState === "loading" && <SpinnerIcon />}
                  {joinState === "success" && <CheckIcon />}
                  {joinState === "loading"
                    ? "Joining..."
                    : joinState === "success"
                      ? "Joined"
                      : "Join"}
                </button>
                <StatusMessage state={activeState} message={status} />
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function StatusMessage({ state, message }: { state: ActionState; message: string }) {
  return (
    <div aria-live="polite" className="min-h-[20px] text-sm">
      {message && (
        <p
          className={`inline-flex items-center gap-2 ${
            state === "error"
              ? "text-error"
              : state === "success"
                ? "text-success"
                : "text-muted"
          }`}
        >
          {state === "error" && <AlertIcon />}
          {state === "success" && <CheckIcon />}
          <span>{message}</span>
        </p>
      )}
    </div>
  );
}
