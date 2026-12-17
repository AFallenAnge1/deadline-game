/* MISSION CONTENT: Excel at work, Accounting. Month end: match the bank, find duplicates, age the unpaid invoices. */
(function () {
  'use strict';

  const L = XQKit.label, I = XQKit.input;
  const CUSTOMERS = ['Acorn Toys', 'Bluebird Books', 'Cedar Market', 'Dune Outdoors', 'Elm Kids', 'Fox & Co', 'Gull Gifts', 'Harbor Play'];
  const BUCKETS = [[0, 'Current'], [1, '1 to 30'], [31, '31 to 60'], [61, '61 to 90'], [91, 'Over 90']];
  const bucketOf = days => BUCKETS.filter(b => days >= b[0]).pop()[1];
  const cents = (random, lo, hi) => random.int(lo * 100, hi * 100) / 100;
  const invoices = (random, n) => random.shuffle(Array.from({ length: 60 }, (_, i) => 'INV-' + (2001 + i))).slice(0, n);

  /* ---------- 1. Match invoices to the bank ---------- */
  const match = ({ top, random }) => {
    const ids = invoices(random, 14);
    const amounts = ids.map(() => cents(random, 100, 5000));
    const paid = random.shuffle(ids.map((_, i) => i)).slice(0, 11);
    const bank = paid.map(i => [ids[i], random() < 0.25 ? Math.round((amounts[i] - random.int(5, 90)) * 100) / 100 : amounts[i]]);
    const cells = {};
    const head = top + 1, first = top + 2, last = first + ids.length - 1, bankLast = first + bank.length - 1;
    Object.entries({ A: 'Invoice', B: 'Customer', C: 'Amount', D: 'Bank paid', F: 'Bank ref', G: 'Bank amount' }).forEach(([c, h]) => { cells[c + head] = L(h); });
    bank.forEach((b, i) => { cells['F' + (first + i)] = I(b[0]); cells['G' + (first + i)] = I(b[1], 'inputMoney'); });
    const ref = `$F$${first}:$F$${bankLast}`, got = `$G$${first}:$G$${bankLast}`;
    const targets = ids.map((id, i) => {
      const r = first + i;
      cells['A' + r] = I(id);
      cells['B' + r] = I(random.pick(CUSTOMERS));
      cells['C' + r] = I(amounts[i], 'inputMoney');
      return {
        cell: 'D' + r, kind: 'logic',
        formula: `XLOOKUP(A${r},${ref},${got},"Missing")`,
        refs: ['A' + r, 'F' + first, 'F' + bankLast, 'G' + first, 'G' + bankLast], lock: [],
        parts: [[`A${r}`, 'The invoice to find.'], [ref, 'Look for it in the bank refs.'], [got, 'Bring back the bank amount.'], ['"Missing"', 'Say Missing when the bank has no line.']],
        tries: [{ ['A' + r]: 'INV-9999' }, { ['A' + r]: bank[0][0] }, { ['A' + r]: bank[bank.length - 1][0] }, { ['F' + first]: id, ['G' + first]: 12.34 }]
      };
    });
    return {
      cells, targets, place: `yellow cells D${first}:D${last}`,
      text: `Ken needs to know what really arrived. For each invoice, show the amount on the bank statement with the same number. If the bank has no line for it, show Missing. Write one formula in D${first} and copy it down to D${last}.`,
      hints: ['Find the invoice number in the bank list and bring back its amount.', 'XLOOKUP has a spot for what to say when nothing is found. Pin the bank lists with F4.', `=XLOOKUP(A${first},${ref},${got},"Missing")`]
    };
  };

  /* ---------- 2. Difference, rounded ---------- */
  const difference = XQKit.table({
    heads: ['Invoice', 'Invoiced', 'Received', 'Difference'], reads: ['B', 'C'], lockInputs: false,
    styles: ['input', 'inputMoney', 'inputMoney'],
    rows: random => {
      const gaps = random.shuffle([0, 0, 0, 0, 0.2, -0.3, 0.4, 0.85, 25, -40.6, 110.75, 0]);
      return invoices(random, 12).map((id, i) => {
        const sent = cents(random, 100, 5000);
        return [id, sent, Math.round((sent - gaps[i]) * 100) / 100];
      });
    },
    formula: r => `ROUND(B${r}-C${r},0)`,
    parts: r => [['ROUND', 'Rounds the answer.'], [`B${r}-C${r}`, 'Invoiced minus received.'], ['0', 'Zero places: whole dollars.']],
    tries: r => [{ ['B' + r]: 500.75, ['C' + r]: 500 }, { ['B' + r]: 500.25, ['C' + r]: 500 }, { ['B' + r]: 500, ['C' + r]: 530.75 }],
    text: () => 'Show what is still owed on each invoice: invoiced minus received, rounded to the nearest whole dollar. Ken does not chase pennies.',
    hints: c => ['Subtract first, then round.', 'ROUND(number, places). Zero places gives whole dollars.', `=ROUND(B${c.first}-C${c.first},0)`]
  });

  /* ---------- 3. Duplicate invoice numbers ---------- */
  const duplicates = XQKit.table({
    heads: ['Invoice', 'Customer', 'Amount', 'Check'], lockInputs: false,
    styles: ['input', 'input', 'inputMoney'],
    rows: random => {
      const ids = invoices(random, 12);
      const bills = ids.map(id => [id, random.pick(CUSTOMERS), cents(random, 50, 3000)]);
      // A double bill repeats the number, the company and the amount.
      return random.shuffle([...bills, ...bills.slice(0, 3).map(b => [...b])]);
    },
    need: (r, c) => ['A' + r, 'A' + c.first, 'A' + c.last],
    formula: (r, c) => `IF(COUNTIFS(${c.lock('A')},A${r})>1,"Duplicate","OK")`,
    parts: (r, c) => [[`COUNTIFS(${c.lock('A')},A${r})`, 'How many times is this number in the list?'], ['>1', 'More than once?'], ['"Duplicate","OK"', 'What to show for yes and for no.']],
    tries: (r, c) => [{ ['A' + r]: 'INV-9999' }, { ['A' + (r === c.first ? c.last : c.first)]: 'INV-7777', ['A' + r]: 'INV-7777' }],
    text: () => 'Paying the same bill twice is a costly mistake. Show Duplicate on every line whose invoice number appears more than once, and OK on the rest.',
    hints: c => ['Count how often each number shows up.', 'COUNTIFS(list, this number). Pin the list with F4, then test if it is more than 1.', `=IF(COUNTIFS(${c.lock('A')},A${c.first})>1,"Duplicate","OK")`]
  });

  /* ---------- 4. Days overdue ---------- */
  const overdue = XQKit.table({
    inputs: [['Report date', random => XQMission.excelDate(2026, 11, 30) + random.int(0, 3), 'inputDate']],
    heads: ['Invoice', 'Customer', 'Due date', 'Days overdue'], reads: ['C'], format: 'number',
    styles: ['input', 'input', 'inputDate'],
    rows: (random, [asOf]) => {
      const gaps = random.shuffle([-25, -12, -3, 0, 4, 17, 29, 38, 55, 68, 84, 97, 120, -8]);
      return invoices(random, 14).map((id, i) => [id, random.pick(CUSTOMERS), asOf - gaps[i]]);
    },
    formula: (r, c) => `MAX(0,${c.inputs[0].fixed}-C${r})`,
    parts: (r, c) => [['MAX', 'Picks the bigger of the two.'], ['0', 'So a bill that is not late yet shows zero.'], [`${c.inputs[0].fixed}-C${r}`, 'Report date minus due date.']],
    tries: (r, c) => [{ ['C' + r]: c.inputs[0].v + 10 }, { ['C' + r]: c.inputs[0].v - 45 }, { [c.inputs[0].ref]: c.inputs[0].v + 200 }],
    text: c => `How late is each invoice on the report date in ${c.inputs[0].ref}? Count the days past the due date. A bill that is not late yet shows 0, never a minus number.`,
    hints: c => ['Dates are numbers, so you can subtract them.', 'Compare the result with 0 and keep the bigger one. Pin the report date with F4.', `=MAX(0,${c.inputs[0].fixed}-C${c.first})`]
  });

  /* ---------- 5. Aging bucket ---------- */
  const aging = ({ top, random }) => {
    const days = random.shuffle([0, 0, 1, 12, 30, 31, 47, 60, 61, 75, 90, 91, 130, 22]);
    const cells = {};
    const head = top + 1, first = top + 2, last = first + days.length - 1;
    Object.entries({ A: 'Invoice', B: 'Days overdue', C: 'Age group', E: 'From days', F: 'Group' }).forEach(([c, h]) => { cells[c + head] = L(h); });
    BUCKETS.forEach(([from, name], i) => { cells['E' + (first + i)] = I(from); cells['F' + (first + i)] = I(name); });
    const from = `$E$${first}:$E$${first + 4}`, names = `$F$${first}:$F$${first + 4}`;
    const ids = invoices(random, days.length);
    const targets = ids.map((id, i) => {
      const r = first + i;
      cells['A' + r] = I(id);
      cells['B' + r] = I(days[i]);
      return {
        cell: 'C' + r, kind: 'logic',
        formula: `XLOOKUP(B${r},${from},${names},,-1)`,
        refs: ['B' + r], lock: [],
        parts: [[`B${r}`, 'How many days late.'], [from, 'Where each group starts.'], [names, 'The group names.'], ['-1', 'No exact match? Take the next smaller start.']],
        tries: [0, 1, 30, 31, 60, 61, 90, 91, 400].map(v => ({ ['B' + r]: v }))
      };
    });
    return {
      cells, targets, place: `yellow cells C${first}:C${last}`,
      text: `Sort each invoice into an age group. The small table shows the day each group starts. Write one formula in C${first} and copy it down to C${last}.`,
      hints: ['Find the last group whose start is not above the days.', 'A lookup can take the next smaller value when there is no exact match. Pin the small table with F4.', `=XLOOKUP(B${first},${from},${names},,-1)`]
    };
  };

  /* ---------- 6. Open money by age group ---------- */
  const openTotals = ({ top, random }) => {
    const rows = random.shuffle(Array.from({ length: 18 }, (_, i) => [bucketOf(BUCKETS[i % 5][0]), i % 3 === 2 ? 'Paid' : 'Open']))
      .map(([group, status]) => [group, cents(random, 100, 4000), status]);
    const ids = invoices(random, rows.length);
    const cells = {};
    Object.entries({ A: 'Invoice', B: 'Age group', C: 'Amount', D: 'Status' }).forEach(([c, h]) => { cells[c + (top + 1)] = L(h); });
    const first = top + 2, last = first + rows.length - 1;
    rows.forEach(([group, amount, status], i) => {
      const r = first + i;
      cells['A' + r] = I(ids[i]); cells['B' + r] = I(group); cells['C' + r] = I(amount, 'inputMoney'); cells['D' + r] = I(status);
    });
    const head = last + 2;
    cells['A' + head] = L('Age group'); cells['B' + head] = L('Still open');
    const sum = `$C$${first}:$C$${last}`, group = `$B$${first}:$B$${last}`, state = `$D$${first}:$D$${last}`;
    const targets = BUCKETS.map(([, name], i) => {
      const r = head + 1 + i;
      cells['A' + r] = I(name);
      return {
        cell: 'B' + r, kind: 'logic',
        formula: `SUMIFS(${sum},${group},A${r},${state},"Open")`,
        refs: ['A' + r, 'B' + first, 'B' + last, 'C' + first, 'C' + last, 'D' + first, 'D' + last], lock: [],
        parts: [[sum, 'The money to add.'], [`${group},A${r}`, 'Only this age group.'], [`${state},"Open"`, 'And only invoices not yet paid.']],
        tries: [{ ['C' + first]: 99999 }, { ['D' + first]: rows[0][2] === 'Open' ? 'Paid' : 'Open' }, { ['C' + last]: 88888 }, { ['A' + r]: BUCKETS[(i + 1) % 5][1] }, { ['A' + r]: 'Nobody' }]
      };
    });
    const f = head + 1, end = head + 5;
    return {
      cells, targets, place: `yellow cells B${f}:B${end}`,
      text: `Ken's last number: how much money is still Open in each age group. Paid invoices do not count. Write one formula in B${f} and copy it down to B${end}.`,
      hints: ['Two rules: the right age group, and not yet paid.', 'SUMIFS can take two conditions. Pin the three lists with F4.', `=SUMIFS(${sum},${group},A${f},${state},"Open")`]
    };
  };

  const list = [
    ['Match the bank', match], ['What is still owed?', difference], ['Spot double bills', duplicates],
    ['How late is it?', overdue], ['Age groups', aging], ['Money still open', openTotals]
  ];

  XQKit.level({
    id: 'roleaccounting', topic: 'Accounting', icon: 'money', title: 'Close the books',
    exams: [], objective: 'Excel at work · match the bank, round differences, find duplicates, days overdue and aging totals',
    fileName: 'Close-the-books', heading: 'Month-end close', sheet: 'Close', sheetTitle: 'Month-end close',
    colWidths: [24, 18, 16, 16, 14, 14, 16], timeLimit: 960,
    warmTitle: 'Warm-up: six month-end jobs, no clock',
    story: {
      from: 'Ken, Controller',
      messages: ['It is month end. The books close tonight.', 'Match our invoices to the bank, catch any double bills and tell me how old the unpaid money is.'],
      button: 'Start the close.'
    },
    lesson: [
      { title: 'Matching', text: 'Matching means finding each invoice on the bank statement. A lookup does it, and can say Missing when there is no line. XLOOKUP needs Excel 2021 or Microsoft 365.', formula: '=XLOOKUP(A2,F:F,G:G,"Missing")' },
      { title: 'Double bills', text: 'If the same invoice number, company and amount show up twice, check it before anyone pays.', formula: '=COUNTIFS(A:A,A2)' },
      { title: 'Aging', text: 'Aging sorts unpaid money by how late it is. The older it gets, the harder it is to collect.', formula: '=MAX(0,B1-C2)' }
    ],
    guided: list,
    challenge: list,
    reactions: {
      win: 'Ken: "It all ties out. The books are closed."',
      late: 'Ken: "Correct, but we closed late."',
      fail: 'Ken: "Something does not tie out. Find it before we close."'
    }
  });

  XQKit.tour('roleaccounting', {
    title: 'Closing the month', cols: [['A', 90], ['B', 90], ['C', 90], ['D', 90], ['E', 90]], rows: [1, 2, 3, 4],
    cells: { A1: 'Invoice', B1: 'Amount', C1: 'Bank', D1: 'Days late', A2: 'INV-1', B2: 400, C2: 400, D2: 0, A3: 'INV-2', B3: 250, C3: 'Missing', D3: 45, A4: 'INV-2', B4: 250, C4: 'Missing', D4: 45 },
    say: [
      ['At month end, we check every invoice against the bank.', ['A2', 'C2']],
      ['No bank line means the money has not arrived. We mark it Missing.', ['C3']],
      ['The same number twice could be a double bill.', ['A3', 'A4']],
      ['Days late tells us how old the unpaid money is.', ['D3']]
    ],
    practice: {
      cols: [['A', 90], ['B', 90], ['C', 90], ['D', 90], ['E', 90], ['F', 90], ['G', 90]], rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
      cells: { A1: 'Invoice', B1: 'Amount', C1: 'Bank paid', D1: 'Owed', E1: 'Bank ref', F1: 'Bank amount', G1: 'Check', A2: 'INV-1', B2: 400, E2: 'INV-1', F2: 400, A3: 'INV-2', B3: 250, A4: 'INV-2', B4: 250,
        A6: 'Report day', B6: 100, C6: 'Days late', A7: 'Due day', B7: 70, A9: 'From days', B9: 'Group', D9: 'Days late', E9: 'Age group', A10: 0, B10: 'Current', A11: 1, B11: '1 to 30', A12: 31, B12: '31 to 60', D10: 45,
        A14: 'Group', B14: 'Amount', C14: 'Status', E14: 'Still open', A15: 'Current', B15: 100, C15: 'Open', A16: 'Current', B16: 200, C16: 'Paid', A17: 'Current', B17: 50, C17: 'Open' }
    },
    build: [
      ['C2', '=XLOOKUP(A2,E2:E3,F2:F3,"Missing")', 400, 'Find this invoice on the bank list and bring back the amount.'],
      ['D2', '=ROUND(B2-C2,0)', 0, 'What is still owed is invoiced minus received, rounded.'],
      ['G3', '=IF(COUNTIFS($A$2:$A$4,A3)>1,"Duplicate","OK")', 'Duplicate', 'Count how often this number appears. More than once is a warning.'],
      ['C7', '=MAX(0,B6-B7)', 30, 'Days late is the report day minus the due day, and never below zero.'],
      ['E10', '=XLOOKUP(D10,A10:A12,B10:B12,,-1)', '31 to 60', 'Find the last group that starts at or below these days.'],
      ['E15', '=SUMIFS(B15:B17,A15:A17,"Current",C15:C17,"Open")', 150, 'Add only the rows in this group that are still open.']
    ],
    tips: [
      ['Tip: when you copy a formula down, press [[F4]] to pin the lists with dollar signs.'],
      ['Tip: text you type yourself, like Missing or Open, goes inside quote marks. Good luck!']
    ]
  });
})();
