/* MISSION CONTENT: Excel at work, Finance and FP&A. A toy maker reforecasts its year. */
(function () {
  'use strict';

  const L = XQKit.label, I = XQKit.input;
  const DEPTS = ['Design', 'Factory', 'Marketing', 'Sales', 'Shipping', 'Customer Care'];
  const ACCOUNTS = ['Travel', 'Materials', 'Ads', 'Software', 'Supplies', 'Freight', 'Training'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const money = (random, lo, hi) => random.int(lo, hi) * 100;

  // A name the way a rushed person types it: extra spaces and odd capitals.
  const messy = (random, name) => {
    const cased = random.pick([name.toUpperCase(), name.toLowerCase(), name, name.toLowerCase()]);
    const spaced = cased.replace(' ', ' '.repeat(random.int(1, 3)));
    return ' '.repeat(random.int(0, 2)) + spaced + ' '.repeat(random.int(0, 2));
  };

  /* ---------- 1. Clean the department names ---------- */
  const clean = XQKit.table({
    heads: ['Dept as typed', 'Account', 'Actual', 'Clean dept'], reads: ['A'], lockInputs: false,
    styles: ['input', 'input', 'inputMoney'],
    rows: random => Array.from({ length: 12 }, (_, i) => {
      const name = i < 6 ? DEPTS[i] : random.pick(DEPTS);
      return [messy(random, name), random.pick(ACCOUNTS), money(random, 5, 90)];
    }),
    formula: r => `PROPER(TRIM(A${r}))`,
    parts: r => [['PROPER', 'Capital first letter on each word, the rest small.'], ['TRIM', 'Cuts extra spaces.'], [`A${r}`, 'The name as typed.']],
    tries: r => [{ ['A' + r]: '  cUSTOMER    cARE ' }, { ['A' + r]: 'FACTORY  ' }],
    text: () => 'The department names were typed by hand, so reports split them apart. Show each name with no extra spaces and a capital at the start of each word only.',
    hints: c => ['Two jobs: remove the extra spaces, then fix the capitals.', 'One function can sit inside another. TRIM cuts spaces. PROPER fixes capitals.', `=PROPER(TRIM(A${c.first}))`]
  });

  /* ---------- 2. Actual spend by department ---------- */
  const byDept = ({ top, random }) => {
    const depts = random.shuffle(DEPTS).slice(0, 4);
    const rows = random.shuffle(Array.from({ length: 16 }, (_, i) => depts[i % 4]))
      .map(d => [d, random.pick(ACCOUNTS), random.pick(MONTHS.slice(0, 6)), money(random, 10, 90), money(random, 10, 90)]);
    const cells = {};
    ['Dept', 'Account', 'Month', 'Budget', 'Actual'].forEach((h, i) => { cells['ABCDE'[i] + (top + 1)] = L(h); });
    const first = top + 2, last = first + rows.length - 1;
    rows.forEach((r, n) => r.forEach((v, i) => { cells['ABCDE'[i] + (first + n)] = I(v, i > 2 ? 'inputMoney' : 'input'); }));
    const head = last + 2;
    cells['A' + head] = L('Dept'); cells['B' + head] = L('Total actual');
    const dept = `$A$${first}:$A$${last}`, actual = `$E$${first}:$E$${last}`;
    const order = random.shuffle(depts);
    const targets = order.map((d, i) => {
      const r = head + 1 + i;
      cells['A' + r] = I(d);
      return {
        cell: 'B' + r, kind: 'logic',
        formula: `SUMIFS(${actual},${dept},A${r})`,
        refs: ['A' + first, 'A' + last, 'E' + first, 'E' + last, 'A' + r], lock: [],
        parts: [[actual, 'The amounts to add. The $ signs keep the list still.'], [dept, 'The department column.'], [`A${r}`, 'Which department to add up.']],
        tries: [{ ['E' + first]: 99900 }, { ['E' + last]: 77700 }, { ['A' + r]: order[(i + 1) % 4] }, { ['A' + r]: 'Nobody' }]
      };
    });
    const f = head + 1, end = head + 4;
    return {
      cells, targets, place: `yellow cells B${f}:B${end}`,
      text: `Priya wants one total per department: how much was actually spent. Use the list above. Write one formula in B${f} and copy it down to B${end}.`,
      hints: ['Add up only the rows that belong to the department in column A.', 'SUMIFS(what to add, where to look, what to find). Pin both lists with F4.', `=SUMIFS(${actual},${dept},A${f})`]
    };
  };

  /* ---------- 3. Variance percent ---------- */
  const variance = XQKit.table({
    heads: ['Dept', 'Account', 'Budget', 'Actual', 'Variance %'], reads: ['C', 'D'], lockInputs: false, format: 'percent',
    styles: ['input', 'input', 'inputMoney', 'inputMoney'],
    rows: random => {
      const zero = random.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 2);
      return Array.from({ length: 12 }, (_, i) => {
        const budget = zero.includes(i) ? 0 : money(random, 20, 90);
        return [random.pick(DEPTS), random.pick(ACCOUNTS), budget, budget ? Math.max(100, budget + money(random, -15, 15)) : money(random, 3, 20)];
      });
    },
    formula: r => `IF(C${r}=0,"No budget",(D${r}-C${r})/C${r})`,
    parts: r => [[`C${r}=0`, 'Is there no budget? Dividing by zero breaks.'], ['"No budget"', 'Then say so in words.'], [`(D${r}-C${r})`, 'Otherwise: how far actual is from budget.'], [`/C${r}`, 'Divided by the budget.']],
    tries: r => [{ ['C' + r]: 0 }, { ['C' + r]: 2000, ['D' + r]: 3000 }, { ['C' + r]: 4000, ['D' + r]: 3000 }],
    text: () => 'Show how far each line is from its budget, as a percent of the budget. Over budget is positive, under is negative. Some lines have no budget at all: show No budget for those.',
    hints: c => ['(Actual minus budget), divided by budget.', 'Check for a zero budget first, so Excel never divides by zero.', `=IF(C${c.first}=0,"No budget",(D${c.first}-C${c.first})/C${c.first})`]
  });

  /* ---------- 4. Flag the big overspends ---------- */
  const flag = XQKit.table({
    inputs: [['Percent limit', () => 0.1, 'inputPct'], ['Dollar limit', () => 1000, 'inputMoney']],
    heads: ['Dept', 'Account', 'Budget', 'Actual', 'Flag'], reads: ['C', 'D'],
    styles: ['input', 'input', 'inputMoney', 'inputMoney'],
    rows: random => {
      // Each kind of line: both limits broken, only one, neither, and well under budget.
      const kinds = random.shuffle(['both', 'both', 'both', 'percent', 'percent', 'dollar', 'dollar', 'small', 'small', 'under', 'under', random.pick(['both', 'small'])]);
      return kinds.map(k => {
        const budget = k === 'percent' ? money(random, 20, 60) : k === 'dollar' ? money(random, 200, 400) : money(random, 50, 150);
        const over = k === 'both' ? Math.max(1100, budget * 0.2) + money(random, 0, 9)
          : k === 'percent' ? money(random, 8, 9) : k === 'dollar' ? money(random, 11, 18)
          : k === 'small' ? money(random, 1, 4) : -money(random, 12, 30);
        return [random.pick(DEPTS), random.pick(ACCOUNTS), budget, budget + Math.round(over)];
      });
    },
    formula: (r, c) => `IF(AND(D${r}-C${r}>C${r}*${c.inputs[0].fixed},D${r}-C${r}>${c.inputs[1].fixed}),"Review","OK")`,
    parts: (r, c) => [['AND', 'Both tests must be true.'], [`D${r}-C${r}>C${r}*${c.inputs[0].fixed}`, 'Over by more than the percent limit.'], [`D${r}-C${r}>${c.inputs[1].fixed}`, 'And over by more than the dollar limit.'], ['"Review","OK"', 'What to show for yes and for no.']],
    tries: r => [{ ['C' + r]: 30000, ['D' + r]: 32000 }, { ['C' + r]: 2000, ['D' + r]: 2600 }, { ['C' + r]: 5000, ['D' + r]: 7000 }, { ['C' + r]: 20000, ['D' + r]: 10000 }],
    text: c => `Priya only wants to chase real problems. Show Review when a line spent over its budget by more than the percent in ${c.inputs[0].ref} AND by more than the dollars in ${c.inputs[1].ref}. Everything else shows OK.`,
    hints: c => ['Two tests, and both must pass.', 'IF with AND inside. The overspend is actual minus budget. Pin the two limit cells with F4.', `=IF(AND(D${c.first}-C${c.first}>C${c.first}*${c.inputs[0].fixed},D${c.first}-C${c.first}>${c.inputs[1].fixed}),"Review","OK")`]
  });

  /* ---------- 5. Full-year forecast ---------- */
  const forecast = ({ top, random }) => {
    const closed = random.int(5, 9);
    const cells = { ['A' + (top + 1)]: L('Month'), ['B' + (top + 1)]: L('Budget'), ['C' + (top + 1)]: L('Actual') };
    const first = top + 2, last = first + 11, done = first + closed - 1, open = done + 1;
    MONTHS.forEach((m, i) => {
      const budget = money(random, 200, 500);
      cells['A' + (first + i)] = I(m);
      cells['B' + (first + i)] = I(budget, 'inputMoney');
      cells['C' + (first + i)] = I(i < closed ? budget + money(random, -40, 60) : '', 'inputMoney');
    });
    cells['A' + (last + 1)] = L('Full-year forecast');
    const cell = 'B' + (last + 1);
    const actual = `C${first}:C${done}`, left = `B${open}:B${last}`;
    return {
      cells, place: 'yellow cell ' + cell,
      targets: [{
        cell, kind: 'logic',
        formula: `SUM(${actual})+SUM(${left})`,
        refs: ['C' + first, 'C' + done, 'B' + open, 'B' + last], lock: [],
        parts: [[`SUM(${actual})`, 'What has really been spent so far.'], [`SUM(${left})`, 'Plus the budget for the months still to come.']],
        tries: [{ ['C' + first]: 99900 }, { ['C' + done]: 88800 }, { ['B' + open]: 77700 }, { ['B' + last]: 66600 }, { ['B' + first]: 55500 }]
      }],
      text: `Where will the year end up? Months with an actual are finished. For the months still empty, trust the budget. Put one full-year number in ${cell}.`,
      hints: ['Real numbers for finished months, plus budget for the rest. Never both for the same month.', `The last finished month is ${MONTHS[closed - 1]}. Add the actuals, then add the budgets after it.`, `=SUM(${actual})+SUM(${left})`]
    };
  };

  /* ---------- 6. Share of total spend ---------- */
  const share = XQKit.table({
    heads: ['Dept', 'Account', 'Actual', 'Share of total'], reads: ['C'], lockInputs: false, format: 'percent',
    styles: ['input', 'input', 'inputMoney'],
    rows: random => Array.from({ length: 12 }, () => [random.pick(DEPTS), random.pick(ACCOUNTS), money(random, 10, 120)]),
    need: (r, c) => ['C' + r, 'C' + c.first, 'C' + c.last],
    formula: (r, c) => `C${r}/SUM(${c.lock('C')})`,
    parts: (r, c) => [[`C${r}`, 'This line.'], [`SUM(${c.lock('C')})`, 'Divided by all the lines. The $ signs stop the list sliding.']],
    tries: r => [{ ['C' + r]: 90000 }],
    text: () => 'Which lines eat the most money? Show each line as a percent of all the actual spend in this list.',
    hints: c => ['This line divided by the total of all lines.', 'The total must not move when you copy down. Press F4 on its range.', `=C${c.first}/SUM(${c.lock('C')})`]
  });

  const list = [
    ['Tidy the department names', clean], ['Spend by department', byDept], ['How far off budget?', variance],
    ['What needs a review?', flag], ['Where the year will land', forecast], ['Share of the spend', share]
  ];

  XQKit.level({
    id: 'rolefinance', topic: 'Finance and FP&A', icon: 'forecast', title: 'Reforecast Friday',
    exams: [], objective: 'Excel at work · clean names, totals by department, variance, flags, forecast and share of total',
    fileName: 'Reforecast-Friday', heading: 'Reforecast the year', sheet: 'Reforecast', sheetTitle: 'Toy maker reforecast',
    colWidths: [24, 16, 16, 16, 16], timeLimit: 960,
    warmTitle: 'Warm-up: six finance jobs, no clock',
    story: {
      from: 'Priya, FP&A lead',
      messages: ['It is Reforecast Friday at the toy factory.', 'The department list is a mess, and leadership wants to know where the year will land.'],
      button: 'Open the numbers.'
    },
    lesson: [
      { title: 'Budget and actual', text: 'Budget is the plan. Actual is what really happened. The gap between them is the variance.', formula: '=(D2-C2)/C2' },
      { title: 'Only chase real gaps', text: 'A big percent of a tiny budget is small money. Good teams test both the percent and the dollars.', formula: '=IF(AND(B2>10%,C2>1000),"Review","OK")' },
      { title: 'The forecast', text: 'Keep the real numbers for finished months. Use the budget for the months still to come.', formula: '=SUM(C2:C7)+SUM(B8:B13)' }
    ],
    guided: list,
    challenge: list,
    reactions: {
      win: 'Priya: "Clean, clear and on time. Leadership gets this today."',
      late: 'Priya: "Good numbers. They just arrived after the meeting."',
      fail: 'Priya: "One number is off. Please check it before I send it."'
    }
  });

  XQKit.tour('rolefinance', {
    title: 'Budget against actual', cols: [['A', 110], ['B', 90], ['C', 90], ['D', 100]], rows: [1, 2, 3, 4],
    cells: { A1: 'Account', B1: 'Budget', C1: 'Actual', D1: 'Variance', A2: 'Ads', B2: 5000, C2: 6500, D2: '30%', A3: 'Travel', B3: 2000, C3: 1800, D3: '-10%', A4: 'Training', B4: 0, C4: 400, D4: 'No budget' },
    say: [
      ['Each line has a plan, the budget, and what really happened, the actual.', ['B2', 'C2']],
      ['Ads spent thirty percent more than planned.', ['D2']],
      ['Travel spent less, so its variance is negative.', ['D3']],
      ['Training had no budget. You cannot divide by zero, so we say it in words.', ['B4', 'D4']]
    ],
    practice: {
      cols: [['A', 110], ['B', 100], ['C', 90], ['D', 90]], rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
      cells: { A1: 'Dept typed', B1: 'Clean', A2: '  sALES  ', A4: 'Dept', B4: 'Actual', C4: 'Share', D4: 'Sales total', A5: 'Sales', B5: 300, A6: 'Design', B6: 200, A7: 'Sales', B7: 100,
        A9: 'Budget', B9: 'Actual', C9: 'Variance', D9: 'Flag', A10: 5000, B10: 6500, A12: 'Actual', B12: 'Budget left', C12: 'Forecast', A13: 400, B13: 600, A14: 500, B14: 700 }
    },
    build: [
      ['B2', '=PROPER(TRIM(A2))', 'Sales', 'This name has stray spaces and odd capitals. Trim it, then fix the capitals.'],
      ['D5', '=SUMIFS(B5:B7,A5:A7,"Sales")', 400, 'Add the actual column, but only for the Sales rows.'],
      ['C10', '=IF(A10=0,"No budget",(B10-A10)/A10)', '30%', 'Variance is the gap divided by the budget. Check for a zero budget first.'],
      ['D10', '=IF(AND(B10-A10>A10*0.1,B10-A10>1000),"Review","OK")', 'Review', 'Flag it only when it is over by both the percent and the dollars.'],
      ['C13', '=SUM(A13:A14)+SUM(B13:B14)', 2200, 'The forecast is what was really spent, plus the budget still to come.'],
      ['C5', '=B5/SUM($B$5:$B$7)', '50%', 'This line divided by all the lines. Dollar signs keep the list still.']
    ],
    tipsTitle: 'Tips for the challenge',
    tips: [
      ['Tip: when a list must stay still as you copy, press [[F4]] to add dollar signs.'],
      ['Tip: for the forecast, count each month once. Actual if it is done, budget if it is not. Good luck!']
    ]
  });
})();
