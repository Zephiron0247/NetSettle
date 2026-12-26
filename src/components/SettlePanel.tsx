"use client";

import { useEffect, useState } from "react";
import { connect, sign } from "@/lib/wallet";
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  SpinnerIcon,
} from "@/components/StatusIcon";

type Pending = { xdr: string; waiting: string[] } | null; // waiting settlement, if any
type ActionState = "idle" | "loading" | "success" | "error";

// "?t=" makes each request unique, so an old answer is never reused.
const latest = (groupId: string): Promise<Pending> =>
  fetch(`/api/settle?g=${encodeURIComponent(groupId)}&t=${Date.now()}`, { cache: "no-store" }).then((r) => r.json());

export default function SettlePanel({
  groupId,
  onSettled,
  hasBills,
}: {
  groupId: string;
  onSettled: () => void;
  hasBills: boolean;
}) {
  const [pending, setPending] = useState<Pending>(null);
  const [message, setMessage] = useState("");
  const [startState, setStartState] = useState<ActionState>("idle");
  const [startMessage, setStartMessage] = useState("");
  const [signState, setSignState] = useState<ActionState>("idle");
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [hash, setHash] = useState(""); // proof of payment
  const [copyState, setCopyState] = useState<ActionState>("idle");
  const [busy, setBusy] = useState(false); // stops double clicks

  useEffect(() => {
    if (!groupId) return;
    latest(groupId).then(setPending).catch(console.error);
  }, [groupId]); // once group id exists

  async function runStart() {
    if (!groupId) return;
    setConfirmRestart(false);
    setBusy(true);
    setStartState("loading");
    setStartMessage("");
    setMessage("");
    setSignState("idle");
    setCopyState("idle");
    setHash("");
    try {
      const res = await fetch(`/api/settle?g=${encodeURIComponent(groupId)}`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json();
        setStartState("error");
        setStartMessage(data.error || "Could not start settlement.");
      } else {
        setStartState("success");
        setStartMessage("Settlement ready for approvals.");
      }
      setPending(await latest(groupId));
    } catch (e) {
      console.error(e);
      setStartState("error");
      setStartMessage("Could not start settlement. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function handleStartClick() {
    if (pending) {
      setConfirmRestart(true);
      setStartMessage("");
      setStartState("idle");
      return;
    }
    void runStart();
  }

  async function signNow() {
    setBusy(true);
    setConfirmRestart(false);
    setSignState("loading");
    setStartMessage("");
    setStartState("idle");
    try {
      setMessage("Connecting wallet...");
      const address = await connect(); // account selected in Varial
      const current = await latest(groupId); // newest copy to sign
      if (!current) {
        setPending(null);
        setSignState("error");
        setMessage("Nothing to sign.");
        return;
      }
      setMessage("Approve in your wallet...");
      const signedXdr = await sign(current.xdr, address);
      setMessage("Saving...");
      const res = await fetch(`/api/settle?g=${encodeURIComponent(groupId)}`, {
        method: "PUT",
        body: JSON.stringify({ signedXdr, address }),
      });
      const data = await res.json();
      if (data.error) {
        setSignState("error");
        setMessage(data.error);
        setPending(await latest(groupId));
        return;
      }

      setPending(data.pending); // name disappears right away
      setSignState("success");
      setMessage(`${data.name} approved`);
      if (data.hash) {
        // everyone approved
        const mine = JSON.parse(sessionStorage.getItem("myHashes") ?? "[]"); // this tab's proofs
        sessionStorage.setItem("myHashes", JSON.stringify([...mine, data.hash]));
        setHash(data.hash);
        onSettled(); // refresh bills and history
      }
      await new Promise((done) => setTimeout(done, 2000)); // show confirmation briefly
      setMessage("");
      setSignState("idle");
    } catch (e: unknown) {
      console.error(e);
      const reason = e instanceof Error && e.message ? e.message : "try again";
      setSignState("error");
      setMessage(`Failed: ${reason}`);
    } finally {
      setBusy(false); // buttons work again
    }
  }

  const proofUrl = hash ? `https://stellar.expert/explorer/testnet/tx/${hash}` : "";

  async function copyProofLink() {
    if (!proofUrl) return;
    setCopyState("loading");
    try {
      await navigator.clipboard.writeText(proofUrl);
      setCopyState("success");
      setTimeout(() => setCopyState("idle"), 2000);
    } catch (e) {
      console.error(e);
      setCopyState("error");
    }
  }

  return (
    <section
      aria-labelledby="step-settle-title"
      className="rounded-[8px] border border-border bg-surface p-6"
    >
      <div className="flex items-baseline gap-4">
        <span className="text-sm font-semibold tabular-nums text-muted">3</span>
        <div>
          <h3 id="step-settle-title" className="text-lg font-semibold text-text">
            Settle
          </h3>
          <p className="mt-2 text-sm text-muted">
            Everyone named in a bill approves. All payments happen together or not at all.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-6">
        {/* Start settlement control + inline feedback */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleStartClick}
              disabled={!groupId || !hasBills || busy}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-[8px] px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed ${
                !groupId || !hasBills
                  ? "border border-border bg-bg text-muted"
                  : pending
                    ? "btn-outline border border-border bg-bg text-text disabled:opacity-50"
                    : "btn-filled bg-accent text-on-accent disabled:opacity-50"
              }`}
            >
              {startState === "loading" && <SpinnerIcon />}
              {startState === "success" && <CheckIcon />}
              {startState === "loading" ? "Starting..." : "Start settlement"}
            </button>

            <div aria-live="polite" className="text-sm">
              {startMessage && (
                <p
                  className={`inline-flex items-center gap-2 ${
                    startState === "error"
                      ? "text-error"
                      : startState === "success"
                        ? "text-success"
                        : "text-muted"
                  }`}
                >
                  {startState === "error" && <AlertIcon />}
                  {startState === "success" && <CheckIcon />}
                  <span>{startMessage}</span>
                </p>
              )}
            </div>
          </div>

          {confirmRestart && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-border bg-bg p-4"
            >
              <p className="text-sm text-text">
                Start again? Approvals collected so far will be lost.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={runStart}
                  disabled={busy}
                  className="btn-filled cursor-pointer rounded-[8px] bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:opacity-50"
                >
                  Start again
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRestart(false)}
                  className="btn-outline cursor-pointer rounded-[8px] border border-border bg-bg px-4 py-2 text-sm font-medium text-text"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Pending approvals or empty state */}
        {pending ? (
          <div className="space-y-4 rounded-[8px] border border-border bg-bg p-4">
            <div>
              <p className="text-sm font-semibold tabular-nums text-text">
                {pending.waiting.length} still to approve
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted">Waiting for</span>
                {pending.waiting.map((name) => (
                  <span
                    key={name}
                    className="inline-flex items-center rounded-[8px] border border-border bg-surface px-2 py-1 text-sm font-medium text-text"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={signNow}
                disabled={busy}
                className="btn-filled inline-flex cursor-pointer items-center gap-2 rounded-[8px] bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                {signState === "loading" && <SpinnerIcon />}
                {signState === "success" && <CheckIcon />}
                {signState === "loading" ? "Approving..." : "Approve and sign"}
              </button>

              <div aria-live="polite" className="text-sm">
                {message && (
                  <p
                    className={`inline-flex items-center gap-2 ${
                      signState === "error"
                        ? "text-error"
                        : signState === "success"
                          ? "text-success"
                          : "text-muted"
                    }`}
                  >
                    {signState === "error" && <AlertIcon />}
                    {signState === "success" && <CheckIcon />}
                    <span>{message}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          !hash && (
            <p className="text-sm text-muted">
              {hasBills
                ? "No settlement in progress. Click Start settlement when everyone has joined."
                : "Add at least one bill above before starting a settlement."}
            </p>
          )
        )}

        {/* Settled proof + copy link */}
        {hash && (
          <div
            aria-live="polite"
            className="flex flex-wrap items-center gap-4 rounded-[8px] border border-border bg-bg p-4"
          >
            <a
              className="inline-flex items-center gap-2 text-sm font-medium text-success underline underline-offset-4 transition-colors duration-150 hover:opacity-80"
              href={proofUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <CheckIcon />
              <span>Settled! View proof</span>
            </a>

            <button
              type="button"
              onClick={copyProofLink}
              disabled={copyState === "loading"}
              className="btn-outline inline-flex cursor-pointer items-center gap-2 rounded-[8px] border border-border bg-bg px-4 py-2 text-sm font-medium text-text disabled:opacity-50"
            >
              {copyState === "loading" && <SpinnerIcon />}
              {copyState === "success" && <CheckIcon className="h-4 w-4 shrink-0 text-success" />}
              {copyState === "error" && <AlertIcon className="h-4 w-4 shrink-0 text-error" />}
              {copyState === "idle" && <CopyIcon />}
              <span>
                {copyState === "success"
                  ? "Copied"
                  : copyState === "error"
                    ? "Could not copy"
                    : copyState === "loading"
                      ? "Copying..."
                      : "Copy proof link"}
              </span>
            </button>

            {signState === "success" && message && (
              <span className="text-sm text-success">{message}</span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
