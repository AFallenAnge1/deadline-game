/* MISSION CONTENT: Data tools. Spot repeats, check entries, split names and add up by group, all with formulas. */
(function () {
  'use strict';

  const FIRST = ['Ava', 'Ben', 'Carla', 'Diego', 'Elena', 'Farid', 'Grace', 'Hugo', 'Iris', 'Jon'];
  const LAST = ['Stone', 'Lopez', 'Khan', 'Moreau', 'Park', 'Reyes', 'Novak', 'Ito'];
  const REGIONS = ['North', 'South', 'East', 'West'];
  const full = random => random.shuffle(FIRST).map((f, i) => f + ' ' + LAST[i % LAST.length]);

  // Order numbers where a few appear twice.
  const table = count => XQKit.table({
    heads: ['Order', 'Repeat?'], reads: ['A'], lockInputs: false,
    rows: random => {
      const ids = random.shuffle([101, 102, 103, 104, 105, 106, 107]).slice(0, count - 2).map(n => 'A-' + n);
      return random.shuffle([...ids, ids[0], ids[1]]).map(id => [id]);
    },
    formula: (r, c) => `IF(COUNTIF(${c.lock('A')},A${r})>1,"Repeat","Once")`,
    parts: (r, c) => [[`COUNTIF(${c.lock('A')},A${r})`, 'Counts how many times this order number shows up in the whole list. The list is locked with $ so it stays put when copied.'], ['>1', 'More than once means a repeat.'], ['"Repeat","Once"', 'The two answers.']],
    tries: r => [{ ['A' + r]: 'Z-999' }],
    text: c => `Some orders were typed in twice. Show "Repeat" next to any order number that appears more than once in A${c.first}:A${c.last}, and "Once" for the rest.`,
    hints: c => ['COUNTIF counts how many times something appears.', `Count A${c.first} inside $A$${c.first}:$A$${c.last}. If it is more than 1, it is a repeat.`, `=IF(COUNTIF($A$${c.first}:$A$${c.last},A${c.first})>1,"Repeat","Once")`]
  });

  // Entries that must sit between two limits: data validation, done as a check.
  const between = (what, lo, hi, values) => XQKit.table({
    inputs: [['Lowest allowed', () => lo], ['Highest allowed', () => hi]],
    heads: ['Entry', what, 'Check'], reads: ['B'],
    rows: random => random.shuffle(values.map((v, i) => ['Entry ' + (i + 1), v])),
    formula: (r, c) => `IF(AND(B${r}>=${c.inputs[0].fixed},B${r}<=${c.inputs[1].fixed}),"OK","Check")`,
    parts: (r, c) => [[`B${r}>=${c.inputs[0].fixed}`, 'Is it at least the lowest allowed?'], [`B${r}<=${c.inputs[1].fixed}`, 'Is it at most the highest allowed?'], ['AND', 'Both have to be true.']],
    tries: (r, c) => [{ ['B' + r]: c.inputs[0].v }, { ['B' + r]: c.inputs[0].v - 1 }, { ['B' + r]: c.inputs[1].v }, { ['B' + r]: c.inputs[1].v + 1 }],
    text: c => `${what} must be from ${c.inputs[0].ref} to ${c.inputs[1].ref}. Show "OK" when it is, and "Check" when it is outside.`,
    hints: c => ['Two tests that must both be true: AND.', `Compare B${c.first} with both limits, and lock them with $.`, `=IF(AND(B${c.first}>=${c.inputs[0].fixed},B${c.first}<=${c.inputs[1].fixed}),"OK","Check")`]
  });

  // Flash Fill by formula: pull one part out of a text.
  const split = (heads, formula, say, note, how = 'LEFT takes letters from the start.') => XQKit.table({
    heads, reads: ['A'], lockInputs: false,
    rows: random => full(random).slice(0, 5).map(n => [n]),
    formula: (r, c) => formula(r),
    parts: (r, c) => say(r),
    tries: r => [{ ['A' + r]: 'Mia Long' }],
    text: c => note(c),
    hints: c => [`Find the space with FIND(" ", A${c.first}).`, how, '=' + formula(c.first)]
  });
  const firstNames = split(['Full name', 'First name'], r => `LEFT(A${r},FIND(" ",A${r})-1)`, r => [[`FIND(" ",A${r})`, 'Where is the space? FIND says which letter it is.'], ['-1', 'The name ends one letter before the space.'], [`LEFT(A${r},...)`, 'LEFT keeps that many letters from the start.']], c => `Each full name has a first name before the space. Pull the first name out into column B. It must still work if you type a different name.`);
  const lastNames = split(['Full name', 'Last name'], r => `RIGHT(A${r},LEN(A${r})-FIND(" ",A${r}))`, r => [[`LEN(A${r})`, 'How many letters in all.'], [`FIND(" ",A${r})`, 'Where the space is.'], [`RIGHT(A${r},...)`, 'Keep the letters after the space: the total minus the position of the space.']], c => `Pull the LAST name out of each full name into column B.`, 'RIGHT takes letters from the end. How many? All of them (LEN) minus the position of the space.');
  const domains = XQKit.table({
    heads: ['Email', 'Domain'], reads: ['A'], lockInputs: false,
    rows: random => random.shuffle(['ava@mail.com', 'ben@school.org', 'carla@shop.net', 'diego@mail.com', 'elena@club.org']).map(e => [e]),
    formula: r => `MID(A${r},FIND("@",A${r})+1,50)`,
    parts: r => [[`FIND("@",A${r})`, 'Where the @ sign is.'], ['+1', 'Start one letter after it.'], [`MID(A${r},...,50)`, 'MID takes letters from the middle, starting at that spot.']],
    tries: r => [{ ['A' + r]: 'zed@web.io' }],
    text: c => 'Pull the part of each email after the @ sign into column B.',
    hints: c => ['MID(text, where to start, how many letters).', `Start one letter after the @ sign.`, `=MID(A${c.first},FIND("@",A${c.first})+1,50)`]
  });

  // Subtotals: each row shows the total of its own group.
  const subtotals = count => XQKit.table({
    heads: ['Region', 'Sales', 'Region total'], reads: ['A', 'B'], styles: ['input', 'inputMoney'], lockInputs: false,
    rows: random => Array.from({ length: count }, (_, i) => [random.pick(REGIONS.slice(0, 3)), random.int(2, 20) * 10]),
    formula: (r, c) => `SUMIF(${c.lock('A')},A${r},${c.lock('B')})`,
    parts: (r, c) => [[c.lock('A'), 'The whole Region column, locked with $ so it stays put.'], [`A${r}`, 'This row\'s region: the thing to match.'], [c.lock('B'), 'The whole Sales column: what to add up.']],
    tries: r => [{ ['B' + r]: 5 }],
    text: c => `Next to each sale, show the TOTAL sales of that sale's region (a subtotal for its group). Use the Region and Sales columns.`,
    hints: c => ['SUMIF(where to look, what to match, what to add).', 'Match this row\'s region against the whole Region column. Lock both ranges with $.', `=SUMIF($A$${c.first}:$A$${c.last},A${c.first},$B$${c.first}:$B$${c.last})`]
  });

  XQKit.level({
    id: 'datatools', topic: 'Data tools', icon: 'table', title: 'The sign-up sheet is a mess',
    exams: ['MO-211'], objective: 'MO-211 · Clean and check data: find repeats, validate entries, split text and subtotal groups',
    fileName: 'Data-tools-Signups', heading: 'Clean up the sign-ups', sheet: 'Signups', sheetTitle: 'Sign-ups: find the problems',
    colWidths: [24, 14, 14, 16],
    story: {
      from: 'Mira, Event planner',
      messages: ['People signed up in three different places and typed it all differently.', 'Some orders are in twice, some numbers make no sense, and names come as one long box.', 'I need to see the problems and fix the shape of the data.'],
      button: 'Show me how to inspect data.'
    },
    lesson: [
      { title: 'Spot the repeats', text: 'COUNTIF counts how often a value shows up. More than 1 means a repeat.', formula: '=IF(COUNTIF($A$6:$A$12,A6)>1,"Repeat","Once")' },
      { title: 'Check what was typed', text: 'Data validation stops bad entries. A formula can check them too: AND tests that both limits are respected.', example: '=IF(AND(B6>=1,B6<=10),"OK","Check")' },
      { title: 'Split text apart', text: 'FIND says where a character is. LEFT, RIGHT and MID cut text around it. This is what Flash Fill does for you, as a formula that keeps working.', example: '=LEFT(A6,FIND(" ",A6)-1)' },
      { title: 'Subtotals', text: 'SUMIF adds only the rows of one group. Lock the ranges with $ so they stay put when copied.', formula: '=SUMIF($A$6:$A$11,A6,$B$6:$B$11)' },
      { title: 'Flash Fill', text: 'Try it in real Excel: next to a list of full names, type the first name by hand, click the cell below, and press Ctrl+E. Excel copies the pattern down. It gives plain values, so it does not update if the names change.' }
    ],
    guided: [['Find the repeats', table(6)], ['Check the entries', between('Guests', 1, 10, [3, 11, 0, 10, 7])], ['First names', firstNames], ['Total for each region', subtotals(6)]],
    challenge: [['Repeated orders', table(8)], ['Ages that make sense', between('Age', 18, 65, [17, 18, 40, 65, 66, 29])], ['Last names', lastNames], ['Email domains', domains], ['Sales by region', subtotals(8)]],
    reactions: { win: 'Mira: "Every problem is flagged. Messy data never stood a chance."', late: 'Mira: "All correct, but sign-ups closed an hour ago. Next time!"', fail: 'Mira: "Some problems slipped through. Check the formulas again."' }
  });

  XQKit.tour('datatools', {
    title: 'Inspecting messy data', cols: [['A', 150], ['B', 110], ['C', 130]], rows: [1, 2, 3, 4, 5, 6],
    cells: { A1: 'Order', B1: 'Repeat?', A2: 'A-101', B2: 'Repeat', A3: 'A-102', B3: 'Once', A4: 'A-101', B4: 'Repeat', A6: '=COUNTIF($A$2:$A$4,A2)' },
    say: [
      ['Messy data hides problems. Before you trust a list, ask Excel to inspect it with a formula in a new column.'],
      ['COUNTIF counts how many times a value shows up in a list. A-101 appears twice, so it is a repeat.', ['A2', 'A4']],
      ['Lock the list with $ so it does not slide when you copy the formula down: $A$2:$A$4.', ['A6']],
      ['The same idea checks numbers (are they between two limits?), splits text apart (LEFT, RIGHT, MID with FIND) and adds up groups (SUMIF).']
    ],
    practice: {
      cols: [['A', 60], ['B', 90], ['C', 60], ['D', 110], ['E', 30], ['F', 60], ['G', 60], ['H', 210]], rows: [1, 2, 3, 4, 5, 6, 7],
      cells: { A1: 'Order', B1: 'Name', C1: 'Guests', D1: 'Email', F1: 'Region', G1: 'Sales', H1: 'Answer', A2: 'A-101', B2: 'Mia Long', C2: 4, D2: 'mia@mail.com', F2: 'North', G2: 100, A3: 'A-102', B3: 'Sam Ortiz', C3: 12, F3: 'South', G3: 80, A4: 'A-101', F4: 'North', G4: 50, A6: 'Min', B6: 1, A7: 'Max', B7: 10 }
    },
    build: [
      ['H2', '=IF(COUNTIF($A$2:$A$4,A2)>1,"Repeat","Once")', 'Repeat', 'Is this order number in the list more than once? Lock the list so you can copy the formula down. Type:'],
      ['H3', '=IF(AND(C2>=$B$6,C2<=$B$7),"OK","Check")', 'OK', 'AND needs both limits to be respected. Type:'],
      ['H4', '=LEFT(B2,FIND(" ",B2)-1)', 'Mia', 'FIND says where the space is. LEFT keeps everything before it. Type:'],
      ['H5', '=RIGHT(B2,LEN(B2)-FIND(" ",B2))', 'Long', 'For the last name, take the whole length minus the position of the space. Type:'],
      ['H6', '=MID(D2,FIND("@",D2)+1,50)', 'mail.com', 'MID starts just after the @. 50 simply means "all the rest". Type:'],
      ['H7', '=SUMIF($F$2:$F$4,F2,$G$2:$G$4)', 150, 'SUMIF gives the total for this row\'s region. Type:']
    ],
    tips: [
      ['Tip: for names, FIND(" ", A2) tells you where the space is. LEFT takes everything before it.'],
      ['Tip: check the first row, then copy the formula down and look at the last row too. A wrong $ shows up there.'],
      ['Tip: if a formula must still work when the data changes, point at the cells. Never type what is in them. Good luck!']
    ]
  });
})();
