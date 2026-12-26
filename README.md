# NetSettle

**Everyone owes someone. Pay only what's left.**

NetSettle cancels out a group's debts and settles the rest in one Stellar transaction.

**Live:** https://netsettle.netlify.app/
**Proof:** [15 people, 29 bills, 10 payments, on Stellar Testnet](https://stellar.expert/explorer/testnet/tx/5e8df454a7480c2288a78882359686e4fa728f083b1ef78dcd4e36e1fa7baa56)

## The problem

In a group, money goes round in circles. Asha pays Bolt, Bolt pays Cedar, Cedar pays Asha. Far more money moves than needs to.

## How it works

1. **Join** with a Stellar wallet.
2. **Add bills:** who owes whom, and how much.
3. **Approve:** NetSettle works out the fewest payments, and everyone named in a bill signs.
4. **Settle:** all payments happen together, or none do.

A fingerprint (hash) of the bills is stored in the transaction memo, so a bill edited later shows up as a mismatch.

## Tested with 15 people

|             | Before   | After       |
| ----------- | -------- | ----------- |
| Transfers   | 29 bills | 10 payments |
| Money moved | 1506.50  | 805.50      |

## The netting logic

Each person gets one balance: what they are owed minus what they owe. NetSettle then finds the largest number of smaller groups whose balances add up to zero, and pays inside each group. A group of k people needs at most k-1 payments, so more groups means fewer payments. The search is exact for up to 20 people. See [`src/lib/netting.ts`](src/lib/netting.ts).

## Built with

Next.js, TypeScript, Tailwind CSS, Stellar SDK, Stellar Wallets Kit (Freighter), Neon Postgres, Netlify, Vitest.

## Run it locally

You need Node 22+, a free Neon database and the Freighter wallet (also shown as Varial) set to Testnet.

1. `npm install`
2. Run this SQL in Neon:

```sql
create table members (
  group_id text not null, name text not null, address text not null,
  primary key (group_id, name)
);
create table invoices (
  id integer generated always as identity primary key,
  group_id text not null,
  debtor text not null, creditor text not null,
  cents integer not null check (cents > 0),
  settled boolean not null default false,
  check (debtor <> creditor)
);
create table settlements (
  id integer generated always as identity primary key,
  group_id text not null,
  xdr text not null, payers text[] not null,
  signed text[] not null default '{}',
  bill_ids integer[] not null, hash text
);
```

3. Copy `.env.example` to `.env.local` and add your `DATABASE_URL`.
4. `npx tsx scripts/create-issuer.ts`, then add the two printed values to `.env.local`.
5. `npm run dev`

Tests: `npx vitest run`

## Limits

- Testnet only, using a test token (NUSD).
- No logins. A group is private to its link, and anyone with the link can add bills.
- Up to 19 people per settlement.
