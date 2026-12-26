// A bill: "from" owes "to". Money is in cents (whole numbers).
export type Invoice = { from: string; to: string; cents: number };
export type Payment = Invoice; // a payment looks the same as a bill
type Person = [string, number]; // name and balance (minus = must pay)

export function netPayments(invoices: Invoice[]): Payment[] {
  const balance = new Map<string, number>(); // each person's final total
  for (const { from, to, cents } of invoices) {
    balance.set(from, (balance.get(from) ?? 0) - cents); // owes: goes down
    balance.set(to, (balance.get(to) ?? 0) + cents); // is owed: goes up
  }
  const people = [...balance].filter(([, amount]) => amount !== 0); // skip settled people
  return splitIntoGroups(people).flatMap(settleGroup); // pay inside each group
}

// Finds the most groups that each add up to zero. More groups = fewer payments.
function splitIntoGroups(people: Person[]): Person[][] {
  const n = people.length;
  if (n === 0 || n > 20) return [people]; // too many to search: keep as one group

  // A "set" is a number whose 1s mark which people are in it.
  const sum = new Array<number>(1 << n).fill(0); // total balance of each set
  const best = new Array<number>(1 << n).fill(0); // most zero groups inside each set
  for (let set = 1; set < 1 << n; set++) {
    const low = 31 - Math.clz32(set & -set); // first person in this set
    sum[set] = sum[set & (set - 1)] + people[low][1]; // the others + that person
    for (let i = 0; i < n; i++)
      if (set & (1 << i)) best[set] = Math.max(best[set], best[set ^ (1 << i)]); // try leaving one out
    if (sum[set] === 0) best[set]++; // this set completes one more group
  }

  // Walk backwards from "everyone" to collect the groups.
  const groups: Person[][] = [];
  let group: number[] = [];
  let set = (1 << n) - 1; // everyone
  while (set) {
    const target = best[set] - (sum[set] === 0 ? 1 : 0);
    let i = 0;
    while (!(set & (1 << i)) || best[set ^ (1 << i)] !== target) i++; // who can leave next?
    group.push(i);
    set ^= 1 << i; // remove that person
    if (sum[set] === 0) {
      groups.push(group.sort((a, b) => a - b).map((j) => people[j])); // group complete
      group = [];
    }
  }
  return groups;
}

// Matches payers with receivers inside one group.
function settleGroup(people: Person[]): Payment[] {
  const payers = people.filter(([, a]) => a < 0).map(([name, a]) => ({ name, left: -a }));
  const receivers = people.filter(([, a]) => a > 0).map(([name, a]) => ({ name, left: a }));
  const payments: Payment[] = [];
  let p = 0; // current payer
  let r = 0; // current receiver
  while (p < payers.length && r < receivers.length) {
    const cents = Math.min(payers[p].left, receivers[r].left); // pay what fits
    payments.push({ from: payers[p].name, to: receivers[r].name, cents });
    payers[p].left -= cents;
    receivers[r].left -= cents;
    if (payers[p].left === 0) p++; // payer done
    if (receivers[r].left === 0) r++; // receiver done
  }
  return payments;
}