const { test } = require("node:test");
const assert = require("node:assert/strict");
const { splitBill, splitEvenly, findPayments } = require("../services/splitBill");

const expense = (amount, paidBy, splitBetween) => ({ amount, paidBy, splitBetween });

const applyPayments = (nets, payments) => {
  const left = [...nets];
  for (const { from, to, amount } of payments) {
    assert.ok(amount > 0);
    left[from] += amount;
    left[to] -= amount;
  }
  return left;
};

test("parts always add up to the whole", () => {
  assert.deepEqual(splitEvenly(100, 3), [34, 33, 33]);
  assert.deepEqual(splitEvenly(2, 3), [1, 1, 0]);
});

test("splits one dinner three ways, to the paisa", () => {
  const { balances, payments } = splitBill(
    ["a", "b", "c"],
    [expense(100, "a", ["a", "b", "c"])],
    "INR"
  );

  assert.deepEqual(balances[0], { memberId: "a", paid: 100, share: 33.34, net: 66.66 });
  assert.deepEqual(
    payments.toSorted((x, y) => x.from.localeCompare(y.from)),
    [
      { from: "b", to: "a", amount: 33.33 },
      { from: "c", to: "a", amount: 33.33 },
    ]
  );
});

test("yen are never split into decimals", () => {
  const { balances } = splitBill(["a", "b"], [expense(101, "a", ["a", "b"])], "JPY");
  assert.deepEqual(balances.map(({ share }) => share), [51, 50]);
});

test("someone can pay without sharing, and private expenses are left out", () => {
  const { payments, notSplit } = splitBill(
    ["a", "b"],
    [expense(50, "a", ["b"]), expense(999, null, [])],
    "INR"
  );
  assert.deepEqual(payments, [{ from: "b", to: "a", amount: 50 }]);
  assert.equal(notSplit, 1);
});

test("nobody owes anything without expenses", () => {
  assert.deepEqual(splitBill(["a", "b"], [], "INR").payments, []);
  assert.deepEqual(splitBill([], [], "INR"), { balances: [], payments: [], notSplit: 0 });
});

test("finds separate groups that a simple biggest-first approach misses", () => {
  // 6 = 4 + 2 and 5 = 3 + 2 settle apart, in 4 payments.
  const nets = [6, 5, -4, -3, -2, -2];
  const payments = findPayments(nets);
  assert.equal(payments.length, 4);
  assert.deepEqual(applyPayments(nets, payments), [0, 0, 0, 0, 0, 0]);
});

// Tries every way to cut the people into groups that add up to 0.
const mostGroups = (nets) => {
  if (nets.length === 0) return 0;
  const [first, ...rest] = nets;
  let best = -1;
  for (let pick = 0; pick < 1 << rest.length; pick += 1) {
    const inGroup = rest.filter((_, i) => pick & (1 << i));
    if (first + inGroup.reduce((a, b) => a + b, 0) !== 0) continue;
    best = Math.max(best, 1 + mostGroups(rest.filter((_, i) => !(pick & (1 << i)))));
  }
  return best;
};

test("random debts are settled in the fewest possible payments", () => {
  let seed = 1;
  const random = (max) => {
    seed = (seed * 48271) % 2147483647;
    return seed % max;
  };

  for (let round = 0; round < 300; round += 1) {
    const nets = Array.from({ length: 2 + random(6) }, () => random(13) - 6);
    nets.push(-nets.reduce((a, b) => a + b, 0));

    const payments = findPayments(nets);
    const active = nets.filter((net) => net !== 0);
    assert.ok(applyPayments(nets, payments).every((net) => net === 0));
    assert.equal(payments.length, active.length - mostGroups(active));
  }
});

test("twelve people are settled quickly", () => {
  const nets = [101, 57, 33, 29, 11, 5, -71, -64, -41, -30, -19, -11];
  const start = Date.now();
  assert.ok(applyPayments(nets, findPayments(nets)).every((net) => net === 0));
  assert.ok(Date.now() - start < 1000);
});
