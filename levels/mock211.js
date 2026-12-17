/* MISSION CONTENT: Expert mock round (MO-211). Timed, original tasks that mix the Expert topics. */
(function () {
  'use strict';

  const REGIONS = ['North', 'South', 'East'];
  const PRODUCTS = ['Tea', 'Coffee'];
  const label = XQKit.label, input = XQKit.input;

  // Find a code in a short list and bring back its price.
  const lookup = ({ top, random }) => {
    const codes = random.shuffle(['K10', 'K20', 'K30', 'K40', 'K50']).slice(0, 4);
    const cells = { ['A' + (top + 1)]: label('Code to find'), ['A' + (top + 2)]: label('Price'), ['A' + (top + 4)]: label('Code'), ['B' + (top + 4)]: label('Price') };
    const find = random.pick(codes), first = top + 5, last = top + 4 + codes.length;
    cells['B' + (top + 1)] = input(find);
    codes.forEach((c, i) => { cells['A' + (first + i)] = input(c); cells['B' + (first + i)] = input(random.int(3, 30) * 5, 'inputMoney'); });
    const code = 'B' + (top + 1), cell = 'B' + (top + 2);
    const other = codes.find(c => c !== find);
    return {
      cells, place: 'yellow cell ' + cell,
      targets: [{
        cell, kind: 'logic', formula: `XLOOKUP(${code},A${first}:A${last},B${first}:B${last},"Not found")`,
        refs: [code], lock: [],
        parts: [[code, 'What to find.'], [`A${first}:A${last}`, 'Where to look for it.'], [`B${first}:B${last}`, 'What to bring back from the same row.'], ['"Not found"', 'What to show if there is no match.']],
        tries: [{ [code]: other }, { [code]: 'ZZ9' }]
      }],
      text: `Show the price of the code in ${code}, from the list below. If the code is not in the list, show "Not found".`,
      hints: ['XLOOKUP(what to find, where to look, what to bring back, what if missing).', `Look in A${first}:A${last}, bring back B${first}:B${last}.`, `=XLOOKUP(${code},A${first}:A${last},B${first}:B${last},"Not found")`]
    };
  };

  const grade = XQKit.table({
    inputs: [['A from', () => 90], ['B from', () => 75]],
    heads: ['Student', 'Score', 'Grade'], reads: ['B'],
    rows: random => ['Ava', 'Ben', 'Carla', 'Diego', 'Elena'].map((n, i) => [n, [95, 90, 80, 75, random.int(40, 74)][i]]),
    formula: (r, c) => `IF(B${r}>=${c.inputs[0].fixed},"A",IF(B${r}>=${c.inputs[1].fixed},"B","C"))`,
    parts: (r, c) => [[`B${r}>=${c.inputs[0].fixed}`, 'Ask the hardest question first.'], ['"A"', 'Yes: an A.'], [`IF(B${r}>=${c.inputs[1].fixed},"B","C")`, 'No: a second IF decides between B and C.']],
    tries: (r, c) => [{ ['B' + r]: 90 }, { ['B' + r]: 89 }, { ['B' + r]: 75 }, { ['B' + r]: 74 }],
    text: c => 'Give each score a grade: A from the A line, B from the B line, otherwise C. Use a nested IF.',
    hints: c => ['An IF inside an IF.', 'Lock both limits with $.', `=IF(B${c.first}>=${c.inputs[0].fixed},"A",IF(B${c.first}>=${c.inputs[1].fixed},"B","C"))`]
  });

  const sumifs = XQKit.table({
    heads: ['Region', 'Product', 'Sales', 'Total for this region and product'], reads: ['A', 'B', 'C'], styles: ['input', 'input', 'inputMoney'], lockInputs: false,
    rows: random => Array.from({ length: 6 }, (_, i) => [REGIONS[i % 3], PRODUCTS[random.int(0, 1)], random.int(2, 20) * 10]),
    formula: (r, c) => `SUMIFS(${c.lock('C')},${c.lock('A')},A${r},${c.lock('B')},B${r})`,
    parts: (r, c) => [[c.lock('C'), 'The sales to add up.'], [`${c.lock('A')},A${r}`, 'Only where the region matches this row.'], [`${c.lock('B')},B${r}`, 'AND the product matches this row.']],
    tries: r => [{ ['C' + r]: 5 }],
    text: c => 'For each row, add up the sales of ALL rows with the same region AND the same product. Use SUMIFS.',
    hints: c => ['SUMIFS(what to add, where to look, what to match, where to look, what to match).', 'Lock the three columns with $.', `=SUMIFS($C$${c.first}:$C$${c.last},$A$${c.first}:$A$${c.last},A${c.first},$B$${c.first}:$B$${c.last},B${c.first})`]
  });

  const perUnit = XQKit.table({
    heads: ['Units', 'Cost', 'Cost per unit'], reads: ['A', 'B'], styles: ['input', 'inputMoney'], lockInputs: false,
    rows: random => random.shuffle([[10, 200], [0, 50], [8, 120], [5, 40], [0, 90]]),
    formula: r => `IFERROR(B${r}/A${r},0)`,
    parts: r => [[`B${r}/A${r}`, 'Cost divided by units. With 0 units, Excel shows #DIV/0!.'], ['IFERROR(..., 0)', 'If the division fails, show 0 instead of an error.']],
    tries: r => [{ ['A' + r]: 0 }, { ['A' + r]: 4 }],
    text: c => 'Work out the cost per unit. Some rows have 0 units, so show 0 instead of an error there.',
    hints: c => ['IFERROR(the formula, what to show if it fails).', 'The formula is cost divided by units.', `=IFERROR(B${c.first}/A${c.first},0)`]
  });

  const user = XQKit.table({
    heads: ['Email', 'Username'], reads: ['A'], lockInputs: false,
    rows: random => random.shuffle(['ava@mail.com', 'ben.lopez@school.org', 'carla@shop.net', 'diego@mail.com', 'elena@club.org']).map(e => [e]),
    formula: r => `LEFT(A${r},FIND("@",A${r})-1)`,
    parts: r => [[`FIND("@",A${r})`, 'Where the @ is.'], ['-1', 'The username ends one letter before it.'], [`LEFT(A${r},...)`, 'Keep that many letters from the start.']],
    tries: r => [{ ['A' + r]: 'zed@web.io' }],
    text: c => 'Pull the username (everything before the @ sign) out of each email.',
    hints: c => ['FIND tells you where the @ is.', 'LEFT keeps letters from the start.', `=LEFT(A${c.first},FIND("@",A${c.first})-1)`]
  });

  const withTax = XQKit.table({
    inputs: [['Tax rate', r => r.pick([0.07, 0.08, 0.09]), 'inputPct']],
    heads: ['Price', 'With tax'], reads: ['A'], styles: ['inputMoney'],
    rows: random => Array.from({ length: 4 }, () => [random.int(5, 90) + random.pick([0.19, 0.49, 0.99])]),
    formula: (r, c) => `ROUND(A${r}*(1+${c.inputs[0].fixed}),2)`,
    parts: (r, c) => [[`A${r}*(1+${c.inputs[0].fixed})`, 'The price plus the tax.'], ['ROUND(..., 2)', 'Round to cents.']],
    tries: r => [{ ['A' + r]: 10 }, { ['A' + r]: 19.99 }],
    text: c => 'Add the tax to each price and round to cents. Keep the tax rate in its own cell.',
    hints: c => ['Price times (1 + the rate).', 'Round to 2 places and lock the rate with $.', `=ROUND(A${c.first}*(1+${c.inputs[0].fixed}),2)`]
  });

  const groupAvg = XQKit.table({
    heads: ['Team', 'Score', 'Team average'], reads: ['A', 'B'], lockInputs: false,
    rows: random => Array.from({ length: 6 }, (_, i) => [['Red', 'Blue', 'Green'][i % 3], random.int(50, 100)]),
    formula: (r, c) => `AVERAGEIF(${c.lock('A')},A${r},${c.lock('B')})`,
    parts: (r, c) => [[c.lock('A'), 'The Team column, locked.'], [`A${r}`, 'Match this row\'s team.'], [c.lock('B'), 'The scores to average.']],
    tries: r => [{ ['B' + r]: 30 }],
    text: c => 'Next to each score, show the average score of that row\'s team. Use AVERAGEIF.',
    hints: c => ['AVERAGEIF(where to look, what to match, what to average).', 'Lock both ranges with $.', `=AVERAGEIF($A$${c.first}:$A$${c.last},A${c.first},$B$${c.first}:$B$${c.last})`]
  });

  XQKit.level({
    id: 'mock211', topic: 'Expert mock round', icon: 'exam', title: 'Practice exam: Expert',
    exams: ['MO-211'], objective: 'MO-211 · Mixed practice across the Expert topics, against the clock',
    fileName: 'Mock-211', heading: 'The expert practice exam', sheet: 'Exam', sheetTitle: 'MO-211 practice: original tasks, no help', timeLimit: 1500,
    colWidths: [24, 16, 16, 30],
    story: {
      from: 'Dana, Exam coach',
      messages: ['Now the harder one. Lookups, nested decisions, conditional totals, error handling, text surgery.', 'Same rules as the Associate round: original tasks, formulas that point, nothing typed in.', 'This round is formulas only. The practice exam under the map covers the rest of the exam.'],
      button: 'Show me how to sit it.'
    },
    lesson: [
      { title: 'Match the tool to the job', text: 'Find one thing: XLOOKUP (Excel 2021 or Microsoft 365). Add by conditions: SUMIFS. Average by group: AVERAGEIF. Decide in steps: nested IF. Tame errors: IFERROR.' },
      { title: 'Test the edges', text: 'The checker tries the edge values: exactly on the limit, one under, one over, a zero. Think about them yourself before you submit.' },
      { title: 'Lock the lists', text: 'Ranges that every row uses need $ so they do not slide when you copy. Check the last row.', formula: '=SUMIFS($C$6:$C$11,$A$6:$A$11,A6)' },
      { title: 'One step at a time', text: 'Build the inner part first (the division, the FIND), check it, then wrap it in the outer function.' }
    ],
    guided: [['Find the price', lookup], ['Grade the scores', grade], ['Tame the errors', perUnit]],
    challenge: [['Find the price', lookup], ['Grade the scores', grade], ['Sales by region and product', sumifs], ['Cost per unit', perUnit], ['Usernames', user], ['Price with tax', withTax], ['Team averages', groupAvg]],
    reactions: { win: 'Dana: "Strong formulas. Now sit the full practice exam."', late: 'Dana: "All correct, but too slow. Do the quick ones first."', fail: 'Dana: "Not yet. The edge cases are where the marks hide."' }
  });

  XQKit.tour('mock211', {
    title: 'How to sit the round', cols: [['A', 150], ['B', 110]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Code', B1: 'Price', A2: 'K10', B2: '25', A3: 'K20', B3: '40' },
    say: [
      ['The Expert round mixes lookups, nested IFs, conditional totals, error handling and text functions.'],
      ['Read each task and match the tool: XLOOKUP to find, SUMIFS to add by conditions, IFERROR to tame errors.', ['A2', 'B2']],
      ['Test the edges before you submit: exactly on a limit, a zero, a missing code.']
    ],
    tips: [
      ['Tip: build the inner part first, check it, then wrap the outer function around it.'],
      ['Tip: lock ranges with $, then check the LAST row after you copy down.'],
      ['Tip: save with Ctrl+S before you upload. Good luck!']
    ]
  });
})();
