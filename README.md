# NetSettle

Cancel mutual debts in a group and settle the rest in one Stellar transaction.

## Problem

Groups owe each other in circles, so far more money moves than needed.

## Solution

1. Add bills.
2. NetSettle works out the fewest practical payments.
3. Everyone named in a bill approves.
4. All payments happen together, or none do.
5. A fingerprint of the bills goes on Stellar, so later edits can be detected.

Example: 5 bills worth 280 become 2 payments worth 50.

## Proof (testnet)

https://stellar.expert/explorer/testnet/tx/1f52ccd3703d7f1cf34785a22dca98e90f506cac24c9e64756b1a581271a511c

## Run it

Needs Node 22+, a Neon database and a Stellar wallet set to Testnet.

1. `npm install`
2. Run the SQL below in Neon.
3. `npx tsx scripts/create-issuer.ts`
4. Copy `.env.example` to `.env.local` and fill it in.
5. `npm run dev`

```sql
create table members (name text primary key, address text not null);
create table invoices (
  id integer generated always as identity primary key,
  debtor text not null, creditor text not null,
  cents integer not null check (cents > 0),
  settled boolean not null default false,
  check (debtor <> creditor)
);
create table settlements (
  id integer generated always as identity primary key,
  xdr text not null, payers text[] not null,
  signed text[] not null default '{}',
  bill_ids integer[] not null, hash text
);
```

## Tests

`npx vitest run`

## Limits (demo)

- Testnet only, with a test token (NUSD).
- No login: anyone can add bills or use the faucet.
- Up to 19 people per settlement (Stellar allows 20 signatures).
