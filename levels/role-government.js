/* MISSION CONTENT: Excel at work, government budgets. Everything here is made up: no real agency, person or figures. */
(function () {
  'use strict';

  const L = XQKit.label, I = XQKit.input;
  const OFFICES = ['Field Services', 'Records', 'Outreach', 'Facilities'];
  const CLASSES = ['Travel', 'Supplies', 'Contracts', 'Equipment', 'Training'];
  const thousands = (random, lo, hi) => random.int(lo, hi) * 1000;

  // Office and object class pairs, no pair twice.
  const lines = (random, n, make) => random.shuffle(OFFICES.flatMap(o => CLASSES.map(c => [o, c]))).slice(0, n).map(([o, c]) => [o, c, ...make()]);

  /* 1. What is left to commit */
  const balance = XQKit.table({
    heads: ['Office', 'Object class', 'Allotment', 'Obligated', 'Unobligated'], reads: ['C', 'D'], lockInputs: false,
    styles: ['input', 'input', 'inputMoney', 'inputMoney'],
    rows: random => lines(random, 12, () => { const a = thousands(random, 20, 200); return [a, Math.round(a * random.int(20, 95) / 100)]; }),
    formula: r => `C${r}-D${r}`,
    parts: r => [[`C${r}`, 'The money the office was given.'], [`D${r}`, 'Take away what is already obligated.']],
    tries: r => [{ ['C' + r]: 500000 }, { ['D' + r]: 123 }],
    text: () => 'How much of each line is still free to obligate? That is the allotment less what has been obligated.',
    hints: c => ['Obligated means promised, for example by a signed order.', 'Take the obligated amount away from the allotment.', `=C${c.first}-D${c.first}`]
  });

  /* 2. How fast is it being committed */
  const rate = XQKit.table({
    heads: ['Office', 'Object class', 'Allotment', 'Obligated', 'Obligation rate'], reads: ['C', 'D'], lockInputs: false, format: 'percent',
    styles: ['input', 'input', 'inputMoney', 'inputMoney'],
    rows: random => lines(random, 12, () => { const a = thousands(random, 20, 200); return [a, Math.round(a * random.int(20, 95) / 100)]; }),
    formula: r => `D${r}/C${r}`,
    parts: r => [[`D${r}`, 'The part already obligated.'], [`/C${r}`, 'Divided by the whole allotment.']],
    tries: r => [{ ['C' + r]: 400000 }, { ['D' + r]: 1000 }],
    text: () => 'What share of each allotment has been obligated? Show it as a percent.',
    hints: c => ['A share is the part divided by the whole.', 'Obligated divided by allotment. The yellow cells already show percents.', `=D${c.first}/C${c.first}`]
  });

  /* 3. Behind the pace of the year. The target sits in one cell. */
  const behind = XQKit.table({
    inputs: [['Part of year gone', r => r.pick([55, 60, 65, 70, 75]) / 100, 'inputPct']],
    heads: ['Office', 'Object class', 'Allotment', 'Obligated', 'Pace'], reads: ['C', 'D'],
    styles: ['input', 'input', 'inputMoney', 'inputMoney'],
    rows: (random, [target]) => {
      // -1 behind, 1 ahead, 0 exactly on the target.
      const kinds = random.shuffle([-1, -1, -1, -1, -1, 1, 1, 1, 1, 1, 0, -1]);
      return lines(random, 12, () => [thousands(random, 20, 200)]).map(([o, c, given], i) => {
        // On the exact line, pick an allotment whose target share has no rounding crumbs.
        let a = given;
        while (!kinds[i] && a * target !== Math.round(a * target)) a += 1000;
        const share = Math.round(target * 100) + kinds[i] * random.int(2, 20);
        return [o, c, a, Math.round(a * share / 100)];
      });
    },
    formula: (r, c) => `IF(D${r}/C${r}<${c.inputs[0].fixed},"Behind","On track")`,
    parts: (r, c) => [[`D${r}/C${r}`, 'The obligation rate for this line.'], [`<${c.inputs[0].fixed}`, 'Is it lower than the part of the year gone? The $ keeps that cell still.'], ['"Behind"', 'Then flag it.'], ['"On track"', 'Otherwise it is fine.']],
    tries: (r, c) => [{ [c.inputs[0].ref]: 0.99 }, { [c.inputs[0].ref]: 0.05 }, { ['C' + r]: 1000, ['D' + r]: 500, [c.inputs[0].ref]: 0.5 }, { ['C' + r]: 1000, ['D' + r]: 499, [c.inputs[0].ref]: 0.5 }],
    text: c => `${c.inputs[0].ref} shows how much of the year is gone. Mark a line Behind when the share obligated is lower than that. Otherwise mark it On track.`,
    hints: c => ['First find the share obligated, then compare it to the one cell at the top.', 'Pin the top cell with $ (press F4) before you copy down.', `=IF(D${c.first}/C${c.first}<${c.inputs[0].fixed},"Behind","On track")`]
  });

  /* 4. A list of lines, then one total per office. */
  const totals = ({ top, random }) => {
    const cells = { ['A' + (top + 1)]: L('Office'), ['B' + (top + 1)]: L('Object class'), ['C' + (top + 1)]: L('Obligated') };
    const names = random.shuffle(Array.from({ length: 16 }, (_, i) => OFFICES[i % 4]));
    const first = top + 2, last = first + names.length - 1;
    names.forEach((n, i) => {
      cells['A' + (first + i)] = I(n);
      cells['B' + (first + i)] = I(random.pick(CLASSES));
      cells['C' + (first + i)] = I(thousands(random, 2, 90), 'inputMoney');
    });
    const head = last + 2;
    cells['A' + head] = L('Office'); cells['B' + head] = L('Total obligated');
    const rangeA = `$A$${first}:$A$${last}`, rangeC = `$C$${first}:$C$${last}`;
    const targets = OFFICES.map((name, i) => {
      const r = head + 1 + i;
      cells['A' + r] = I(name);
      return {
        cell: 'B' + r, kind: 'logic', formula: `SUMIF(${rangeA},A${r},${rangeC})`,
        refs: [`A${first}`, `A${last}`, `C${first}`, `C${last}`, `A${r}`], lock: [],
        parts: [[rangeA, 'The office names, pinned with $ so they stay put.'], [`A${r}`, 'The office for this row.'], [rangeC, 'The money to add, pinned too.']],
        tries: [{ [`A${first}`]: name, [`C${first}`]: 500000 }, { [`A${last}`]: name, [`C${last}`]: 700000 }, { [`A${r}`]: OFFICES[(i + 1) % 4] }]
      };
    });
    const r = head + 1;
    return {
      cells, targets, place: `yellow cells B${r}:B${r + 3}`,
      text: `Ms. Okafor wants one figure per office: all the money that office has obligated. Write one formula in B${r} and copy it down to B${r + 3}.`,
      hints: ['Add up only the rows that belong to that office.', 'SUMIF(where to look, what to find, what to add). Pin both lists with $.', `=SUMIF(${rangeA},A${r},${rangeC})`]
    };
  };

  /* 5. Awards about to end that still hold money. */
  const ending = ({ top, random }) => {
    const asOf = XQMission.excelDate(2027, 4, 1) + random.int(0, 60);
    const cells = {
      ['A' + (top + 1)]: L('As of date'), ['B' + (top + 1)]: I(asOf, 'inputDate'),
      ['A' + (top + 2)]: L('Days ahead'), ['B' + (top + 2)]: I(60),
      ['A' + (top + 3)]: L('Award'), ['B' + (top + 3)]: L('Office'), ['C' + (top + 3)]: L('End date'), ['D' + (top + 3)]: L('Money left')
    };
    // [days from the as-of date, has money left]; the edges are always there.
    const spread = [[0, true], [60, true], [61, true], [-1, true], [random.int(5, 55), false]];
    for (let i = spread.length; i < 16; i++) spread.push([random.int(-40, 200), random() < 0.7]);
    const first = top + 4, last = first + spread.length - 1;
    random.shuffle(spread).forEach(([days, money], i) => {
      cells['A' + (first + i)] = I('AW-' + (301 + i));
      cells['B' + (first + i)] = I(random.pick(OFFICES));
      cells['C' + (first + i)] = I(asOf + days, 'inputDate');
      cells['D' + (first + i)] = I(money ? thousands(random, 1, 40) : 0, 'inputMoney');
    });
    cells['A' + (last + 1)] = L('Ending soon, money left');
    const cell = 'B' + (last + 1), when = `B${top + 1}`, ahead = `B${top + 2}`;
    const dates = `C${first}:C${last}`, left = `D${first}:D${last}`;
    const set = (row, days, money) => ({ ['C' + row]: asOf + days, ['D' + row]: money });
    return {
      cells, place: 'yellow cell ' + cell,
      targets: [{
        cell, kind: 'logic', format: 'number', formula: `COUNTIFS(${dates},">="&${when},${dates},"<="&${when}+${ahead},${left},">0")`,
        refs: [when, ahead, `C${first}`, `C${last}`, `D${first}`, `D${last}`], lock: [],
        parts: [[`${dates},">="&${when}`, 'The award has not ended yet.'], [`${dates},"<="&${when}+${ahead}`, 'It ends within the days ahead.'], [`${left},">0"`, 'It still has money left.']],
        tries: [{ [ahead]: 30 }, { [ahead]: 150 }, { [when]: asOf + 35 }, set(first, 60, 500), set(first, 61, 500), set(first, 0, 500), set(first, -1, 500), set(first, 10, 0), set(last, 10, 500), set(last, 10, 0)]
      }],
      text: `How many awards need attention? Count those ending from the date in ${when} up to the number of days in ${ahead} after it, that still have money left.`,
      hints: ['Three rules must all be true: not ended yet, ending soon enough, and money left above 0.', `COUNTIFS takes pairs: range, rule. Glue a sign to a cell like this: ">="&${when}.`, `=COUNTIFS(${dates},">="&${when},${dates},"<="&${when}+${ahead},${left},">0")`]
    };
  };

  /* 6. One office and one object class. */
  const spent = ({ top, random }) => {
    const data = [];
    // Every office and class can appear more than once, so there is something to add.
    const office = random.pick(OFFICES), kind = random.pick(CLASSES);
    for (let i = 0; i < 18; i++) data.push([i < 8 ? office : random.pick(OFFICES), i < 4 || i > 14 ? kind : random.pick(CLASSES), thousands(random, 1, 60)]);
    const rows = random.shuffle(data);
    const cells = {
      ['A' + (top + 1)]: L('Office wanted'), ['B' + (top + 1)]: I(office),
      ['A' + (top + 2)]: L('Object class wanted'), ['B' + (top + 2)]: I(kind),
      ['A' + (top + 3)]: L('Office'), ['B' + (top + 3)]: L('Object class'), ['C' + (top + 3)]: L('Spent')
    };
    const first = top + 4, last = first + rows.length - 1;
    rows.forEach((r, i) => { cells['A' + (first + i)] = I(r[0]); cells['B' + (first + i)] = I(r[1]); cells['C' + (first + i)] = I(r[2], 'inputMoney'); });
    cells['A' + (last + 1)] = L('Spent, that office and class');
    const cell = 'B' + (last + 1), o = `B${top + 1}`, c = `B${top + 2}`;
    const who = `A${first}:A${last}`, what = `B${first}:B${last}`, amount = `C${first}:C${last}`;
    return {
      cells, place: 'yellow cell ' + cell,
      targets: [{
        cell, kind: 'logic', formula: `SUMIFS(${amount},${who},${o},${what},${c})`,
        refs: [o, c, `A${first}`, `A${last}`, `B${first}`, `B${last}`, `C${first}`, `C${last}`], lock: [],
        parts: [[amount, 'The money to add.'], [`${who},${o}`, 'Rule one: the office.'], [`${what},${c}`, 'Rule two: the object class.']],
        tries: [{ [o]: OFFICES.find(x => x !== office) }, { [c]: CLASSES.find(x => x !== kind) }, { [`A${first}`]: office, [`B${first}`]: kind, [`C${first}`]: 900000 }, { [`A${last}`]: office, [`B${last}`]: kind, [`C${last}`]: 800000 }]
      }],
      text: `A question came in: how much has one office spent on one object class? The office is in ${o} and the class is in ${c}. Give the total in ${cell}.`,
      hints: ['Add only the rows that match both the office and the class.', 'SUMIFS(what to add, range, rule, range, rule). The money comes first.', `=SUMIFS(${amount},${who},${o},${what},${c})`]
    };
  };

  const list = [
    ['Still free to obligate', balance], ['How much is obligated', rate], ['Who is behind', behind],
    ['One total per office', totals], ['Awards ending soon', ending], ['A question from upstairs', spent]
  ];

  XQKit.level({
    id: 'rolegov', topic: 'Government budgets', icon: 'money', title: 'Burn rate',
    exams: [], objective: 'Excel at work · balances, obligation rates, office totals and awards ending soon',
    fileName: 'Burn-rate', heading: 'Brief the budget officer', sheet: 'Budget', sheetTitle: 'The burn rate report',
    colWidths: [26, 18, 16, 16, 18], timeLimit: 900,
    warmTitle: 'Warm-up: six jobs, no clock',
    story: {
      from: 'Ms. Okafor, Budget officer, Tidewater Commission (made up)',
      messages: ['The year is more than half gone. Money not obligated in time may be lost.', 'Show me who is behind, what is left, and which awards are about to end.'],
      button: 'Show me the budget words.'
    },
    lesson: [
      { title: 'Three budget words', text: 'Allotment is money given to an office. Obligated is money promised. Spent is money paid out.', formula: '=C2-D2' },
      { title: 'Burn rate', text: 'Divide obligated by allotment. Compare it with how much of the year is gone.', formula: '=D2/C2' },
      { title: 'Totals by rule', text: 'Add or count only the rows that match. Pin the lists with $ when you copy.', formula: '=SUMIF($A$2:$A$9,F2,$C$2:$C$9)' }
    ],
    guided: list,
    challenge: list,
    reactions: {
      win: 'Ms. Okafor: "Clear and correct. I can brief from this."',
      late: 'Ms. Okafor: "Good figures. The meeting had already started."',
      fail: 'Ms. Okafor: "One figure does not hold up. Please check it."'
    }
  });

  XQKit.tour('rolegov', {
    title: 'Watching the burn rate', cols: [['A', 110], ['B', 110], ['C', 110], ['D', 110]], rows: [1, 2, 3, 4],
    cells: { A1: 'Office', B1: 'Allotment', C1: 'Obligated', D1: 'Spent', A2: 'Records', B2: '1000', C2: '400', D2: '250' },
    say: [
      ['Allotment is the money an office was given.', ['B2']],
      ['Obligated is promised. Spent is paid out.', ['C2', 'D2']],
      ['Burn rate asks: are we obligating money as fast as the year passes?']
    ],
    practice: {
      cols: [['A', 110], ['B', 100], ['C', 100], ['D', 100], ['E', 30], ['F', 110]], rows: [1, 2, 3, 4, 5, 6, 7],
      cells: { A1: 'Office', B1: 'Allotment', C1: 'Obligated', D1: 'Year gone', F1: 'Answer', A2: 'Records', B2: '1000', C2: '400', D2: '0.5', A3: 'Outreach', B3: '2000', C3: '1500', A5: 'End date', B5: 'Money left', A6: '2027-05-01', B6: '300', A7: '2027-09-01', B7: '200', C5: 'As of', C6: '2027-04-01' }
    },
    build: [
      ['F2', '=B2-C2', 600, 'What is still free? Type:'],
      ['F3', '=C2/B2', 0.4, 'The share obligated. 0.4 means 40 percent. Type:'],
      ['F4', '=IF(C2/B2<$D$2,"Behind","On track")', 'Behind', 'Half the year is gone. Are we behind? Type:'],
      ['F5', '=SUMIF(A2:A3,"Records",C2:C3)', 400, 'Total one office. Type:'],
      ['F6', '=COUNTIFS(A6:A7,">="&C6,A6:A7,"<="&C6+60,B6:B7,">0")', 1, 'Count awards ending within 60 days with money left. Type:'],
      ['F7', '=SUMIFS(C2:C3,A2:A3,"Records",B2:B3,1000)', 400, 'Add with two rules at once. Type:']
    ],
    tips: [
      ['Tip: pin the year cell with $ before you copy down.'],
      ['Tip: check the edges. Exactly on target is not behind. Good luck!']
    ]
  });
})();
