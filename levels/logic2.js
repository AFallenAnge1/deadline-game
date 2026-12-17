/* MISSION CONTENT: Logic and counting. NOT, SWITCH, and counting or averaging with several conditions. */
(function () {
  'use strict';

  const L = XQKit.label, I = XQKit.input;
  const REGIONS = ['North', 'South', 'East', 'West'];
  const MONTHS = ['Jan', 'Feb', 'Mar'];

  // Eight sales (region, amount, month), then a few inputs, then one answer.
  // o = { extra: [[name, make(random, rows), style]], answer, format, formula(c), need(c), tries(c), parts(c), text(c), hints(c) }
  // c = { reg, amt, mon, ex: [{ref, fixed, v}], rows, cell }
  const sales = o => ({ top, random }) => {
    const regs = random.shuffle(REGIONS).slice(0, 3);
    const rows = Array.from({ length: 8 }, (_, i) => [regs[i % 3], random.int(3, 30) * 10, MONTHS[random.int(0, 2)]]);
    const cells = { ['A' + (top + 1)]: L('Region'), ['B' + (top + 1)]: L('Sales'), ['C' + (top + 1)]: L('Month') };
    const first = top + 2, last = top + 1 + rows.length;
    rows.forEach((r, i) => { cells['A' + (first + i)] = I(r[0]); cells['B' + (first + i)] = I(r[1], 'inputMoney'); cells['C' + (first + i)] = I(r[2]); });
    let at = last + 1;
    const ex = (o.extra || []).map(([name, make, style]) => {
      const v = make(random, rows); cells['A' + at] = L(name); cells['B' + at] = I(v, style || 'input'); at++;
      return { ref: 'B' + (at - 1), fixed: `$B$${at - 1}`, v };
    });
    cells['A' + at] = L(o.answer);
    const cell = 'B' + at;
    const c = { reg: `A${first}:A${last}`, amt: `B${first}:B${last}`, mon: `C${first}:C${last}`, ex, rows, cell, first, last };
    return {
      cells, place: 'yellow cell ' + cell,
      targets: [{
        cell, kind: 'logic', format: o.format, formula: o.formula(c),
        refs: o.need ? o.need(c) : [`A${first}`, `B${first}`, `A${last}`, `B${last}`, ...ex.map(e => e.ref)],
        lock: [], parts: o.parts(c),
        tries: o.tries ? o.tries(c) : [{ [ex[0].ref]: rows.find(r => r[0] !== ex[0].v)[0] }, { ['B' + first]: rows[0][1] + 300 }]
      }],
      text: o.text(c), hints: o.hints(c)
    };
  };
  const region = ['Region', (r, rows) => rows[0][0]];

  const countBig = sales({
    extra: [region, ['At least', () => 100, 'inputMoney']], answer: 'Big sales in that region',
    formula: c => `COUNTIFS(${c.reg},${c.ex[0].ref},${c.amt},">="&${c.ex[1].ref})`, format: 'number',
    parts: c => [[`${c.reg},${c.ex[0].ref}`, 'First condition: the region is the one in the cell.'], [`${c.amt},">="&${c.ex[1].ref}`, 'Second condition: the sale is at least the amount in the cell. The & glues the ">=" sign to the number in the cell.']],
    tries: c => [{ [c.ex[1].ref]: 250 }, { [c.ex[0].ref]: c.rows.find(r => r[0] !== c.ex[0].v)[0] }],
    text: c => `How many sales in the region shown in ${c.ex[0].ref} were AT LEAST the amount in ${c.ex[1].ref}? COUNTIFS counts rows that pass every condition.`,
    hints: c => ['COUNTIFS(range, condition, range, condition).', `For "at least", glue the sign to the cell: ">="&${c.ex[1].ref}.`, `=COUNTIFS(${c.reg},${c.ex[0].ref},${c.amt},">="&${c.ex[1].ref})`]
  });
  const avg = sales({
    extra: [region], answer: 'Average sale in that region',
    formula: c => `AVERAGEIFS(${c.amt},${c.reg},${c.ex[0].ref})`,
    parts: c => [[c.amt, 'The sales to average.'], [`${c.reg},${c.ex[0].ref}`, 'Only the rows whose region is the one in the cell.']],
    text: c => `What is the average sale in the region shown in ${c.ex[0].ref}? AVERAGEIFS averages only the rows that pass the condition.`,
    hints: c => ['AVERAGEIFS(what to average, range, condition).', 'The thing to average comes first.', `=AVERAGEIFS(${c.amt},${c.reg},${c.ex[0].ref})`]
  });
  const biggest = sales({
    extra: [region], answer: 'Biggest sale in that region',
    formula: c => `MAXIFS(${c.amt},${c.reg},${c.ex[0].ref})`,
    parts: c => [[c.amt, 'The sales to look through.'], [`${c.reg},${c.ex[0].ref}`, 'Only the rows in the chosen region. MAXIFS gives the largest of those.']],
    text: c => `What is the BIGGEST sale in the region shown in ${c.ex[0].ref}? MAXIFS is MAX with a condition.`,
    hints: c => ['MAXIFS(values, range, condition).', 'The values come first.', `=MAXIFS(${c.amt},${c.reg},${c.ex[0].ref})`]
  });
  const smallest = sales({
    extra: [region], answer: 'Smallest sale in that region',
    formula: c => `MINIFS(${c.amt},${c.reg},${c.ex[0].ref})`,
    parts: c => [[c.amt, 'The sales to look through.'], [`${c.reg},${c.ex[0].ref}`, 'Only the rows in the chosen region. MINIFS gives the smallest of those.']],
    text: c => `What is the SMALLEST sale in the region shown in ${c.ex[0].ref}? MINIFS is MIN with a condition.`,
    hints: c => ['MINIFS(values, range, condition).', 'Same shape as MAXIFS.', `=MINIFS(${c.amt},${c.reg},${c.ex[0].ref})`]
  });
  const bothBig = sales({
    extra: [region, ['Month', () => 'Jan']], answer: 'Biggest sale, that region and month',
    formula: c => `MAXIFS(${c.amt},${c.reg},${c.ex[0].ref},${c.mon},${c.ex[1].ref})`,
    parts: c => [[c.amt, 'The sales to look through.'], [`${c.reg},${c.ex[0].ref}`, 'Condition one: the region.'], [`${c.mon},${c.ex[1].ref}`, 'Condition two: the month. A row must pass both.']],
    tries: c => [{ [c.ex[1].ref]: 'Feb' }, { [c.ex[0].ref]: c.rows.find(r => r[0] !== c.ex[0].v)[0] }],
    text: c => `What is the biggest sale in the region in ${c.ex[0].ref} AND the month in ${c.ex[1].ref}? Give MAXIFS two conditions. If nothing matches it answers 0.`,
    hints: c => ['Add a second range and condition.', 'Every condition is a pair: range, then what it must equal.', `=MAXIFS(${c.amt},${c.reg},${c.ex[0].ref},${c.mon},${c.ex[1].ref})`]
  });
  const avgSmall = sales({
    extra: [region, ['Below', (r, rows) => Math.min(...rows.filter(x => x[0] === rows[0][0]).map(x => x[1])) + 50, 'inputMoney']], answer: 'Average of the small sales there',
    formula: c => `AVERAGEIFS(${c.amt},${c.reg},${c.ex[0].ref},${c.amt},"<"&${c.ex[1].ref})`,
    need: c => [`A${c.first}`, `B${c.first}`, ...c.ex.map(e => e.ref)],
    parts: c => [[c.amt, 'The sales to average.'], [`${c.reg},${c.ex[0].ref}`, 'Condition one: the region.'], [`${c.amt},"<"&${c.ex[1].ref}`, 'Condition two: the sale is below the limit in the cell. The same column can be used as a condition.']],
    tries: c => [{ [c.ex[1].ref]: c.ex[1].v + 30 }, { [c.ex[1].ref]: c.ex[1].v + 200 }],
    text: c => `What is the average of the sales in the region in ${c.ex[0].ref} that are BELOW ${c.ex[1].ref}? If none qualify, Excel will show an error, but with the numbers you have there are some.`,
    hints: c => ['AVERAGEIFS with two conditions.', 'Glue the "<" sign to the limit cell with &.', `=AVERAGEIFS(${c.amt},${c.reg},${c.ex[0].ref},${c.amt},"<"&${c.ex[1].ref})`]
  });

  // NOT: flag everything that is not paid.
  const chase = XQKit.table({
    heads: ['Invoice', 'Status', 'Action'], reads: ['B'], lockInputs: false,
    rows: random => Array.from({ length: 6 }, (_, i) => ['INV-' + (100 + i), random.pick(['Paid', 'Overdue', 'Pending', 'Paid'])]),
    formula: r => `IF(NOT(B${r}="Paid"),"Chase","OK")`,
    parts: r => [[`B${r}="Paid"`, 'Is the status Paid?'], ['NOT(...)', 'NOT turns a yes into a no and the other way round. So this is true for anything that is NOT paid.'], ['"Chase","OK"', 'The two answers.']],
    tries: r => [{ ['B' + r]: 'Paid' }, { ['B' + r]: 'Overdue' }, { ['B' + r]: 'Pending' }],
    text: () => 'Show "Chase" next to every invoice that is NOT paid, and "OK" for the paid ones. Use NOT.',
    hints: c => ['NOT flips true and false.', `Test whether B${c.first} equals "Paid", then flip it.`, `=IF(NOT(B${c.first}="Paid"),"Chase","OK")`]
  });

  // SWITCH: turn a code into a word.
  const codes = XQKit.table({
    heads: ['Code', 'Region'], reads: ['A'], lockInputs: false,
    rows: random => Array.from({ length: 6 }, () => [random.pick(['N', 'S', 'E', 'W'])]),
    formula: r => `SWITCH(A${r},"N","North","S","South","E","East","W","West","Other")`,
    parts: r => [[`SWITCH(A${r}`, 'The value to check.'], ['"N","North","S","South","E","East","W","West"', 'Pairs: if it is N, answer North. If it is S, answer South, and so on.'], [',"Other")', 'The last answer is used when nothing matches.']],
    tries: r => [{ ['A' + r]: 'N' }, { ['A' + r]: 'W' }, { ['A' + r]: 'X' }],
    text: () => 'Turn each region code into its full name: N is North, S is South, E is East and W is West. Show "Other" for any other code. Use SWITCH.',
    hints: c => ['SWITCH(value, match1, result1, match2, result2, ..., otherwise).', 'Four pairs, then "Other" at the end.', `=SWITCH(A${c.first},"N","North","S","South","E","East","W","West","Other")`]
  });
  const grade = XQKit.table({
    heads: ['Level', 'Bonus'], reads: ['A'], lockInputs: false, format: 'number',
    rows: random => Array.from({ length: 5 }, () => [random.pick(['Gold', 'Silver', 'Bronze'])]),
    formula: r => `SWITCH(A${r},"Gold",300,"Silver",200,"Bronze",100,0)`,
    parts: r => [[`SWITCH(A${r}`, 'The value to check.'], ['"Gold",300,"Silver",200,"Bronze",100', 'A bonus for each level.'], [',0)', 'Anything else gets 0.']],
    tries: r => [{ ['A' + r]: 'Gold' }, { ['A' + r]: 'Silver' }, { ['A' + r]: 'Bronze' }, { ['A' + r]: 'None' }],
    text: () => 'Staff earn a bonus by level: Gold 300, Silver 200, Bronze 100, and 0 for anything else. Show each bonus with SWITCH.',
    hints: c => ['SWITCH works like a short list of IFs.', 'Pairs of level and bonus, then 0 at the end.', `=SWITCH(A${c.first},"Gold",300,"Silver",200,"Bronze",100,0)`]
  });

  XQKit.level({
    id: 'logic2', topic: 'Logic and counting', icon: 'table', title: 'Which sales count?',
    exams: ['MO-211'], objective: 'MO-211 · NOT, SWITCH, and counting, averaging, max and min with conditions',
    fileName: 'Logic-Counting', heading: 'Answer the sales questions', sheet: 'Counting', sheetTitle: 'Sales: which ones count?',
    colWidths: [34, 14, 12],
    story: {
      from: 'Cleo, Store analyst',
      messages: ['The boss asks questions like: how many big sales in the North, and what was the best one in March?', 'I do not want to filter by hand every time. I want the answer to update by itself.', 'Can you teach me the functions that count with conditions?'],
      button: 'Show me how to count with conditions.'
    },
    lesson: [
      { title: 'One condition, one answer', text: 'COUNTIF counts the rows that match. SUMIF adds them. AVERAGEIF averages them. Each takes a range and a condition.', example: '=COUNTIF(A6:A13,"North")' },
      { title: 'Many conditions', text: 'Add an S to the name and give it pairs of range and condition: COUNTIFS, SUMIFS, AVERAGEIFS. A row counts only if it passes every pair.', formula: '=COUNTIFS(A6:A13,B15,B6:B13,">="&B16)' },
      { title: 'Biggest and smallest of a group', text: 'MAXIFS and MINIFS give the largest or smallest value among the rows that pass the conditions. The values come first, then the pairs. MAXIFS, MINIFS and SWITCH need Excel 2019 or Microsoft 365.', example: '=MAXIFS(B6:B13,A6:A13,B15)' },
      { title: 'NOT and SWITCH', text: 'NOT flips true and false. SWITCH turns a value into another by a list of pairs, with a last answer for everything else. Amounts that may change, such as bonus rates, are better in a small table that you look up than typed into the formula.', example: '=SWITCH(A6,"N","North","S","South","Other")' }
    ],
    guided: [['How many big sales?', countBig], ['The average sale', avg], ['The biggest sale', biggest], ['Chase the unpaid', chase]],
    challenge: [['The smallest sale', smallest], ['Biggest, two conditions', bothBig], ['Average of the small sales', avgSmall], ['Full region names', codes], ['Bonus by level', grade]],
    reactions: { win: 'Cleo: "The boss asked five questions and I answered them before the coffee was cold."', late: 'Cleo: "All right, but the meeting was already over. Next time!"', fail: 'Cleo: "One of those numbers is off. Check the conditions."' }
  });

  XQKit.tour('logic2', {
    title: 'Counting with conditions', cols: [['A', 120], ['B', 100], ['C', 110]], rows: [1, 2, 3, 4, 5, 6],
    cells: { A1: 'Region', B1: 'Sales', A2: 'North', B2: '$120', A3: 'South', B3: '$80', A4: 'North', B4: '$200', A6: 'Biggest North', B6: '=MAXIFS(B2:B4,A2:A4,"North")' },
    say: [
      ['You already know COUNTIF and SUMIF: they work with ONE condition. Real questions often have two: the North region, and sales of at least $100.', ['A2', 'A4']],
      ['The "S" versions take several pairs of range and condition. COUNTIFS, SUMIFS and AVERAGEIFS. A row counts only if it passes every pair.'],
      ['MAXIFS and MINIFS give the biggest and smallest of the rows that pass. The values come first, then the pairs. MAXIFS, MINIFS and SWITCH need Excel 2019 or Microsoft 365.', ['B6']],
      ['To compare with a cell, glue the sign to it with &, like ">="&B16. NOT flips true and false, and SWITCH turns codes into words.']
    ],
    practice: {
      cols: [['A', 80], ['B', 60], ['C', 80], ['D', 50], ['E', 30], ['F', 240]], rows: [1, 2, 3, 4, 5, 6, 7, 8],
      cells: { A1: 'Region', B1: 'Sales', C1: 'Status', D1: 'Code', F1: 'Answer', A2: 'North', B2: 120, C2: 'Paid', D2: 'N', A3: 'South', B3: 80, C3: 'Overdue', D3: 'S', A4: 'North', B4: 200, C4: 'Paid', D4: 'W', A5: 'East', B5: 150, C5: 'Pending', D5: 'E', A7: 'Region', B7: 'North', A8: 'At least', B8: 100 }
    },
    build: [
      ['F2', '=COUNTIFS(A2:A5,B7,B2:B5,">="&B8)', 2, 'COUNTIFS counts rows that pass every test. Each test is a range, then what it must match. The & glues >= to the number in B8. Type:'],
      ['F3', '=AVERAGEIFS(B2:B5,A2:A5,B7)', 160, 'AVERAGEIFS: what to average comes first, then the tests. Type:'],
      ['F4', '=MAXIFS(B2:B5,A2:A5,B7)', 200, 'MAXIFS is the biggest among the rows that pass. Type:'],
      ['F5', '=MINIFS(B2:B5,A2:A5,B7)', 120, 'MINIFS is the smallest among them. Type:'],
      ['F6', '=IF(NOT(C2="Paid"),"Chase","OK")', 'OK', 'NOT flips true and false, so this chases anything that is not paid. Type:'],
      ['F7', '=SWITCH(D2,"N","North","S","South","Other")', 'North', 'SWITCH turns a code into a word: pairs of code and answer, then the answer for anything else. Type:']
    ],
    tips: [
      ['Tip: in a COUNTIFS the ranges must all be the same size. Mixed sizes give #VALUE!.'],
      ['Tip: in SUMIFS and AVERAGEIFS the range to add or average comes FIRST. In COUNTIFS there is nothing to add, so it starts with the first condition.'],
      ['Tip: put the conditions in their own cells and point at them, so the answer changes when you change the cell. Good luck!']
    ]
  });
})();
