/* MISSION CONTENT: Loans and PMT. Monthly payments, total interest and what a payment can buy. */
(function () {
  'use strict';

  const loanInputs = () => [['Loan amount', r => r.pick([8000, 12000, 18000, 24000]), 'inputMoney'], ['Yearly rate', r => r.pick([0.04, 0.06, 0.08, 0.09]), 'inputPct'], ['Years', r => r.pick([3, 4, 5])]];
  const swaps = c => [{ [c.ref(0)]: c.v(0) + 5000 }, { [c.ref(1)]: c.v(1) + 0.03 }, { [c.ref(2)]: c.v(2) + 2 }];
  const PAY = c => `-PMT(${c.ref(1)}/12,${c.ref(2)}*12,${c.ref(0)})`;
  const PAYPARTS = c => [[`${c.ref(1)}/12`, 'The yearly rate becomes a monthly rate.'], [`${c.ref(2)}*12`, 'The years become a number of monthly payments.'], [c.ref(0), 'The amount borrowed.'], ['-PMT(...)', 'PMT answers with a negative number because it is money going out. The minus in front flips it to a positive payment.']];

  const payment = XQKit.calc({
    inputs: loanInputs(), answer: 'Monthly payment', formula: PAY, parts: PAYPARTS, tries: swaps,
    text: () => 'What is the monthly payment on this loan? PMT wants the monthly rate, the number of monthly payments, and the amount borrowed.',
    hints: c => ['PMT(rate per month, number of payments, loan).', 'Divide the yearly rate by 12 and multiply the years by 12. Put a minus in front to show it positive.', '=' + PAY(c)]
  });
  const totalPaid = XQKit.calc({
    inputs: loanInputs(), answer: 'Total repaid', formula: c => `${PAY(c)}*${c.ref(2)}*12`,
    parts: c => [[PAY(c), 'The monthly payment.'], [`*${c.ref(2)}*12`, 'Times the number of months: that is everything repaid.']], tries: swaps,
    text: () => 'How much will be repaid in total? The monthly payment times the number of months.',
    hints: c => ['The monthly payment first, then times the months.', `Months are ${c.ref(2)}*12.`, `=${PAY(c)}*${c.ref(2)}*12`]
  });
  const interest = XQKit.calc({
    inputs: loanInputs(), answer: 'Total interest', formula: c => `${PAY(c)}*${c.ref(2)}*12-${c.ref(0)}`,
    parts: c => [[`${PAY(c)}*${c.ref(2)}*12`, 'Everything repaid.'], [`-${c.ref(0)}`, 'Minus what was borrowed. What is left is the interest: the price of the loan.']], tries: swaps,
    text: () => 'How much interest will be paid? Everything repaid, minus the amount borrowed.',
    hints: c => ['Total repaid, minus the loan.', 'Total repaid is the payment times the months.', `=${PAY(c)}*${c.ref(2)}*12-${c.ref(0)}`]
  });
  const byRate = rates => XQKit.table({
    inputs: [['Loan amount', r => r.pick([10000, 15000, 20000]), 'inputMoney'], ['Years', r => r.pick([3, 4, 5])]],
    heads: ['Yearly rate', 'Monthly payment'], reads: ['A'], styles: ['inputPct'],
    rows: () => rates.map(x => [x]),
    formula: (r, c) => `-PMT(A${r}/12,${c.inputs[1].fixed}*12,${c.inputs[0].fixed})`,
    parts: (r, c) => [[`A${r}/12`, 'This row\'s rate, per month.'], [`${c.inputs[1].fixed}*12`, 'The number of months. The $ keeps the years cell put.'], [c.inputs[0].fixed, 'The loan, locked.']],
    tries: (r, c) => [{ ['A' + r]: 0.02 }, { ['A' + r]: 0.12 }],
    text: c => 'Show the monthly payment at each rate. The loan and the years stay the same.',
    hints: c => ['Same PMT, but the rate comes from each row.', 'Lock the loan and the years with $.', `=-PMT(A${c.first}/12,${c.inputs[1].fixed}*12,${c.inputs[0].fixed})`]
  });
  const byYears = years => XQKit.table({
    inputs: [['Loan amount', r => r.pick([10000, 15000, 20000]), 'inputMoney'], ['Yearly rate', r => r.pick([0.05, 0.07]), 'inputPct']],
    heads: ['Years', 'Monthly payment'], reads: ['A'],
    rows: () => years.map(x => [x]),
    formula: (r, c) => `-PMT(${c.inputs[1].fixed}/12,A${r}*12,${c.inputs[0].fixed})`,
    parts: (r, c) => [[`${c.inputs[1].fixed}/12`, 'The rate, per month, locked.'], [`A${r}*12`, 'This row\'s years, as months.'], [c.inputs[0].fixed, 'The loan, locked.']],
    tries: (r, c) => [{ ['A' + r]: 1 }, { ['A' + r]: 10 }],
    text: c => 'Show the monthly payment if the loan is paid over each number of years. A longer loan means smaller payments... but what happens to the interest?',
    hints: c => ['Same PMT, but the years come from each row.', 'Lock the loan and the rate with $.', `=-PMT(${c.inputs[1].fixed}/12,A${c.first}*12,${c.inputs[0].fixed})`]
  });
  const afford = XQKit.calc({
    inputs: [['Monthly budget', r => r.pick([200, 300, 400]), 'inputMoney'], ['Yearly rate', r => r.pick([0.05, 0.07, 0.09]), 'inputPct'], ['Years', r => r.pick([3, 4, 5])]],
    answer: 'You can borrow', formula: c => `PV(${c.ref(1)}/12,${c.ref(2)}*12,-${c.ref(0)})`,
    parts: c => [[`${c.ref(1)}/12`, 'Monthly rate.'], [`${c.ref(2)}*12`, 'Number of payments.'], [`-${c.ref(0)}`, 'The payment, as money going out (negative). PV then answers with a positive loan.']],
    tries: c => [{ [c.ref(0)]: c.v(0) + 100 }, { [c.ref(1)]: c.v(1) + 0.02 }],
    text: () => 'Turn it around: how much can you borrow if you can pay the monthly budget? PV is PMT\'s opposite: it works out the loan from the payment.',
    hints: c => ['PV(rate per month, number of payments, payment).', 'Put a minus on the payment so the answer comes out positive.', `=PV(${c.ref(1)}/12,${c.ref(2)}*12,-${c.ref(0)})`]
  });
  const savings = XQKit.calc({
    inputs: [['Monthly saving', r => r.pick([100, 150, 200]), 'inputMoney'], ['Yearly rate', r => r.pick([0.03, 0.04, 0.05]), 'inputPct'], ['Years', r => r.pick([3, 5, 10])]],
    answer: 'Savings at the end', formula: c => `FV(${c.ref(1)}/12,${c.ref(2)}*12,-${c.ref(0)})`,
    parts: c => [[`${c.ref(1)}/12`, 'Monthly rate.'], [`${c.ref(2)}*12`, 'Number of deposits.'], [`-${c.ref(0)}`, 'Each deposit, as money going out (negative), so FV answers positive.']],
    tries: c => [{ [c.ref(0)]: c.v(0) + 50 }, { [c.ref(2)]: c.v(2) + 1 }],
    text: () => 'The same maths works for saving. If you put the monthly saving aside every month and it earns the yearly rate, what is the pile worth at the end? That is FV.',
    hints: c => ['FV(rate per month, number of deposits, deposit).', 'Put a minus on the deposit.', `=FV(${c.ref(1)}/12,${c.ref(2)}*12,-${c.ref(0)})`]
  });
  const howLong = XQKit.calc({
    inputs: [['Loan amount', r => r.pick([8000, 12000, 18000]), 'inputMoney'], ['Yearly rate', r => r.pick([0.04, 0.06, 0.08]), 'inputPct'], ['Monthly payment', r => r.pick([250, 300, 400]), 'inputMoney']],
    answer: 'Months to repay', format: 'number', formula: c => `NPER(${c.ref(1)}/12,-${c.ref(2)},${c.ref(0)})`,
    parts: c => [[`${c.ref(1)}/12`, 'Monthly rate.'], [`-${c.ref(2)}`, 'The payment, as money going out (negative).'], [c.ref(0), 'The loan. NPER answers how many monthly payments it takes to pay it off.']],
    tries: c => [{ [c.ref(2)]: c.v(2) + 100 }, { [c.ref(0)]: c.v(0) + 3000 }],
    text: () => 'Turn it around again: if you pay the monthly payment shown, how many MONTHS does it take to repay the loan? NPER counts the payments. A fraction means one more, smaller, last payment.',
    hints: c => ['NPER(rate per month, payment, loan).', 'Put a minus on the payment.', `=NPER(${c.ref(1)}/12,-${c.ref(2)},${c.ref(0)})`]
  });

  XQKit.level({
    id: 'loans', topic: 'Loans and PMT', icon: 'money', title: 'The van costs how much a month?',
    exams: ['MO-211'], objective: 'Finance · PMT for payments, total interest, PV for what you can borrow and FV for savings',
    fileName: 'Loans-Van', heading: 'Plan the loan', sheet: 'Loan', sheetTitle: 'Van loan: what does it really cost?',
    colWidths: [24, 18, 18],
    story: {
      from: 'Lena, Bakery owner',
      messages: ['I want a van for deliveries, but the dealer only talks about monthly payments.', 'I want to know the real cost: what I pay each month, how much interest, and what I can afford.', 'Excel has a function for exactly this. Let us use it.'],
      button: 'Show me PMT.'
    },
    lesson: [
      { title: 'PMT', text: 'PMT works out the payment of a loan. It needs the rate PER PERIOD, the number of periods, and the loan amount.', formula: '=-PMT(B6/12, B7*12, B5)' },
      { title: 'Months, not years', text: 'Payments are monthly, so divide the yearly rate by 12 and multiply the years by 12. Mixing them up is the classic mistake.' },
      { title: 'Why the minus?', text: 'Excel treats money you pay as negative, so PMT answers with a negative number. A minus in front shows it as a normal payment.' },
      { title: 'Interest and the opposites', text: 'Total repaid minus the loan is the interest. PV works backwards from a payment to a loan, and FV tells you what regular saving grows into.', example: '=PV(B6/12, B7*12, -B5)' }
    ],
    guided: [['The monthly payment', payment], ['Everything repaid', totalPaid], ['The price of the loan', interest], ['Payment at different rates', byRate([0.04, 0.06, 0.08])]],
    challenge: [['The monthly payment', payment], ['Total interest', interest], ['Short loan or long loan?', byYears([3, 4, 5, 7])], ['What can I afford?', afford], ['Saving up instead', savings], ['How long to repay?', howLong]],
    reactions: { win: 'Lena: "I know exactly what the van costs. Time to order the flour."', late: 'Lena: "All right, but the dealer closed. I will call tomorrow."', fail: 'Lena: "Those payments would not match the dealer\'s numbers."' }
  });

  XQKit.tour('loans', {
    title: 'How PMT thinks', cols: [['A', 130], ['B', 110]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Loan amount', B1: '$12,000', A2: 'Yearly rate', B2: '6%', A3: 'Years', B3: '4', A5: 'Monthly payment', B5: '=-PMT(B2/12,B3*12,B1)' },
    say: [
      ['A loan is paid back in equal monthly payments. PMT works out how big each one is.', ['B1', 'B2', 'B3']],
      ['PMT counts in MONTHS. So the yearly rate becomes B2/12, and the years become B3*12 payments.', ['B2', 'B3']],
      ['The last part is the loan itself. PMT answers with a negative number because it is money going out, so put a minus in front.', ['B5']],
      ['Everything repaid is the payment times the months. Take away the loan and what is left is the interest.']
    ],
    tips: [
      ['Tip: if the answer looks 12 times too big or too small, check the /12 and *12.'],
      ['Tip: a longer loan has smaller payments but more interest. Compare them side by side.'],
      ['Tip: point at the cells instead of typing the rate. Then you can change a guess and watch the payment. Good luck!']
    ]
  });
})();
