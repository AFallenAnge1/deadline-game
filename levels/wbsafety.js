/* MISSION CONTENT: Protect and share. Comments, protecting sheets and workbooks, calculation mode. Macros, linked workbooks, recovery and language options are taught, not graded. */
(function () {
  'use strict';

  const L = n => XQFormula.numToCol(n);
  const plain = v => ({ v, s: 'plain' });
  const ITEMS = ['Paper', 'Toner', 'Chairs', 'Cables', 'Lamps', 'Boxes'];

  const block = (top, heads, rows) => {
    const cells = {};
    [heads, ...rows].forEach((line, r) => line.forEach((v, c) => { cells[L(c + 1) + (top + 1 + r)] = plain(v); }));
    return cells;
  };

  const job = (top, cells, look, fix, extra) => ({
    cells, targets: [{ cell: 'A' + top, look, fix }], place: look.range,
    text: extra.text, steps: extra.steps, hints: extra.hints
  });

  /* A note on one cell, so the next reader knows why. */
  const note = mention => ({ top, random }) => {
    const rows = random.shuffle(ITEMS).slice(0, 3).map(n => [n, random.int(20, 400)]);
    const odd = random.int(0, 2), cell = `B${top + 2 + odd}`;
    return job(top, block(top, ['Item', 'Cost'], rows), { kind: 'comment', range: cell, mention }, [[cell, 'comment', mention || 'Check this']], {
      text: mention
        ? `The ${rows[odd][0]} cost in ${cell} needs explaining. Add a comment on it that mentions the word "${mention}".`
        : `The ${rows[odd][0]} cost in ${cell} looks odd. Add a comment on it so the next reader knows why.`,
      steps: [`Right-click ${cell}.`, 'Choose New Note (or New Comment).', mention ? `Type a sentence that includes "${mention}", then click away.` : 'Type your words, then click away.'],
      hints: ['Right-click the cell.', 'New Note or New Comment, depending on your Excel.', 'A red corner marks a note. A purple marker shows a comment.']
    });
  };

  /* A workbook that is slow: calculate only when asked. */
  const manual = ({ top }) => job(top, { ['A' + (top + 1)]: { v: 'This workbook has 40 sheets of formulas and every edit makes it freeze for a moment.', s: 'note' } },
    { kind: 'calc', range: 'A' + (top + 1) }, [['A' + (top + 1), 'calcmanual']], {
      text: 'This workbook has become slow, because every edit recalculates everything. Switch calculation to Manual, so it only recalculates when you press F9. Save the file after you change it.',
      steps: ['Open the Formulas tab.', 'Choose Calculation Options.', 'Pick Manual.'],
      hints: ['It is on the Formulas tab, near the right.', 'Calculation Options, then Manual.', 'Excel remembers the setting in the file when you save.']
    });

  /* Nobody should add or delete sheets by accident. */
  const structure = ({ top }) => job(top, { ['A' + (top + 1)]: { v: 'Finance review file: the sheet names are referenced by other reports.', s: 'note' } },
    { kind: 'structure', range: 'A' + (top + 1) }, [['A' + (top + 1), 'structure']], {
      text: 'Other reports point at the sheets in this workbook by name. Lock the workbook structure so nobody can add, rename, move or delete a sheet. (No password needed.)',
      steps: ['Open the Review tab.', 'Press Protect Workbook.', 'Keep Structure ticked and press OK.'],
      hints: ['It is a Review tab button.', 'Protect Workbook, then Structure.']
    });

  /* Protect the sheet, but leave the inputs open. */
  const protect = password => ({ top, random }) => {
    const hours = random.int(20, 80), rate = random.int(15, 60);
    const rows = [['Hours', hours], ['Rate', rate], ['Pay', hours * rate]];
    const range = `B${top + 2}:B${top + 3}`;
    return job(top, block(top, ['Pay calculator', 'Value'], rows), { kind: 'protect', range, password }, [[range, 'unlock'], ['A' + (top + 1), 'protect', password ? 'secret' : '']], {
      text: `People may change the Hours and Rate (${range}) but must not touch anything else on this sheet. Unlock those two cells, then protect the sheet${password ? ' with a password' : ''}. Do this task LAST: a protected sheet cannot be edited.`,
      steps: [`Select ${range}, press [[Ctrl]] + [[1]], open the Protection tab and untick Locked.`, 'Open the Review tab and press Protect Sheet.', password ? 'Type a password you will remember, then OK, and type it again.' : 'Press OK.'],
      hints: ['Every cell starts out locked, but locking only works once the sheet is protected.', `Unlock ${range} first.`, 'Then Review > Protect Sheet.']
    });
  };

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'wbsafety', topic: 'Protect and share', icon: 'sheet', title: 'Safe to send around',
    exams: ['MO-210', 'MO-211'], objective: 'MO-211 · Comments, protecting sheets and workbooks, calculation options',
    checker: 'data', fileName: 'Protect-and-share',
    note: 'Use the Excel features themselves, then save (Ctrl+S) and upload in the game. Do the protecting last: a protected sheet cannot be edited.',
    story: {
      from: 'Rhea, Finance manager',
      messages: ['This file goes to twenty people next week, and last time somebody typed over a formula.', 'It also takes forever to recalculate, and nobody knows why one number is so high.', 'Make it safe to send around: notes, locks, and calculation under control.'],
      button: 'Show me how to protect a workbook.'
    },
    lesson: [
      { title: 'Comments and notes', text: 'Right-click a cell and choose New Note (or New Comment) to explain a number. A red corner marks a note, and a purple marker shows a comment. To manage comments, open Review > Show Comments: reply in the box under a comment, choose Resolve thread when it is dealt with, or Delete. Right-click a note to edit or delete it. Try this in real Excel: the game only checks that the note is there.' },
      { title: 'Lock the formulas, open the inputs', text: 'Every cell starts out locked, but that only matters once the sheet is protected. Unlock the cells people should fill in (Ctrl+1, Protection tab), then Review > Protect Sheet. A password is optional, and Excel cannot recover one you forget. Sheet protection stops accidents; it is not a security feature.' },
      { title: 'Protect the structure', text: 'Review > Protect Workbook with Structure ticked stops people adding, deleting, moving or renaming sheets.' },
      { title: 'Calculation options', text: 'Formulas > Calculation Options > Manual stops Excel recalculating after every edit. Press F9 to recalculate. Manual applies to every open workbook. Slow workbooks are the reason to use it.' },
      { title: 'Also worth knowing', text: 'Macros are saved in .xlsm files. Macros in files from the internet or email are blocked; only unblock a file you trust. A formula can point at another workbook, like =[Prices.xlsx]Sheet1!B2, and Excel asks to update links when you open it. If Excel crashes, File > Info > Manage Workbook > Recover Unsaved Workbooks may save you. Language settings live in File > Options > Language.' }
    ],
    guided: {
      sheetName: 'Warm-up', sheetTitle: 'Warm-up: four safeguards, no clock', colWidths: [30, 14, 12],
      tasks: [{ id: 'g1', title: 'A note on a cost', build: note() }, { id: 'g2', title: 'A slow workbook', build: manual }, { id: 'g3', title: 'Lock the structure', build: structure }, { id: 'g4', title: 'Lock the formulas', build: protect(false) }]
    },
    challenge: {
      timeLimit: 600, heading: 'Make the budget file safe', sheetName: 'Review', sheetTitle: 'Budget file: ready to send', colWidths: [30, 14, 12],
      tasks: [{ id: 'c1', title: 'Explain the number', build: note('approved') }, { id: 'c2', title: 'Calculate only on request', build: manual }, { id: 'c3', title: 'Sheet names stay put', build: structure }, { id: 'c4', title: 'Lock it with a password', build: protect(true) }]
    },
    reactions: {
      win: 'Rhea: "Twenty people, and every formula survived. Thank you."',
      late: 'Rhea: "Everything is safe, but the email already went out. Next time!"',
      fail: 'Rhea: "One safeguard is missing. Check the file and send it again."'
    }
  });

  XQKit.tour('wbsafety', {
    title: 'Protect and share', cols: [['A', 190], ['B', 90]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Pay calculator', B1: 'Value', A2: 'Hours', B2: '40', A3: 'Rate', B3: '25', A4: 'Pay', B4: '1000' },
    yellow: ['B2', 'B3'],
    say: [
      ['Before a file goes to other people, make it hard to break. People should type in the inputs, and nowhere else.', ['B2', 'B3']],
      ['First unlock the input cells: Ctrl+1, Protection tab, untick Locked. Then Review > Protect Sheet. Every other cell is now locked.', ['B2', 'B3']],
      ['A comment explains a number. Protect Workbook keeps the sheets from being moved or deleted. Manual calculation stops a slow file freezing.'],
      ['Macros, linked workbooks and recovery are worth knowing about too, so look at the lesson cards.']
    ],
    tips: [
      ['Tip: do the protecting last. A protected sheet cannot be edited until you unprotect it.'],
      ['Tip: write a password down somewhere safe. Excel cannot recover it. Good luck!']
    ]
  });
})();
