// A bill: "from" owes "to". Money is in cents (whole numbers) to avoid decimal errors.
export type Invoice = { from: string; to: string; cents: number };

// A payment has the same shape as a bill.
export type Payment = Invoice;

export function netPayments(invoices: Invoice[]): Payment[] {
  // Each person's final balance: minus means they must pay, plus means they receive.
  const balance = new Map<string, number>();

  for (const { from, to, cents } of invoices) {
    balance.set(from, (balance.get(from) ?? 0) - cents); // the one who owes goes down
    balance.set(to, (balance.get(to) ?? 0) + cents); // the one who is owed goes up
  }

  // People who must pay, with the amount still left to pay.
  const payers = [...balance]
    .filter(([, amount]) => amount < 0)
    .map(([name, amount]) => ({ name, left: -amount }));

  // People who must receive, with the amount still left to receive.
  const receivers = [...balance]
    .filter(([, amount]) => amount > 0)
    .map(([name, amount]) => ({ name, left: amount }));

  const payments: Payment[] = [];
  let p = 0; // current payer
  let r = 0; // current receiver

  while (p < payers.length && r < receivers.length) {
    // Pay as much as possible without overshooting either side.
    const cents = Math.min(payers[p].left, receivers[r].left);
    payments.push({ from: payers[p].name, to: receivers[r].name, cents });

    payers[p].left -= cents;
    receivers[r].left -= cents;

    if (payers[p].left === 0) p++; // this payer is done
    if (receivers[r].left === 0) r++; // this receiver is fully paid
  }

  return payments;
}