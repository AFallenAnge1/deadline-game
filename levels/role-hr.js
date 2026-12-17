/* MISSION CONTENT: Excel at work, HR. A headcount review with invented people: who is active,
   years of service, headcount, turnover, raises from a rating table and top pay by level. */
(function () {
  'use strict';

  const L = XQKit.label, I = XQKit.input;
  const FIRST = ['Alba', 'Bram', 'Cleo', 'Dario', 'Esme', 'Fenn', 'Gita', 'Hugo', 'Ines', 'Jory', 'Kaia', 'Luca', 'Mina', 'Nico', 'Orla', 'Pax', 'Remy', 'Suki', 'Teo', 'Vera'];
  const LAST = ['Ashby', 'Brindle', 'Corwin', 'Delmar', 'Ellery', 'Fairlie', 'Garnet', 'Holloway', 'Ivers', 'Juniper', 'Kestrel', 'Larkin', 'Marlow', 'Northey', 'Oakes', 'Penrose'];
  const DEPTS = ['Sales', 'Support', 'Design', 'Finance'];
  const LEVELS = ['Junior', 'Mid', 'Senior', 'Lead'];

  const day = (y, m, d) => XQMission.excelDate(y, m, d);
  const staff = (random, n) => {
    const first = random.shuffle(FIRST), last = random.shuffle(LAST), start = random.int(100, 700);
    return Array.from({ length: n }, (_, i) => ({ id: 'E-' + (start + i * 3), name: `${first[i]} ${last[i % last.length]}` }));
  };
  // Some have left (an exit date), the rest are still here (empty).
  const leavers = (random, n, gone) => random.shuffle(Array.from({ length: n }, (_, i) => i < gone));
  const exitDay = random => day(2026, random.int(1, 11), random.int(1, 28));

  const status = XQKit.table({
    heads: ['ID', 'Name', 'Exit date', 'Status'], reads: ['C'], lockInputs: false, format: 'number',
    styles: ['input', 'input', 'inputDate'],
    rows: random => {
      const gone = leavers(random, 14, random.int(3, 6));
      return staff(random, 14).map((p, i) => [p.id, p.name, gone[i] ? exitDay(random) : '']);
    },
    formula: r => `IF(C${r}="","Active","Left")`,
    parts: r => [['IF', 'Chooses between two answers.'], [`C${r}=""`, 'Is the exit date empty? Two quote marks mean empty.'], ['"Active"', 'Empty: still working here.'], ['"Left"', 'There is a date: they left.']],
    tries: r => [{ ['C' + r]: '' }, { ['C' + r]: 46100 }],
    text: () => 'Sam needs to know who still works here. Show "Active" when there is no exit date, and "Left" when there is one.',
    hints: c => ['An empty box can be written as "" in a formula.', 'IF(test, answer if true, answer if false).', `=IF(C${c.first}="","Active","Left")`]
  });

  const service = XQKit.table({
    inputs: [['Review date', () => day(2026, 12, 1), 'inputDate']],
    heads: ['ID', 'Name', 'Hire date', 'Exit date', 'Full years'], reads: ['C', 'D'], format: 'number',
    styles: ['input', 'input', 'inputDate', 'inputDate'],
    rows: (random, [review]) => {
      const gone = leavers(random, 12, 4);
      return staff(random, 12).map((p, i) => {
        const end = gone[i] ? exitDay(random) : review;
        // Well away from any anniversary, so every fair way of counting years agrees.
        const hire = end - random.int(1, 11) * 365 - random.int(60, 300);
        return [p.id, p.name, hire, gone[i] ? end : ''];
      });
    },
    formula: (r, c) => `INT((IF(D${r}="",${c.inputs[0].fixed},D${r})-C${r})/365.25)`,
    parts: (r, c) => [['INT', 'Drops the part after the point, so only full years count.'], [`IF(D${r}="",${c.inputs[0].fixed},D${r})`, 'The end date: the review date if still here, or the exit date.'], [`-C${r}`, 'Take away the hire date to get the days.'], ['/365.25', 'About how many days are in a year.']],
    tries: (r, c) => [{ ['D' + r]: '', ['C' + r]: c.inputs[0].v - 2000 }, { ['D' + r]: 45000, ['C' + r]: 43000 }, { ['D' + r]: '', ['C' + r]: c.inputs[0].v - 3800, [c.inputs[0].ref]: c.inputs[0].v + 800 }],
    text: c => `Work out each person's full years of service. Count up to their exit date if they left. If they are still here, count up to the review date in ${c.inputs[0].ref}.`,
    hints: c => ['Dates are numbers of days. Take the hire date from the end date.', 'Use IF to pick the end date. Divide the days by 365.25 and keep the whole number with INT.', `=INT((IF(D${c.first}="",${c.inputs[0].fixed},D${c.first})-C${c.first})/365.25)`]
  });

  const headcount = ({ top, random }) => {
    const cells = {};
    const people = staff(random, 18);
    const data = people.map(p => [p.id, random.pick(DEPTS), random.pick(['Active', 'Active', 'Active', 'Left'])]);
    const head = top + 1, first = head + 1, last = head + data.length;
    ['ID', 'Dept', 'Status'].forEach((h, i) => { cells['ABC'[i] + head] = L(h); });
    data.forEach((row, r) => row.forEach((v, i) => { cells['ABC'[i] + (first + r)] = I(v); }));
    const sumHead = last + 2, start = sumHead + 1;
    cells['A' + sumHead] = L('Dept');
    cells['B' + sumHead] = L('Active people');
    const dept = `$B$${first}:$B$${last}`, state = `$C$${first}:$C$${last}`;
    const targets = DEPTS.map((d, i) => {
      const r = start + i;
      cells['A' + r] = L(d);
      return {
        cell: 'B' + r, kind: 'logic', format: 'number',
        formula: `COUNTIFS(${dept},A${r},${state},"Active")`,
        refs: ['A' + r, `B${first}`, `B${last}`, `C${first}`, `C${last}`], lock: [],
        tries: [{ ['B' + first]: d, ['C' + first]: 'Active' }, { ['B' + first]: d, ['C' + first]: 'Left' }, { ['B' + last]: d, ['C' + last]: 'Active' }, { ['B' + last]: d, ['C' + last]: 'Left' }],
        parts: [['COUNTIFS', 'Counts the rows that pass every test.'], [`${dept},A${r}`, 'Test one: the department on this row.'], [`${state},"Active"`, 'Test two: still working here.']]
      };
    });
    return {
      cells, targets, place: `yellow cells B${start}:B${start + DEPTS.length - 1}`,
      text: `How many people work in each department today? Do not count anyone who left. Write one formula in B${start} and copy it down to B${start + DEPTS.length - 1}.`,
      hints: ['Two tests at once: the right department AND still active.', 'COUNTIFS takes a list and what to look for, then another list and what to look for.', `=COUNTIFS(${dept},A${start},${state},"Active")`]
    };
  };

  const turnover = ({ top, random }) => {
    const cells = {};
    const gone = leavers(random, 16, random.int(2, 6));
    const data = staff(random, 16).map((p, i) => [p.id, p.name, gone[i] ? exitDay(random) : '']);
    const head = top + 1, first = head + 1, last = head + data.length;
    ['ID', 'Name', 'Exit date'].forEach((h, i) => { cells['ABC'[i] + head] = L(h); });
    data.forEach((row, r) => row.forEach((v, i) => { cells['ABC'[i] + (first + r)] = I(v, i === 2 ? 'inputDate' : 'input'); }));
    const at = last + 2, cell = 'B' + at;
    cells['A' + at] = L('Share who left');
    const ids = `A${first}:A${last}`, exits = `C${first}:C${last}`;
    return {
      cells, place: 'yellow cell ' + cell,
      targets: [{
        cell, kind: 'logic', format: 'percent',
        formula: `COUNTA(${exits})/COUNTA(${ids})`,
        refs: [`A${first}`, `A${last}`, `C${first}`, `C${last}`], lock: [],
        tries: [{ ['C' + first]: '' }, { ['C' + first]: 46100 }, { ['C' + last]: '' }, { ['C' + last]: 46100 }, { ['A' + first]: '' }],
        parts: [[`COUNTA(${exits})`, 'How many people have an exit date: the leavers.'], ['/', 'Divided by.'], [`COUNTA(${ids})`, 'Everyone on the list.']]
      }],
      text: `Sam asks what share of this list has left. Put it in ${cell} as a share, such as 25%.`,
      hints: ['Leavers divided by everyone on the list.', 'Count the filled exit dates. Then divide by the count of IDs.', `=COUNTA(${exits})/COUNTA(${ids})`]
    };
  };

  const raises = ({ top, random }) => {
    const cells = {};
    const rates = [0, random.pick([0.01, 0.015]), random.pick([0.025, 0.03]), random.pick([0.04, 0.045]), random.pick([0.06, 0.07])];
    cells['A' + (top + 1)] = L('Rating');
    cells['B' + (top + 1)] = L('Raise');
    rates.forEach((p, i) => { cells['A' + (top + 2 + i)] = I(i + 1); cells['B' + (top + 2 + i)] = I(p, 'inputPct'); });
    const t1 = top + 2, t5 = top + 6;
    const head = top + 8, first = head + 1;
    const data = staff(random, 12).map(p => [p.id, p.name, random.int(40, 120) * 1000, random.int(1, 5)]);
    const last = head + data.length;
    ['ID', 'Name', 'Salary', 'Rating', 'Raise amount'].forEach((h, i) => { cells['ABCDE'[i] + head] = L(h); });
    data.forEach((row, r) => row.forEach((v, i) => { cells['ABCD'[i] + (first + r)] = I(v, i === 2 ? 'inputMoney' : 'input'); }));
    const look = `$A$${t1}:$A$${t5}`, give = `$B$${t1}:$B$${t5}`;
    const targets = data.map((_, i) => {
      const r = first + i;
      return {
        cell: 'E' + r, kind: 'logic',
        formula: `C${r}*XLOOKUP(D${r},${look},${give})`,
        refs: ['C' + r, 'D' + r], lock: [],
        // Both ends of the rating table: a table that slides when copied misses one of them.
        tries: [{ ['D' + r]: 1, ['B' + t1]: 0.5 }, { ['D' + r]: 5, ['B' + t5]: 0.25 }, { ['C' + r]: 200000 }],
        parts: [[`C${r}*`, 'The salary, times the raise percent.'], ['XLOOKUP', 'Finds something in one list and gives the matching item from another.'], [`D${r}`, 'Look for this rating.'], [look, 'In the ratings, locked with $.'], [give, 'Give back the raise percent, locked with $.']]
      };
    });
    return {
      cells, targets, place: `yellow cells E${first}:E${last}`,
      text: `Each rating earns a raise, shown in the small table. Work out each person's raise in money. Write one formula in E${first} and copy it down to E${last}.`,
      hints: ['First find the percent for the rating. Then multiply by the salary.', `Look up D${first} in the rating table, and lock the table with $.`, `=C${first}*XLOOKUP(D${first},${look},${give})`]
    };
  };

  const topPay = ({ top, random }) => {
    const cells = {};
    const levels = random.shuffle([...LEVELS, ...LEVELS, ...LEVELS, ...LEVELS]);
    const base = { Junior: 40, Mid: 55, Senior: 75, Lead: 95 };
    const data = staff(random, 16).map((p, i) => [p.id, levels[i], (base[levels[i]] + random.int(0, 30)) * 1000]);
    const head = top + 1, first = head + 1, last = head + data.length;
    ['ID', 'Level', 'Salary'].forEach((h, i) => { cells['ABC'[i] + head] = L(h); });
    data.forEach((row, r) => row.forEach((v, i) => { cells['ABC'[i] + (first + r)] = I(v, i === 2 ? 'inputMoney' : 'input'); }));
    const sumHead = last + 2, start = sumHead + 1;
    cells['A' + sumHead] = L('Level');
    cells['B' + sumHead] = L('Highest salary');
    const level = `$B$${first}:$B$${last}`, pay = `$C$${first}:$C$${last}`;
    const targets = LEVELS.map((name, i) => {
      const r = start + i;
      cells['A' + r] = L(name);
      return {
        cell: 'B' + r, kind: 'logic',
        formula: `MAXIFS(${pay},${level},A${r})`,
        refs: ['A' + r, `B${first}`, `B${last}`, `C${first}`, `C${last}`], lock: [],
        tries: [{ ['B' + first]: name, ['C' + first]: 900000 }, { ['B' + last]: name, ['C' + last]: 800000 }],
        parts: [['MAXIFS', 'Gives the biggest number among the rows that match.'], [pay, 'Where the numbers are: salaries.'], [`${level},A${r}`, 'Which rows: the level on this row.']]
      };
    });
    return {
      cells, targets, place: `yellow cells B${start}:B${start + LEVELS.length - 1}`,
      text: `Sam is checking pay bands. Show the highest salary at each level. Write one formula in B${start} and copy it down to B${start + LEVELS.length - 1}.`,
      hints: ['You want the biggest salary, but only for one level at a time.', 'MAXIFS takes the numbers, then where to look, then what to look for.', `=MAXIFS(${pay},${level},A${start})`]
    };
  };

  const list = [
    ['Who is still here?', status], ['Years of service', service], ['Headcount by department', headcount],
    ['Share who left', turnover], ['Raise amounts', raises], ['Top pay by level', topPay]
  ];

  XQKit.level({
    id: 'rolehr', topic: 'HR', icon: 'branch', title: 'Headcount review',
    exams: [], objective: 'Excel at work · HR: status, years of service, headcount, share who left, raises and pay by level',
    fileName: 'Headcount-review', heading: 'The yearly people numbers', sheet: 'Headcount', sheetTitle: 'Headcount review',
    colWidths: [24, 18, 14, 14, 16], timeLimit: 900,
    warmTitle: 'Warm-up: six HR jobs, no clock',
    story: {
      from: 'Sam, HR director',
      messages: ['The leadership team meets on Friday and wants the people numbers.', 'Headcount, leavers, raises and pay. All the people in these files are made up, so practise freely.'],
      button: 'Open the headcount files.'
    },
    lesson: [
      { title: 'Empty means still here', text: 'IF can test for an empty box with two quote marks. Dates are numbers, so you can subtract them to count days.', formula: '=IF(C2="","Active","Left")' },
      { title: 'Numbers by group', text: 'COUNTIFS counts rows that pass every test. MAXIFS finds the biggest number in one group. A share is one count divided by another. MAXIFS needs Excel 2019 or later, XLOOKUP needs 2021 or Microsoft 365.', formula: '=COUNTIFS(B2:B20,"Sales",C2:C20,"Active")' },
      { title: 'Look up a rate', text: 'XLOOKUP finds a rating in a small table and gives back the matching percent. Lock the table with $ before you copy.', formula: '=C2*XLOOKUP(D2,$A$10:$A$14,$B$10:$B$14)' }
    ],
    guided: list,
    challenge: list,
    reactions: {
      win: 'Sam: "Clean numbers, and they update by themselves. Friday will be easy."',
      late: 'Sam: "All correct, but the meeting had started. A bit quicker next time."',
      fail: 'Sam: "One number does not add up. People will ask, so check it."'
    }
  });

  XQKit.tour('rolehr', {
    title: 'People numbers', cols: [['A', 80], ['B', 110], ['C', 110]], rows: [1, 2, 3, 4],
    cells: { A1: 'Name', B1: 'Hire date', C1: 'Exit date', A2: 'Alba', B2: '3/2/2020', A3: 'Bram', B3: '7/9/2018', C3: '5/4/2026', A4: 'Cleo', B4: '1/6/2023' },
    say: [
      ['An empty exit date means the person still works here. All names here are made up.', ['C2', 'C4']]
    ],
    practice: {
      cols: [['A', 60], ['B', 70], ['C', 70], ['D', 70], ['E', 80], ['F', 70], ['G', 90]], rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      cells: { A1: 'Name', B1: 'Dept', C1: 'Start day', D1: 'End day', E1: 'Salary', F1: 'Rating', G1: 'Answer', A2: 'Alba', B2: 'Sales', C2: 44000, D2: '', E2: 50000, F2: 2, A3: 'Bram', B3: 'Design', C3: 43000, D3: 46000, E3: 70000, F3: 1, A4: 'Cleo', B4: 'Sales', C4: 45000, D4: '', E4: 60000, F4: 2, A5: 'Dara', B5: 'Design', C5: 44500, D5: '', E5: 65000, A10: 'Rating', B10: 'Raise', A11: 1, B11: 0.01, A12: 2, B12: 0.03 }
    },
    build: [
      ['G2', '=IF(D2="","Active","Left")', 'Active', 'Two quote marks mean empty. No end date, so Alba is active. Type:'],
      ['G3', '=INT((D3-C3)/365.25)', 8, 'Dates are day numbers. Subtract, divide, and keep the full years. Type:'],
      ['G4', '=COUNTIFS(B2:B4,"Sales",D2:D4,"")', 2, 'This counts Sales people with no end date. Type:'],
      ['G5', '=COUNTA(D2:D5)/COUNTA(A2:A5)', 0.25, 'Leavers divided by everyone gives the share who left. Type:'],
      ['G6', '=E2*XLOOKUP(F2,A11:A12,B11:B12)', 1500, 'Find the percent for the rating, then times the salary. Type:'],
      ['G7', '=MAXIFS(E2:E4,B2:B4,"Sales")', 60000, 'This finds the top salary in Sales. Type:']
    ],
    tips: [
      ['Tip: lock a lookup table with dollar signs before you copy.'],
      ['Tip: check that one number by eye before you send it. Good luck!']
    ]
  });
})();
