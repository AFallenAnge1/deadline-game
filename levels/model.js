/* MISSION CONTENT: Boss: Valuation model. A small company model that ends in a price tag. */
(function () {
  'use strict';

  const money = 'inputMoney';
  const years = [1, 2, 3, 4, 5];

  // Revenue grows by the same rate each year.
  const revenue = XQKit.table({
    inputs: [['Revenue now', r => r.pick([800, 1000, 1200, 1500]) * 100, money], ['Growth per year', r => r.pick([0.05, 0.08, 0.1]), 'inputPct']],
    heads: ['Year', 'Revenue'], reads: ['A'], rows: () => years.map(y => [y]),
    formula: (r, c) => `${c.inputs[0].fixed}*(1+${c.inputs[1].fixed})^A${r}`,
    parts: (r, c) => [[c.inputs[0].fixed, 'Revenue now, locked with $.'], [`(1+${c.inputs[1].fixed})`, 'One plus the growth rate, locked.'], [`^A${r}`, 'To the power of this row\'s year: each year multiplies by the growth once more.']],
    tries: (r, c) => [{ ['A' + r]: 0 }, { ['A' + r]: 8 }],
    text: c => 'Forecast the revenue for each of the next five years. Each year, revenue grows by the same rate on top of today\'s revenue: revenue now times (1 + growth) to the power of the year.',
    hints: c => ['Revenue now times (1 + growth), raised to the year number.', 'Lock the two inputs with $.', `=${c.inputs[0].fixed}*(1+${c.inputs[1].fixed})^A${c.first}`]
  });

  // Profit is a share of revenue.
  const profit = XQKit.table({
    inputs: [['Profit margin', r => r.pick([0.1, 0.12, 0.15, 0.2]), 'inputPct']],
    heads: ['Year', 'Revenue', 'Profit'], reads: ['B'], styles: ['input', money],
    rows: random => { const base = random.int(8, 15) * 10000; return years.map((y, i) => [y, Math.round(base * 1.08 ** (i + 1) / 100) * 100]); },
    formula: (r, c) => `B${r}*${c.inputs[0].fixed}`,
    parts: (r, c) => [[`B${r}`, 'This year\'s revenue.'], [`*${c.inputs[0].fixed}`, 'Times the profit margin, locked with $.']],
    tries: (r, c) => [{ ['B' + r]: 50000 }],
    text: c => 'The company keeps a share of its revenue as profit: the profit margin. What is the profit each year?',
    hints: c => ['Revenue times the margin.', 'Lock the margin with $.', `=B${c.first}*${c.inputs[0].fixed}`]
  });

  // Each year's profit shrunk back to today.
  const today = XQKit.table({
    inputs: [['Discount rate', r => r.pick([0.08, 0.1, 0.12]), 'inputPct']],
    heads: ['Year', 'Profit', 'Worth today'], reads: ['A', 'B'], styles: ['input', money],
    rows: random => { const base = random.int(10, 20) * 1000; return years.map((y, i) => [y, Math.round(base * (1 + i * 0.1) / 10) * 10]); },
    formula: (r, c) => `B${r}/(1+${c.inputs[0].fixed})^A${r}`,
    parts: (r, c) => [[`B${r}`, 'This year\'s profit.'], [`(1+${c.inputs[0].fixed})^A${r}`, 'Shrinks it by the discount rate once for every year of waiting.']],
    tries: (r, c) => [{ ['A' + r]: 1 }, { ['B' + r]: 1000 }],
    text: c => 'Profit in year 4 is worth less than profit today. Shrink each year\'s profit back to today: divide it by (1 + discount rate) to the power of its year.',
    hints: c => ['Profit divided by (1 + rate) to the power of the year.', 'Lock the discount rate with $.', `=B${c.first}/(1+${c.inputs[0].fixed})^A${c.first}`]
  });

  // The same thing in one function.
  const npv = XQKit.calc({
    inputs: [['Discount rate', r => r.pick([0.08, 0.1, 0.12]), 'inputPct']],
    list: { labels: i => 'Year ' + (i + 1) + ' profit', values: random => { const b = random.int(10, 20) * 1000; return years.map((y, i) => Math.round(b * (1 + i * 0.1) / 10) * 10); } },
    answer: 'Value of five years of profit',
    formula: c => `NPV(${c.ref(0)},${c.list.range})`,
    parts: c => [[`NPV(${c.ref(0)},${c.list.range})`, 'Every year of profit, shrunk back to today and added up. All five years are in the future, so none sits outside NPV.']],
    tries: c => [{ [c.list.refs[0]]: c.list.vals[0] + 5000 }, { [c.ref(0)]: c.v(0) + 0.05 }],
    text: c => 'Add up the five years of profit, each shrunk back to today. NPV does it in one go. All five years are in the future, so give NPV the whole list.',
    hints: c => ['NPV(rate, the profits).', 'No Year 0 here: every amount is in the future.', `=NPV(${c.ref(0)},${c.list.range})`]
  });

  const equity = XQKit.calc({
    inputs: [['Value of five years', r => r.int(40, 90) * 1000, money], ['Cash in the bank', r => r.int(5, 25) * 1000, money], ['Debt', r => r.int(2, 30) * 1000, money]],
    answer: 'What the owners own',
    formula: c => `${c.ref(0)}+${c.ref(1)}-${c.ref(2)}`,
    parts: c => [[c.ref(0), 'What the profits are worth.'], [`+${c.ref(1)}`, 'Plus the cash the company holds.'], [`-${c.ref(2)}`, 'Minus what it owes. The rest belongs to the owners.']],
    tries: c => [{ [c.ref(0)]: c.v(0) + 10000 }, { [c.ref(2)]: c.v(2) + 10000 }],
    text: () => 'What is the company worth to its owners? Start with the value of the five years, add the cash, and take away the debt.',
    hints: c => ['Value plus cash, minus debt.', 'Point at the three cells.', `=${c.ref(0)}+${c.ref(1)}-${c.ref(2)}`]
  });

  const perShare = XQKit.calc({
    inputs: [['Owners\' worth', r => r.int(60, 120) * 1000, money], ['Shares', r => r.pick([7000, 8000, 9000, 11000])]],
    answer: 'Value per share',
    formula: c => `ROUND(${c.ref(0)}/${c.ref(1)},2)`,
    parts: c => [[`${c.ref(0)}/${c.ref(1)}`, 'The worth divided by the number of shares.'], ['ROUND(..., 2)', 'Rounded to cents, like a real price.']],
    tries: c => [{ [c.ref(0)]: c.v(0) + 12345 }, { [c.ref(1)]: c.v(1) + 777 }],
    text: () => 'What is one share worth? Divide the owners\' worth by the number of shares, and round to cents.',
    hints: c => ['Divide worth by shares.', 'ROUND(number, 2) gives cents.', `=ROUND(${c.ref(0)}/${c.ref(1)},2)`]
  });

  const verdict = XQKit.calc({
    inputs: [['Value per share', r => r.int(40, 120) + r.pick([0, 0.5]), money], ['Asking price per share', r => r.int(40, 120), money]],
    answer: 'Buy or pass',
    formula: c => `IF(${c.ref(0)}>${c.ref(1)},"Buy","Pass")`,
    parts: c => [[`${c.ref(0)}>${c.ref(1)}`, 'Is the share worth more than the asking price?'], ['"Buy","Pass"', 'Yes: buy. No: pass.']],
    tries: c => [{ [c.ref(0)]: c.v(1) + 5 }, { [c.ref(0)]: c.v(1) - 5 }],
    text: () => 'The owner asks a price per share. If the share is worth MORE than the asking price, show "Buy". Otherwise show "Pass".',
    hints: c => ['IF the worth is more than the price.', 'Point at both cells.', `=IF(${c.ref(0)}>${c.ref(1)},"Buy","Pass")`]
  });

  XQKit.level({
    id: 'model', topic: 'Boss: Valuation model', icon: 'exam', title: 'A bakery for sale',
    exams: [], objective: 'Finance boss · Forecast revenue and profit, discount to today, subtract debt and end with a price per share',
    fileName: 'Valuation-Bakery', heading: 'Price the bakery', sheet: 'Model', sheetTitle: 'Bakery valuation: from revenue to price',
    timeLimit: 1200, colWidths: [30, 16, 16],
    story: {
      from: 'Owen, Investor',
      messages: ['A small bakery is for sale, and the owner wants a price per share.', 'I do not want a number from thin air. I want a model I can follow: revenue, then profit, then what it is worth today.', 'Build it step by step. If every step is a formula, I can change a guess and see the price move.'],
      button: 'Show me how a valuation is built.'
    },
    lesson: [
      { title: 'Forecast the business', text: 'Start with revenue now and a growth rate. Each year multiplies once more: revenue now times (1 + growth) to the power of the year.', formula: '=$B$5*(1+$B$6)^A9' },
      { title: 'Profit and time', text: 'Profit is a share of revenue. But profit in year 5 is worth less than profit today, so shrink it back with the discount rate. NPV adds the shrunk profits up. This is a simplified floor estimate: real valuations discount free cash flow and add a value for the years after year 5.', formula: '=NPV(B5, B8:B12)' },
      { title: 'From value to owners', text: 'Add the cash the company holds and take away its debt. What is left belongs to the owners.' },
      { title: 'Price per share', text: 'Divide by the number of shares, round to cents, and compare with the asking price. Every number is a formula, so a changed guess moves the answer.' }
    ],
    guided: [['Revenue for five years', revenue], ['Profit each year', profit], ['Worth today', today], ['What the owners own', equity]],
    challenge: [['Revenue forecast', revenue], ['Profit each year', profit], ['Each year worth today', today], ['Value of five years', npv], ['What the owners own', equity], ['Value per share', perShare], ['Buy or pass?', verdict]],
    reactions: { win: 'Owen: "A model I can follow and a price I can defend. Pleasure doing business."', late: 'Owen: "A fine model, but another investor bought the bakery. I will keep it for the next one."', fail: 'Owen: "The model has a hole in it. I cannot pay on that."' }
  });

  XQKit.tour('model', {
    title: 'How a valuation is built', cols: [['A', 150], ['B', 120]], rows: [1, 2, 3, 4, 5, 6],
    cells: { A1: 'Revenue now', B1: '$100,000', A2: 'Growth', B2: '8%', A3: 'Year 1 revenue', B3: '=B1*(1+B2)^1', A4: 'Profit margin', B4: '15%', A5: 'Year 1 profit', B5: '=B3*B4', A6: 'Worth today', B6: '=B5/(1+10%)^1' },
    say: [
      ['A valuation answers one question: what is this business worth? It is built in steps, and every step is a formula.'],
      ['Step 1: forecast revenue. Revenue now, growing by the same rate each year.', ['B1', 'B2', 'B3']],
      ['Step 2: profit is a share of revenue.', ['B4', 'B5']],
      ['Step 3: profit later is worth less than profit now. Shrink each year back to today with the discount rate.', ['B6']],
      ['Step 4: add the cash, take away the debt, divide by the shares. That is the price per share.']
    ],
    tips: [
      ['Tip: lock the inputs with $ so you can copy a formula down all five years.'],
      ['Tip: keep every guess (growth, margin, discount rate) in its own cell and point at it. Then you can ask "what if".'],
      ['Tip: build one step at a time and check it before moving on. Good luck, this is the boss!']
    ]
  });
})();
