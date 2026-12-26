import { expect, test } from "vitest";
import { netPayments } from "./netting";

// Short way to write a bill.
const bill = (from: string, to: string, cents: number) => ({ from, to, cents });

test("five bills become two payments", () => {
  const result = netPayments([bill("Asha", "Bolt", 10000), bill("Bolt", "Cedar", 8000),
    bill("Cedar", "Asha", 5000), bill("Cedar", "Delta", 3000), bill("Delta", "Bolt", 2000)]);
  expect(result).toEqual([bill("Asha", "Bolt", 4000), bill("Asha", "Delta", 1000)]);
});

test("a full circle needs no payment", () => {
  expect(netPayments([bill("A", "B", 100), bill("B", "C", 100), bill("C", "A", 100)])).toEqual([]);
});