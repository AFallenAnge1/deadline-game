/* MISSION CONTENT: Budget vs. actual. Find where spending drifted from the plan, and by how much. */
(function () {
  'use strict';

  const CATS = ['Rent', 'Wages', 'Supplies', 'Marketing', 'Travel', 'Software'];
  const lines = (count, step = 50) => random => random.shuffle(CATS).slice(0, count).map(c => {
    const budget = random.int(4, 30) * step;
    return [c, budget, budget + random.int(-4, 5) * (step / 2)];
  });

  // Actual minus budget: positive means overspent.
  const variance = count => XQKit.table({
    heads: ['Category', 'Budget', 'Actual', 'Over (+) / under (-)'], reads: ['B', 'C'], styles: ['input', 'inputMoney', 'inputMoney'], lockInputs: false,
    rows: lines(count),
    formula: r => `C${r}-B${r}`,
    parts: r => [[`C${r}`, 'What was actually spent.'], ['-', 'Take away...'], [`B${r}`, 'what was planned. Positive means overspent, negative means under.']],
    tries: r => [{ ['C' + r]: 5000 }, { ['B' + r]: 5000 }],
    text: c => 'Show how far each line is from its budget: the actual spending minus the budget. Over budget should come out positive.',
    hints: c => ['Actual minus budget.', 'Order matters: a positive answer means overspent.', `=C${c.first}-B${c.first}`]
  });

  // The same gap as a percent of the budget.
  const percentOver = count => XQKit.table({
    heads: ['Category', 'Budget', 'Actual', '% over budget'], reads: ['B', 'C'], styles: ['input', 'inputMoney', 'inputMoney'], format: 'percent', lockInputs: false,
    rows: lines(count),
    formula: r => `(C${r}-B${r})/B${r}`,
    parts: r => [[`(C${r}-B${r})`, 'The gap: actual minus budget.'], [`/B${r}`, 'Divided by the budget, so the gap is a share of the plan.']],
    tries: r => [{ ['C' + r]: 5000 }, { ['B' + r]: 1000 }],
    text: c => 'Show the gap as a percent of the budget: (actual - budget) divided by the budget. Format the answers as percents.',
    hints: c => ['First the gap, then divide it by the budget.', 'Put the subtraction in brackets before dividing.', `=(C${c.first}-B${c.first})/B${c.first}`]
  });

  // Flag lines that drifted more than the allowed share.
  const review = count => XQKit.table({
    inputs: [['Allowed overspend', r => r.pick([0.05, 0.1, 0.15]), 'inputPct']],
    heads: ['Category', 'Budget', 'Actual', 'Status'], reads: ['B', 'C'], styles: ['input', 'inputMoney', 'inputMoney'],
    rows: lines(count),
    formula: (r, c) => `IF((C${r}-B${r})/B${r}>${c.inputs[0].fixed},"Review","OK")`,
    parts: (r, c) => [[`(C${r}-B${r})/B${r}`, 'The overspend as a share of the budget.'], [`>${c.inputs[0].fixed}`, 'Is it more than the allowed share? The $ keeps the limit put when you copy.'], ['"Review","OK"', 'What to show.']],
    tries: (r, c) => [{ ['B' + r]: 1000, ['C' + r]: Math.round(1000 * (1 + c.inputs[0].v)) - 10 }, { ['B' + r]: 1000, ['C' + r]: Math.round(1000 * (1 + c.inputs[0].v)) + 10 }, { ['B' + r]: 1000, ['C' + r]: 800 }],
    text: c => `Show "Review" when a line is over budget by MORE than the allowed overspend in ${c.inputs[0].ref}, and "OK" otherwise.`,
    hints: c => ['Work out the overspend as a share of the budget first.', 'Compare it with the allowed share, locked with $.', `=IF((C${c.first}-B${c.first})/B${c.first}>${c.inputs[0].fixed},"Review","OK")`]
  });

  // Each line's share of the total actual spending.
  const share = count => XQKit.table({
    heads: ['Category', 'Budget', 'Actual', 'Share of spending'], reads: ['C'], styles: ['input', 'inputMoney', 'inputMoney'], format: 'percent', lockInputs: false,
    rows: lines(count),
    formula: (r, c) => `C${r}/SUM(${c.lock('C')})`,
    parts: (r, c) => [[`C${r}`, 'This line\'s actual spending.'], [`SUM(${c.lock('C')})`, 'All the actual spending, locked with $ so the range does not slide.']],
    tries: r => [{ ['C' + r]: 10 }],
    text: c => 'What share of all the actual spending is each line? Format the answers as percents.',
    hints: c => ['This line divided by the total of the column.', 'Lock the total range with $ (F4).', `=C${c.first}/SUM($C$${c.first}:$C$${c.last})`]
  });

  // Add up only the overspends.
  const totalOver = XQKit.calc({
    list: { labels: i => CATS[i], values: random => [random.int(-4, 3) * 40, random.int(1, 4) * 30, random.int(-3, 3) * 25, random.int(1, 5) * 20, random.int(-4, 2) * 35], style: 'input' },
    answer: 'Total overspend',
    formula: c => `SUMIF(${c.list.range},">0")`,
    parts: c => [['SUMIF', 'Adds only the boxes that pass a test.'], ['">0"', 'The test: more than zero, so only the overspends. The underspends are skipped.']],
    tries: c => [{ [c.list.refs[0]]: 500 }, { [c.list.refs[1]]: -300 }],
    text: c => 'The list shows each line over (+) or under (-) budget. Add up ONLY the overspends: the numbers above zero.',
    hints: c => ['SUMIF can add only some of the numbers.', 'The test is ">0", with quote marks.', `=SUMIF(${c.list.range},">0")`],
    need: c => c.list.refs
  });

  XQKit.level({
    id: 'budget', topic: 'Budget vs. actual', icon: 'money', title: 'Where did the money go?',
    exams: [], objective: 'Finance · Compare spending with the plan: variance, percent variance and flags',
    fileName: 'Budget-vs-actual', heading: 'The quarterly review', sheet: 'Review', sheetTitle: 'Quarterly review: plan against reality',
    colWidths: [20, 14, 14, 22],
    story: {
      from: 'Marcus, Finance manager',
      messages: ['We set a budget in January and then life happened.', 'The board wants to know which lines drifted, by how much, and whether it matters.', 'That gap has a name: variance. Let us calculate it for every line.'],
      button: 'Show me how to measure the gap.'
    },
    lesson: [
      { title: 'Variance', text: 'Variance is actual minus budget. Over budget is positive, under budget is negative. Everyone must agree on the sign, so say it in the heading.', formula: '=C6-B6' },
      { title: 'As a percent', text: 'A 500 gap is huge on a 1,000 line and tiny on a 100,000 line. Divide by the budget to compare lines fairly.', formula: '=(C6-B6)/B6' },
      { title: 'Flag the ones that matter', text: 'Keep the allowed limit in one cell and lock it with $. IF compares each gap with it.', example: '=IF((C6-B6)/B6>$B$4,"Review","OK")' },
      { title: 'Share of the total', text: 'Divide a line by the total to see how much of the spending it takes. Lock the total range.', formula: '=C6/SUM($C$6:$C$11)' }
    ],
    guided: [['How far off is each line?', variance(4)], ['As a percent of budget', percentOver(4)], ['Which lines need a review?', review(4)], ['Share of the spending', share(4)]],
    challenge: [['Variance for every line', variance(6)], ['Percent over budget', percentOver(6)], ['Flag the drifters', review(6)], ['Share of spending', share(6)], ['Total overspend', totalOver]],
    reactions: { win: 'Marcus: "The board gets it in one look. And I got my Friday afternoon back."', late: 'Marcus: "All correct. The board meeting was already over, but I will use it next quarter."', fail: 'Marcus: "A few lines would send the board the wrong message."' }
  });

  XQKit.tour('budget', {
    title: 'Plan against reality', cols: [['A', 110], ['B', 90], ['C', 90], ['D', 150]], rows: [1, 2, 3, 4],
    cells: { A1: 'Category', B1: 'Budget', C1: 'Actual', D1: 'Over (+) / under (-)', A2: 'Rent', B2: '$1,200', C2: '$1,260', D2: '=C2-B2', A3: 'Travel', B3: '$600', C3: '$540', D3: '=C3-B3' },
    say: [
      ['A budget is a plan. The actual numbers show what happened. The gap between them is the variance.', ['B2', 'C2']],
      ['Variance is actual minus budget. Rent is $60 over, so +60. Travel is $60 under, so -60.', ['D2', 'D3']],
      ['To compare lines fairly, divide the gap by the budget: a percent. $60 on rent is 5%.'],
      ['Then let IF flag the lines over an allowed limit, so the board only reads what matters.']
    ],
    tips: [
      ['Tip: always say which way the sign goes: over is positive.'],
      ['Tip: lock the allowed limit with $, so it stays put when you copy down.'],
      ['Tip: percent answers need the box formatted as a percent. Good luck!']
    ]
  });
})();
