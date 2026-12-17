/* MISSION CONTENT: What-if analysis. Change a guess, watch the answer: profit, scenarios, break-even and the price that hits a goal. */
(function () {
  'use strict';

  const price = r => r.pick([10, 12, 15, 20]);
  const unitCost = r => r.pick([4, 5, 6, 7]);
  const units = r => r.pick([200, 250, 300, 400]);
  const fixedCost = r => r.pick([600, 800, 1000, 1200]);
  const money = 'inputMoney';

  // Profit from a price, a cost per item, how many are sold and the fixed costs.
  const profit = XQKit.calc({
    inputs: [['Price each', price, money], ['Cost each', unitCost, money], ['Units sold', units], ['Fixed costs', fixedCost, money]],
    answer: 'Profit',
    formula: c => `(${c.ref(0)}-${c.ref(1)})*${c.ref(2)}-${c.ref(3)}`,
    parts: c => [[`(${c.ref(0)}-${c.ref(1)})`, 'What one item earns after its own cost.'], [`*${c.ref(2)}`, 'Times how many were sold.'], [`-${c.ref(3)}`, 'Then take away the fixed costs.']],
    tries: c => [{ [c.ref(0)]: c.v(0) + 3 }, { [c.ref(2)]: c.v(2) + 50 }],
    text: c => 'What profit does this plan make? Each item earns its price minus its cost, times the units sold, minus the fixed costs.',
    hints: c => ['Earnings per item first, then times the units, then take off the fixed costs.', `(${c.ref(0)}-${c.ref(1)})*${c.ref(2)}-${c.ref(3)}`, `=(${c.ref(0)}-${c.ref(1)})*${c.ref(2)}-${c.ref(3)}`]
  });

  // The same plan under a few guesses of how many will sell.
  const scenarios = (names, spread) => XQKit.table({
    inputs: [['Price each', price, money], ['Cost each', unitCost, money], ['Fixed costs', fixedCost, money]],
    heads: ['Scenario', 'Units sold', 'Profit'], reads: ['B'], styles: ['input', 'input'],
    rows: random => { const base = units(random); return names.map((n, i) => [n, Math.round(base * spread[i])]); },
    formula: (r, c) => `(${c.inputs[0].fixed}-${c.inputs[1].fixed})*B${r}-${c.inputs[2].fixed}`,
    parts: (r, c) => [[`(${c.inputs[0].fixed}-${c.inputs[1].fixed})`, 'What one item earns. The $ keeps these inputs fixed when you copy down.'], [`*B${r}`, 'Times the units of THIS scenario.'], [`-${c.inputs[2].fixed}`, 'Take off the fixed costs.']],
    tries: (r, c) => [{ ['B' + r]: 100 }, { ['B' + r]: 500 }],
    text: c => 'Show the profit for each scenario. The price, cost and fixed costs stay the same, only the units change.',
    hints: c => ['Pin the price, cost and fixed costs with $ (F4) so they stay put when you copy.', `Earn per item, times this row's units, minus fixed costs.`, `=(${c.inputs[0].fixed}-${c.inputs[1].fixed})*B${c.first}-${c.inputs[2].fixed}`]
  });

  // How many items must sell before the money in equals the money out?
  const breakEven = XQKit.calc({
    inputs: [['Price each', price, money], ['Cost each', unitCost, money], ['Fixed costs', fixedCost, money]],
    answer: 'Break-even units', format: 'number',
    formula: c => `ROUNDUP(${c.ref(2)}/(${c.ref(0)}-${c.ref(1)}),0)`,
    parts: c => [[`${c.ref(2)}/(${c.ref(0)}-${c.ref(1)})`, 'Fixed costs divided by what each item earns.'], ['ROUNDUP(..., 0)', 'You cannot sell part of an item, so round UP to a whole number.']],
    tries: c => [{ [c.ref(2)]: c.v(2) + 400 }, { [c.ref(0)]: c.v(0) + 5 }],
    text: c => 'How many items must be sold to just cover the fixed costs? Divide the fixed costs by what one item earns, and round UP to a whole item.',
    hints: c => ['Fixed costs divided by (price minus cost).', 'ROUNDUP(number, 0) makes it a whole number, rounding up.', `=ROUNDUP(${c.ref(2)}/(${c.ref(0)}-${c.ref(1)}),0)`]
  });

  // Goal seek by algebra: which price gives the profit we want?
  const goalPrice = XQKit.calc({
    inputs: [['Cost each', unitCost, money], ['Units sold', units], ['Fixed costs', fixedCost, money], ['Profit wanted', r => r.pick([500, 1000, 1500]), money]],
    answer: 'Price needed',
    formula: c => `(${c.ref(3)}+${c.ref(2)})/${c.ref(1)}+${c.ref(0)}`,
    parts: c => [[`(${c.ref(3)}+${c.ref(2)})`, 'The profit wanted plus the fixed costs is what the items must earn.'], [`/${c.ref(1)}`, 'Spread over the units sold: what each must earn.'], [`+${c.ref(0)}`, 'Add back the cost of each item.']],
    tries: c => [{ [c.ref(3)]: c.v(3) + 500 }, { [c.ref(1)]: c.v(1) + 100 }],
    text: c => 'What price per item gives the profit wanted? Think backwards: (profit wanted + fixed costs) divided by the units is what each item must earn. Then add the cost back.',
    hints: c => ['Goal Seek does this by trial. You can also work it backwards with a formula.', '(profit wanted + fixed costs) / units + cost each', `=(${c.ref(3)}+${c.ref(2)})/${c.ref(1)}+${c.ref(0)}`]
  });

  // Sales next year if growth is 5%, 10%...
  const growth = rates => XQKit.table({
    inputs: [['Sales now', r => r.pick([1000, 1500, 2000, 2500]), money]],
    heads: ['Growth', 'Sales next year'], reads: ['A'], styles: ['inputPct'],
    rows: () => rates.map(x => [x]),
    formula: (r, c) => `${c.inputs[0].fixed}*(1+A${r})`,
    parts: (r, c) => [[c.inputs[0].fixed, 'Sales now, pinned with $ so it stays put.'], [`(1+A${r})`, 'One plus the growth rate. 10% growth means 1.10 times as much.']],
    tries: (r, c) => [{ ['A' + r]: 0.5 }, { ['A' + r]: 0 }],
    text: c => 'Show next year\'s sales for each growth rate. Sales now stays the same, only the growth changes.',
    hints: c => ['Sales times (1 + the growth rate).', `Pin the Sales now cell with $.`, `=${c.inputs[0].fixed}*(1+A${c.first})`]
  });

  const margin = XQKit.calc({
    inputs: [['Price each', price, money], ['Cost each', unitCost, money]],
    answer: 'Gross margin', format: 'percent',
    formula: c => `(${c.ref(0)}-${c.ref(1)})/${c.ref(0)}`,
    parts: c => [[`(${c.ref(0)}-${c.ref(1)})`, 'What one item earns.'], [`/${c.ref(0)}`, 'As a share of the price. That is the gross margin, before fixed costs.']],
    tries: c => [{ [c.ref(0)]: c.v(0) + 5 }],
    text: c => 'What share of the price is profit? Divide what one item earns by the price. Format the answer as a percent.',
    hints: c => ['Earnings per item divided by the price.', 'Excel shows 0.4 as 40% when the box is formatted as a percent.', `=(${c.ref(0)}-${c.ref(1)})/${c.ref(0)}`]
  });

  // The two loan functions the Expert exam names.
  const loanInputs = [['Loan amount', r => r.pick([5000, 8000, 12000, 20000]), money], ['Yearly rate', r => r.pick([0.05, 0.06, 0.08]), 'inputPct']];
  const payment = XQKit.calc({
    inputs: [...loanInputs, ['Years', r => r.pick([2, 3, 4, 5])]],
    answer: 'Monthly payment',
    formula: c => `-PMT(${c.ref(1)}/12,${c.ref(2)}*12,${c.ref(0)})`,
    parts: c => [[`${c.ref(1)}/12`, 'The rate for one month.'], [`${c.ref(2)}*12`, 'How many monthly payments.'], [c.ref(0), 'The amount borrowed.'], ['-PMT', 'PMT answers with money going out, a negative number. The minus shows it as a normal payment.']],
    tries: c => [{ [c.ref(0)]: c.v(0) + 1000 }, { [c.ref(2)]: c.v(2) + 1 }],
    text: c => 'What is the monthly payment on this loan? Use PMT, with the monthly rate and the number of months.',
    hints: c => ['PMT(rate per month, number of months, amount).', 'Divide the rate by 12 and multiply the years by 12.', `=-PMT(${c.ref(1)}/12,${c.ref(2)}*12,${c.ref(0)})`]
  });
  const months = XQKit.calc({
    inputs: [...loanInputs, ['Payment each month', r => r.pick([400, 500, 600]), money]],
    answer: 'Months to repay', format: 'number',
    formula: c => `NPER(${c.ref(1)}/12,-${c.ref(2)},${c.ref(0)})`,
    parts: c => [['NPER', 'Counts how many payments are needed.'], [`${c.ref(1)}/12`, 'The rate for one month.'], [`-${c.ref(2)}`, 'The payment, with a minus because it goes out.'], [c.ref(0), 'The amount borrowed.']],
    tries: c => [{ [c.ref(2)]: c.v(2) + 100 }, { [c.ref(0)]: c.v(0) + 1000 }],
    text: c => 'Paying the amount shown each month, how many months does it take to repay the loan? Use NPER.',
    hints: c => ['NPER(rate per month, payment, amount).', 'Put a minus on the payment.', `=NPER(${c.ref(1)}/12,-${c.ref(2)},${c.ref(0)})`]
  });

  XQKit.level({
    id: 'whatif', topic: 'What-if analysis', icon: 'branch', title: 'What if we charge more?',
    exams: ['MO-211'], objective: 'MO-211 · What-if analysis: scenarios, break-even, goals, and loan payments with PMT and NPER',
    warmTitle: 'Warm-up: six jobs, no clock', timeLimit: 960,
    fileName: 'WhatIf-Stand', heading: 'Plan the stand', sheet: 'Stand', sheetTitle: 'Lemonade stand: what if...?',
    colWidths: [24, 16, 18, 14],
    story: {
      from: 'Theo, Lemonade stand owner',
      messages: ['What if I charge a dollar more? What if fewer people come? What if it rains all week?', 'Last year I guessed every time, and guessing cost me a Saturday.', 'Set the sheet up so I can change a guess and watch the answer move.'],
      button: 'Show me how to ask "what if".'
    },
    lesson: [
      { title: 'Inputs and answers', text: 'Put every guess (price, cost, units) in its own cell. Every answer is a formula that points at them. Change one input and every answer follows.' },
      { title: 'Scenarios side by side', text: 'List a few guesses (worst, base, best) and copy one formula across them. Pin the inputs that do not change with $.', formula: '=($B$5-$B$6)*B10-$B$7' },
      { title: 'Break-even', text: 'The break-even point is where earnings equal costs. Fixed costs divided by what each item earns, rounded up to whole items.', formula: '=ROUNDUP(B7/(B5-B6),0)' },
      { title: 'Goal Seek, by thinking backwards', text: 'Goal Seek (Data > What-If Analysis) hunts for the input that gives an answer you want. Often you can also turn the formula around yourself.' },
      { title: 'Goal Seek, step by step', text: 'Try it in real Excel: click the answer cell, then Data > What-If Analysis > Goal Seek. Set cell: the answer. To value: what you want. By changing cell: the input. Press OK.' },
      { title: 'Loans: PMT and NPER', text: 'PMT gives the monthly payment. NPER gives how many payments are needed. Both use the rate for one month, and money you pay has a minus.', formula: '=-PMT(B6/12,B7*12,B5)        =NPER(B6/12,-B7,B5)' }
    ],
    guided: [['What is the profit?', profit], ['Three scenarios', scenarios(['Rainy', 'Normal', 'Sunny'], [0.6, 1, 1.4])], ['Break-even point', breakEven], ['Which price hits the goal?', goalPrice], ['The loan payment', payment], ['Months to pay it off', months]],
    challenge: [['The plan\'s profit', profit], ['Five scenarios', scenarios(['Awful', 'Bad', 'Normal', 'Good', 'Great'], [0.4, 0.7, 1, 1.3, 1.6])], ['Break-even', breakEven], ['Profit margin', margin], ['Sales under growth', growth([0.05, 0.1, 0.15, 0.2])], ['Payment on the van', payment], ['When is it paid off?', months]],
    reactions: { win: 'Theo: "I changed one number and every answer moved. This is better than a crystal ball."', late: 'Theo: "Right, but the stand had already closed. Next summer!"', fail: 'Theo: "A couple of answers would not survive a what-if."' }
  });

  XQKit.tour('whatif', {
    title: 'Ask "what if"', cols: [['A', 150], ['B', 100], ['C', 110]], rows: [1, 2, 3, 4, 5, 6],
    cells: { A1: 'Price each', B1: '$12.00', A2: 'Cost each', B2: '$5.00', A3: 'Units sold', B3: '300', A4: 'Fixed costs', B4: '$800.00', A6: 'Profit', B6: '=(B1-B2)*B3-B4' },
    say: [
      ['A what-if sheet keeps every guess in its own box: price, cost, how many. The answers are formulas that point at them.', ['B1', 'B2', 'B3', 'B4']],
      ['Profit is what one item earns, times how many sold, minus the fixed costs.', ['B6']],
      ['Change the price in B1 and the profit changes by itself. That is asking "what if".', ['B1', 'B6']],
      ['To compare guesses side by side, copy the same formula across a list of scenarios. Pin the inputs that stay the same with $.']
    ],
    practice: {
      cols: [['A', 90], ['B', 70], ['C', 30], ['D', 230]], rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      cells: { A1: 'Plan', D1: 'Answer', A2: 'Price', B2: 12, A3: 'Cost each', B3: 7, A4: 'Units', B4: 400, A5: 'Fixed costs', B5: 1000, A7: 'Profit wanted', B7: 2000, A8: 'Growth', B8: 0.1, A10: 'Loan', B10: 12000, A11: 'Yearly rate', B11: 0.06, A12: 'Years', B12: 3, A13: 'Payment', B13: 500 }
    },
    build: [
      ['D2', '=(B2-B3)*B4-B5', 1000, 'Profit is what one item earns, times the units, minus the fixed costs. Every guess is in its own cell. Type:'],
      ['D3', '=ROUNDUP(B5/(B2-B3),0)', 200, 'Break-even: how many to sell to cover the fixed costs, rounded up to whole items. Type:'],
      ['D4', '=(B2-B3)/B2', 0.42, 'Gross margin is what one item earns divided by its price. 0.42 is 42 percent. Type:'],
      ['D5', '=(B7+B5)/B4+B3', 14.5, 'Which price reaches the profit you want? Work backwards. Goal Seek finds the same number by trial. Type:'],
      ['D6', '=B4*(1+B8)', 440, 'Units after growth: now, times one plus the growth rate. Type:'],
      ['D7', '=-PMT(B11/12,B12*12,B10)', 365.06, 'PMT is the monthly payment: rate for one month, number of months, amount. The minus shows it as money you pay. Type:'],
      ['D8', '=NPER(B11/12,-B13,B10)', 25.63, 'NPER is how many months at 500 a month. 25.63 means 26 payments, the last one smaller. Put a minus on the payment. Type:']
    ],
    tips: [
      ['Tip: never type a guess inside a formula. Point at the cell that holds it, so you can change it later.'],
      ['Tip: whole items cannot be split. ROUNDUP rounds up to the next whole number.'],
      ['Tip: to go backwards from a goal, turn the formula around, or use Goal Seek. Good luck!']
    ]
  });
})();
