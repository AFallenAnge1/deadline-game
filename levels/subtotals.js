/* MISSION CONTENT: Totals that obey filters, plus the audit toolbox. SUBTOTAL and TODAY are graded; the Subtotal tool, auditing, Scenario Manager, Consolidate and macros are taught. */
(function () {
  'use strict';

  const L = XQKit.label, I = XQKit.input;
  const todayNumber = () => Math.floor(Date.now() / 86400000) + 25569;
  const CLIENTS = ['Acme', 'Birch', 'Cobalt', 'Delta', 'Ember', 'Fjord'];

  // A list of invoices and one answer. o = { answer, format, code, fn, text, hints, parts }
  const invoices = o => ({ top, random }) => {
    const names = random.shuffle(CLIENTS).slice(0, 6);
    const cells = { ['A' + (top + 1)]: L('Client'), ['B' + (top + 1)]: L('Invoice') };
    const first = top + 2, last = top + 7;
    names.forEach((n, i) => { cells['A' + (first + i)] = I(n); cells['B' + (first + i)] = I(random.int(8, 90) * 10, 'inputMoney'); });
    const range = `B${first}:B${last}`;
    cells['A' + (last + 1)] = L(o.answer);
    const cell = 'B' + (last + 1);
    return {
      cells, place: 'yellow cell ' + cell,
      targets: [{
        cell, kind: 'logic', format: o.format, formula: `SUBTOTAL(${o.code},${range})`, uses: ['SUBTOTAL'],
        refs: [`B${first}`, `B${last}`], lock: [],
        parts: [['SUBTOTAL', 'Works out a total, but ignores other SUBTOTALs inside the range, and (with a 100-series code) rows you hid.'], [String(o.code), o.why], [range, 'The invoice amounts.']],
        tries: [{ ['B' + first]: 1000 }, { ['B' + last]: 5 }]
      }],
      text: o.text(range), hints: [`Use SUBTOTAL(function number, range). The function number says what to do: 9 adds, 1 averages, 3 counts, 4 finds the biggest.`, `For this one the number is ${o.code}.`, `=SUBTOTAL(${o.code},${range})`]
    };
  };

  const total = invoices({ answer: 'Total of the invoices', code: 109, why: '109 means add, ignoring rows you have hidden with a filter.', text: r => `Add up the invoices in ${r} with SUBTOTAL, so the total follows any filter you apply. Use 109 (add, skipping hidden rows).` });
  const count = invoices({ answer: 'How many invoices', code: 103, format: 'number', why: '103 means count the non-empty boxes, skipping hidden rows.', text: r => `Count the invoices in ${r} with SUBTOTAL, so hidden rows are not counted. Use 103.` });
  const average = invoices({ answer: 'Average invoice', code: 101, why: '101 means average, skipping hidden rows.', text: r => `Show the average invoice in ${r} with SUBTOTAL. Use 101.` });
  const biggest = invoices({ answer: 'Biggest invoice', code: 104, why: '104 means the largest, skipping hidden rows.', text: r => `Find the biggest invoice in ${r} with SUBTOTAL. Use 104.` });
  const smallest = invoices({ answer: 'Smallest invoice', code: 105, why: '105 means the smallest, skipping hidden rows.', text: r => `Find the smallest invoice in ${r} with SUBTOTAL. Use 105.` });

  // Days left until a deadline, counted from today.
  const daysLeft = XQKit.calc({
    inputs: [['Deadline', random => todayNumber() + random.int(5, 90), 'inputDate']], answer: 'Days left', format: 'number',
    formula: c => `${c.ref(0)}-TODAY()`, need: c => [c.ref(0)],
    parts: c => [[c.ref(0), 'The deadline date.'], ['TODAY()', 'Today\'s date. It changes by itself every day, so this answer stays up to date.']],
    text: c => `How many days are left until the deadline in ${c.ref(0)}? Count from today, using TODAY(), not a date you typed.`,
    hints: c => ['TODAY() gives today\'s date, with empty brackets.', 'Take it away from the deadline.', `=${c.ref(0)}-TODAY()`]
  });
  const needsToday = build => ctx => { const t = build(ctx); t.targets.forEach(x => { x.uses = ['TODAY']; }); return t; };

  XQKit.level({
    id: 'subtotals', topic: 'Subtotals and audits', icon: 'sheet', title: 'Totals that obey the filter',
    exams: ['MO-210', 'MO-211'], objective: 'MO-211 · SUBTOTAL, TODAY and NOW, formula auditing, Scenario Manager, Consolidate, macros',
    fileName: 'Subtotals-and-audits', heading: 'Invoice totals', sheet: 'Invoices', sheetTitle: 'Invoice report',
    colWidths: [26, 14],
    warmTitle: 'Warm-up: four formulas, no clock',
    story: {
      from: 'Omar, Accounts clerk',
      messages: ['My invoice list gets filtered all day, and my SUM keeps adding the rows I just hid.', 'I also need a countdown to the payment deadline that updates itself every morning.', 'Show me the formulas that behave, and the tools I will need when a workbook gets messy.'],
      button: 'Show me SUBTOTAL and the audit tools.'
    },
    lesson: [
      { title: 'SUBTOTAL obeys filters', text: 'SUM adds hidden rows too. SUBTOTAL(109, range) adds only what is visible. The first number picks the job: 1 average, 2 count numbers, 3 count non-empty, 4 max, 5 min, 9 sum. Add 100 (101, 103, 109...) to ignore rows you hid by hand as well as by filter.', formula: '=SUBTOTAL(109,B2:B20)' },
      { title: 'The Subtotal tool', text: 'Data > Subtotal inserts SUBTOTAL rows for you. Sort by the column first (like Region), pick "At each change in", the function and the column to add. Excel adds the outline buttons 1, 2, 3 on the left. Remove All takes them away. Data > Ungroup undoes grouping.' },
      { title: 'TODAY and NOW', text: 'TODAY() is today\'s date, NOW() is the date and the time. They recalculate every time the workbook opens, so a deadline countdown is =Deadline-TODAY().' },
      { title: 'Check formulas (auditing)', text: 'On the Formulas tab: Trace Precedents draws arrows to the cells a formula uses, Trace Dependents to the cells that use it. Show Formulas (Ctrl+`) shows every formula at once. Error Checking walks through errors, and Evaluate Formula runs a formula one step at a time. Watch Window keeps important cells on screen.' },
      { title: 'Scenario Manager and Consolidate', text: 'What-If Analysis > Scenario Manager saves sets of input values (Best, Worst) and shows one at a time or as a summary. Data > Consolidate adds up the same cells from several sheets or ranges into one summary. A 3-D formula does the same: =SUM(Jan:Mar!B2).' },
      { title: 'Macros', text: 'A macro records clicks and replays them. Record one on the View tab (Macros > Record Macro), run it from Macros > View Macros. Files with macros are saved as .xlsm. Excel blocks macros in files from the internet or email: a red Security Risk bar appears. Leave them blocked unless you know the sender and your IT rules allow it.' },
      { title: 'Edit a macro', text: 'Try it in real Excel: press Alt+F11 to open the code window, and open Modules on the left. Each macro starts with Sub and ends with End Sub. Change a word or number between quotes, close the window, and run it again.' },
      { title: 'Copy a macro to another workbook', text: 'Open both workbooks, press Alt+F11, and drag the module from one workbook to the other in the list on the left. Save the receiving file as .xlsm, or the macro is lost.' },
      { title: 'Find what is wrong with a formula', text: 'Try it in real Excel: click the cell, then Formulas > Evaluate Formula and press Evaluate to watch it work out piece by piece. Trace Precedents shows what it reads. Remove Arrows clears them. Watch Window > Add Watch keeps the cell in view from any sheet.' }
    ],
    guided: [['Add what is visible', total], ['Count the invoices', count], ['The average invoice', average], ['Days until the deadline', needsToday(daysLeft)]],
    challenge: [['Total that follows a filter', total], ['Biggest invoice', biggest], ['Smallest invoice', smallest], ['Average invoice', average], ['Countdown to payment', needsToday(daysLeft)]],
    reactions: {
      win: 'Omar: "I filter, and the totals just follow. The countdown even changes by itself. Wonderful."',
      late: 'Omar: "Every total is right, but the filter meeting is over. Next time, quicker!"',
      fail: 'Omar: "Nearly. One total is wrong, or does not use the function I asked for."'
    }
  });

  XQKit.tour('subtotals', {
    title: 'Totals that obey filters', cols: [['A', 170], ['B', 110]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Client', B1: 'Invoice', A2: 'Acme', B2: '$300', A3: 'Birch', B3: '$450', A4: 'Total', B4: '=SUBTOTAL(109,B2:B3)', A5: 'Days left', B5: '=Deadline-TODAY()' },
    yellow: ['B4', 'B5'],
    say: [
      ['SUM adds every row, even the ones a filter hides. SUBTOTAL follows the filter.', ['B4']],
      ['The first number picks the job. 109 adds, 103 counts, 101 averages, 104 finds the biggest, 105 the smallest.', ['B4']],
      ['TODAY() gives today\'s date, so a countdown is the deadline minus TODAY().', ['B5']],
      ['Look at the lesson cards for auditing, Scenario Manager, Consolidate and macros. They are not graded, but they are on the exam.']
    ],
    practice: {
      cols: [['A', 90], ['B', 90], ['C', 30], ['D', 220]], rows: [1, 2, 3, 4, 5, 6, 7],
      cells: { A1: 'Client', B1: 'Invoice', D1: 'Answer', A2: 'Acme', B2: 300, A3: 'Birch', B3: 450, A4: 'Cole', B4: 200, A6: 'Deadline', B6: 'in 30 days' }
    },
    build: [
      ['D2', '=SUBTOTAL(109,B2:B4)', 950, '109 means add what is visible. If you filter the list, this total follows. Type:'],
      ['D3', '=SUBTOTAL(103,B2:B4)', 3, '103 counts the visible cells that are not empty. Type:'],
      ['D4', '=SUBTOTAL(101,B2:B4)', 316.67, '101 is the average. Type:'],
      ['D5', '=SUBTOTAL(104,B2:B4)', 450, '104 is the biggest. Type:'],
      ['D6', '=SUBTOTAL(105,B2:B4)', 200, '105 is the smallest. Type:'],
      ['D7', '=B6-TODAY()', 30, 'B6 holds a date 30 days away. Take today from it, and the count stays right every day. Type:']
    ],
    tips: [
      ['Tip: SUBTOTAL inside a range also ignores other SUBTOTALs, so grand totals never double count.', ['B4']],
      ['Tip: TODAY() needs empty brackets. Good luck!', ['B5']]
    ]
  });
})();
