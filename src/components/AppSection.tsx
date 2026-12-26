"use client";

import { FormEvent, useEffect, useState } from "react";
import WalletPanel from "@/components/WalletPanel";
import SettlePanel from "@/components/SettlePanel";
import HistoryPanel from "@/components/HistoryPanel";
import { isValidGroupId, newGroupId } from "@/lib/group";
import { Invoice, netPayments } from "@/lib/netting";
import { AlertIcon, CheckIcon, CopyIcon, SpinnerIcon } from "@/components/StatusIcon";

type Bill = Invoice & { id: number }; // a bill plus its database number
type ActionState = "idle" | "loading" | "success" | "error";

const money = (cents: number) => (cents / 100).toFixed(2); // 4000 -> "40.00"

// Ask our server for the unpaid bills in this group.
async function fetchBills(groupId: string): Promise<Bill[]> {
  const res = await fetch(`/api/bills?g=${encodeURIComponent(groupId)}`);
  if (!res.ok) throw new Error("Could not load bills");
  return res.json();
}

export default function AppSection() {
  const [groupId, setGroupId] = useState("");
  const [invoices, setInvoices] = useState<Bill[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [addState, setAddState] = useState<ActionState>("idle");
  const [addStatus, setAddStatus] = useState("");
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [removeError, setRemoveError] = useState<{ id: number; message: string } | null>(
    null
  );
  const [loadingBills, setLoadingBills] = useState(true);
  const [inviteState, setInviteState] = useState<ActionState>("idle");

  // Ensure a valid ?g= exists in the URL before anything loads.
  useEffect(() => {
    const url = new URL(window.location.href);
    const existing = url.searchParams.get("g");
    const id = isValidGroupId(existing) ? existing : newGroupId();
    if (existing !== id) {
      url.searchParams.set("g", id);
      window.history.replaceState(null, "", url.toString());
    }
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (!cancelled) setGroupId(id);
        return fetchBills(id);
      })
      .then((rows) => {
        if (!cancelled) setInvoices(rows);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load bills.");
      })
      .finally(() => {
        if (!cancelled) setLoadingBills(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const payments = netPayments(invoices); // the netting result
  const billed = invoices.reduce((sum, i) => sum + i.cents, 0); // total billed
  const moved = payments.reduce((sum, p) => sum + p.cents, 0); // total to pay
  const saved = billed ? Math.round((1 - moved / billed) * 100) : 0; // percent saved

  async function copyInviteLink() {
    if (!groupId) return;
    setInviteState("loading");
    try {
      const link = `${window.location.origin}${window.location.pathname}?g=${encodeURIComponent(groupId)}#app`;
      await navigator.clipboard.writeText(link);
      setInviteState("success");
      setTimeout(() => {
        setInviteState((prev) => (prev === "success" ? "idle" : prev));
      }, 2000);
    } catch {
      setInviteState("error");
    }
  }

  async function addInvoice(event: FormEvent) {
    event.preventDefault(); // no page reload
    if (!groupId) return;
    setAddState("loading");
    setAddStatus("");
    setError("");
    try {
      const cents = Math.round(Number(amount) * 100);
      const res = await fetch(`/api/bills?g=${encodeURIComponent(groupId)}`, {
        method: "POST",
        body: JSON.stringify({ from, to, cents }),
      });
      if (!res.ok) {
        setAddState("error");
        setAddStatus("Enter two different names and an amount above 0.");
        return;
      }

      setFrom("");
      setTo("");
      setAmount("");
      setError("");
      setInvoices(await fetchBills(groupId)); // refresh the list
      setAddState("success");
      setAddStatus("Bill added.");
      setTimeout(() => {
        setAddState((prev) => (prev === "success" ? "idle" : prev));
        setAddStatus((prev) => (prev === "Bill added." ? "" : prev));
      }, 2000);
    } catch {
      setAddState("error");
      setAddStatus("Could not add bill. Try again.");
    }
  }

  async function removeBill(id: number) {
    if (!groupId) return;
    setRemovingId(id);
    setRemoveError(null);
    try {
      const res = await fetch(
        `/api/bills?g=${encodeURIComponent(groupId)}&id=${id}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Failed to remove");
      setInvoices(await fetchBills(groupId));
    } catch {
      setRemoveError({ id, message: "Could not remove bill. Try again." });
    } finally {
      setRemovingId(null);
    }
  }

  const inputClass =
    "w-full rounded-[8px] border border-border bg-bg px-4 py-2 text-base text-text placeholder:text-muted";

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[1.75rem] font-semibold leading-tight text-text">
            Settle <span className="accent-word">your group</span>
          </h2>
          <p className="mt-2 max-w-[56ch] text-base text-muted">
            Your group is private to this link. Share it with the people in your bills.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={copyInviteLink}
            disabled={!groupId || inviteState === "loading"}
            className="btn-outline inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-[8px] border border-border bg-bg px-4 py-2 text-sm font-medium text-text disabled:cursor-not-allowed disabled:opacity-50"
          >
            {inviteState === "loading" && <SpinnerIcon />}
            {inviteState === "success" && (
              <CheckIcon className="h-4 w-4 shrink-0 text-success" />
            )}
            {inviteState === "error" && (
              <AlertIcon className="h-4 w-4 shrink-0 text-error" />
            )}
            {inviteState === "idle" && <CopyIcon />}
            <span>
              {inviteState === "success"
                ? "Copied"
                : inviteState === "error"
                  ? "Could not copy"
                  : inviteState === "loading"
                    ? "Copying..."
                    : "Copy invite link"}
            </span>
          </button>
          <span aria-live="polite" className="sr-only">
            {inviteState === "success"
              ? "Invite link copied."
              : inviteState === "error"
                ? "Could not copy invite link."
                : ""}
          </span>
        </div>
      </div>

      {/* 1 Join */}
      <WalletPanel groupId={groupId} />

      {/* 2 Bills */}
      <section
        aria-labelledby="step-bills-title"
        className="rounded-[8px] border border-border bg-surface p-6"
      >
        <div className="flex items-baseline gap-4">
          <span className="text-sm font-semibold tabular-nums text-muted">2</span>
          <div>
            <h3 id="step-bills-title" className="text-lg font-semibold text-text">
              Bills
            </h3>
            <p className="mt-2 text-sm text-muted">
              Add each bill to see the fewest payments needed. Amounts are in test NUSD.
            </p>
          </div>
        </div>

        <form onSubmit={addInvoice} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="bill-from"
                className="mb-2 block text-sm font-medium text-text"
              >
                Who owes
              </label>
              <input
                id="bill-from"
                className={inputClass}
                placeholder="Asha"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="bill-to"
                className="mb-2 block text-sm font-medium text-text"
              >
                Owes to
              </label>
              <input
                id="bill-to"
                className={inputClass}
                placeholder="Bolt"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="bill-amount"
                className="mb-2 block text-sm font-medium text-text"
              >
                Amount
              </label>
              <input
                id="bill-amount"
                className={`${inputClass} tabular-nums`}
                placeholder="0.00"
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={!groupId || addState === "loading"}
              className="btn-filled inline-flex cursor-pointer items-center gap-2 rounded-[8px] bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:cursor-not-allowed disabled:opacity-60"
            >
              {addState === "loading" && <SpinnerIcon />}
              {addState === "success" && <CheckIcon />}
              {addState === "loading"
                ? "Adding..."
                : addState === "success"
                  ? "Added"
                  : "Add"}
            </button>

            <div aria-live="polite" className="text-sm">
              {addStatus && (
                <p
                  className={`inline-flex items-center gap-2 ${
                    addState === "error"
                      ? "text-error"
                      : addState === "success"
                        ? "text-success"
                        : "text-muted"
                  }`}
                >
                  {addState === "error" && <AlertIcon />}
                  {addState === "success" && <CheckIcon />}
                  <span>{addStatus}</span>
                </p>
              )}
              {!addStatus && error && (
                <p className="inline-flex items-center gap-2 text-error">
                  <AlertIcon />
                  <span>{error}</span>
                </p>
              )}
            </div>
          </div>
        </form>

        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
          <div>
            <h4 className="text-base font-semibold tabular-nums text-text">
              Bills ({money(billed)})
            </h4>
            {loadingBills ? (
              <p className="mt-4 text-sm text-muted">Loading bills...</p>
            ) : invoices.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                No bills yet. Add one above to see what each person owes.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border border-y border-border">
                {invoices.map((bill) => (
                  <li key={bill.id} className="py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm text-text">
                        {bill.from} owes {bill.to}:{" "}
                        <span className="font-medium tabular-nums">
                          {money(bill.cents)}
                        </span>
                      </span>
                      <div className="flex items-center gap-2">
                        {removeError?.id === bill.id && (
                          <span
                            aria-live="polite"
                            className="inline-flex items-center gap-1 text-sm text-error"
                          >
                            <AlertIcon />
                            <span>{removeError.message}</span>
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeBill(bill.id)}
                          disabled={removingId === bill.id}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-2 py-1 text-sm font-medium text-error transition-colors duration-150 hover:bg-bg disabled:opacity-50"
                        >
                          {removingId === bill.id && <SpinnerIcon />}
                          {removingId === bill.id ? "Removing..." : "Remove"}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h4 className="text-base font-semibold tabular-nums text-text">
              Payments needed ({money(moved)})
            </h4>
            {invoices.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                Payments appear here after you add bills.
              </p>
            ) : payments.length === 0 ? (
              <p className="mt-4 text-sm font-medium text-success">
                All debts cancel out. No payments needed.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border border-y border-border">
                {payments.map((pay) => (
                  <li
                    key={pay.from + pay.to}
                    className="flex items-center justify-between gap-4 py-2 text-sm text-text"
                  >
                    <span>
                      {pay.from} pays {pay.to}
                    </span>
                    <span className="font-semibold tabular-nums text-success">
                      {money(pay.cents)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {invoices.length > 0 && (
              <p className="mt-4 text-sm font-semibold tabular-nums text-success">
                {saved}% less money moved
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 3 Settle */}
      <SettlePanel
        groupId={groupId}
        onSettled={() => {
          if (!groupId) return;
          void fetchBills(groupId).then(setInvoices);
        }}
        hasBills={invoices.length > 0}
      />

      {/* History */}
      <HistoryPanel key={`${groupId}-${invoices.length}`} groupId={groupId} />
    </div>
  );
}
