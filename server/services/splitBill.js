// Who owes whom. Works in the smallest unit (paise, cents), because adding decimals
// such as 0.1 + 0.2 slowly drifts away from the real total.
const unitsPer = (currency) => (currency === "JPY" ? 1 : 100); // yen has no smaller unit

// 100 split 3 ways -> [34, 33, 33]. The parts always add up to the whole.
const splitEvenly = (amount, count) => {
  const share = Math.floor(amount / count);
  const extra = amount - share * count;
  return Array.from({ length: count }, (_, i) => share + (i < extra ? 1 : 0));
};

// nets: what each person gets back (positive) or still owes (negative). They add up to 0.
//
// A group of n people whose nets add up to 0 can always settle in n - 1 payments. So the
// fewest payments come from cutting everyone into as many such groups as possible.
// best[set] is the most groups that can be closed while adding the people in `set` one by
// one. With at most 12 people that is 4,096 sets, so trying them all is instant.
const findGroups = (nets) => {
  const size = 1 << nets.length;
  const total = new Array(size).fill(0);
  const best = new Array(size).fill(0);
  const last = new Array(size).fill(-1); // who was added last in the best order

  for (let set = 1; set < size; set += 1) {
    const lowest = 31 - Math.clz32(set & -set);
    total[set] = total[set & (set - 1)] + nets[lowest];

    let mostBefore = -1;
    for (let person = 0; person < nets.length; person += 1) {
      const before = set ^ (1 << person);
      if (set & (1 << person) && best[before] > mostBefore) {
        mostBefore = best[before];
        last[set] = person;
      }
    }
    best[set] = mostBefore + (total[set] === 0 ? 1 : 0);
  }

  // Walk back. Every time the rest adds up to 0, a group is complete.
  const groups = [];
  let group = [];
  for (let set = size - 1; set > 0; ) {
    group.push(last[set]);
    set ^= 1 << last[set];
    if (total[set] === 0) {
      groups.push(group);
      group = [];
    }
  }
  return groups;
};

// Inside a group: the biggest debt pays the biggest credit until everyone is at 0.
const settleGroup = (group, nets) => {
  const left = new Map(group.map((person) => [person, nets[person]]));
  const payments = [];

  while ([...left.values()].some((net) => net !== 0)) {
    const sorted = [...left.keys()].sort((a, b) => left.get(a) - left.get(b));
    const from = sorted[0];
    const to = sorted.at(-1);
    const amount = Math.min(-left.get(from), left.get(to));

    payments.push({ from, to, amount });
    left.set(from, left.get(from) + amount);
    left.set(to, left.get(to) - amount);
  }
  return payments;
};

const findPayments = (nets) => {
  const people = nets.map((_, i) => i).filter((i) => nets[i] !== 0);
  const active = people.map((i) => nets[i]);

  return findGroups(active)
    .flatMap((group) => settleGroup(group, active))
    .map(({ from, to, amount }) => ({ from: people[from], to: people[to], amount }));
};

// memberIds: strings. expenses: { amount, paidBy, splitBetween }, ids as strings or ObjectIds.
// Expenses without a payer were not shared, so they are left out and counted.
// -> { balances: [{ memberId, paid, share, net }], payments: [{ from, to, amount }], notSplit }
const splitBill = (memberIds, expenses, currency) => {
  const units = unitsPer(currency);
  const indexOf = new Map(memberIds.map((id, i) => [id, i]));
  const paid = memberIds.map(() => 0);
  const share = memberIds.map(() => 0);
  const shared = expenses.filter(({ paidBy }) => paidBy);

  for (const { amount, paidBy, splitBetween } of shared) {
    const whole = Math.round(amount * units);
    paid[indexOf.get(String(paidBy))] += whole;
    splitEvenly(whole, splitBetween.length).forEach((part, i) => {
      share[indexOf.get(String(splitBetween[i]))] += part;
    });
  }

  const nets = memberIds.map((_, i) => paid[i] - share[i]);

  return {
    balances: memberIds.map((memberId, i) => ({
      memberId,
      paid: paid[i] / units,
      share: share[i] / units,
      net: nets[i] / units,
    })),
    payments: findPayments(nets).map(({ from, to, amount }) => ({
      from: memberIds[from],
      to: memberIds[to],
      amount: amount / units,
    })),
    notSplit: expenses.length - shared.length,
  };
};

module.exports = { splitBill, splitEvenly, findPayments };
