/* MISSION CONTENT: Smarter formulas. IFS, LET, CONCAT, TEXTJOIN, COUNTBLANK and NOW.
   The warm-up asks for every skill the timed challenge does. */
(function () {
  'use strict';

  const todayNumber = () => Math.floor(Date.now() / 86400000) + 25569;
  const calc = XQKit.calc;
  // The value alone cannot tell these apart from an easier formula, so the function is asked for by name.
  const using = (name, build) => ctx => { const t = build(ctx); t.targets.forEach(x => { x.uses = [name]; }); return t; };

  const grade = (word, hi, mid) => using('IFS', calc({
    inputs: [['Score', random => random.int(20, 99)]], answer: word, format: 'number',
    formula: c => `IFS(${c.ref(0)}>=${hi},"Gold",${c.ref(0)}>=${mid},"Silver",TRUE,"Bronze")`,
    tries: c => [{ [c.ref(0)]: hi }, { [c.ref(0)]: mid }, { [c.ref(0)]: mid - 1 }, { [c.ref(0)]: hi + 1 }],
    parts: c => [['IFS', 'Several tests in one formula, each with its own answer. The first true test wins.'], [`${c.ref(0)}>=${hi},"Gold"`, 'The highest step first.'], [`${c.ref(0)}>=${mid},"Silver"`, 'Then the next one down.'], ['TRUE,"Bronze"', 'TRUE is the catch-all for everything else.']],
    text: c => `Use IFS on the score in ${c.ref(0)}: "Gold" from ${hi} up, "Silver" from ${mid} up, otherwise "Bronze".`,
    hints: c => ['IFS(test1, answer1, test2, answer2, TRUE, otherwise).', `=IFS(${c.ref(0)}>=${hi},"Gold",${c.ref(0)}>=${mid},"Silver",TRUE,"Bronze")`]
  }));

  const orders = { labels: i => 'Order ' + (i + 1), values: random => [0, 1, 2, 3].map(() => random.int(5, 40) * 10) };

  const withTax = using('LET', calc({
    inputs: [['Tax rate', random => random.pick([0.05, 0.08, 0.1]), 'inputPct']], list: orders, answer: 'Total with tax',
    formula: c => `LET(total,SUM(${c.list.range}),total+total*${c.ref(0)})`,
    tries: c => [{ [c.ref(0)]: 0.5 }, { [c.list.refs[0]]: 1000 }],
    parts: c => [['LET', 'Gives part of a formula a name, so you can use it again.'], ['total', 'The name. Pick one that says what it is.'], [`SUM(${c.list.range})`, 'What total stands for.'], [`total+total*${c.ref(0)}`, 'The last part is the answer: the total plus tax on the total.']],
    text: c => `Use LET: name the sum of the orders total, then show total plus tax at the rate in ${c.ref(0)}.`,
    hints: c => ['LET(name, value, calculation using the name).', `=LET(total,SUM(${c.list.range}),total+total*${c.ref(0)})`]
  }));

  const discount = using('LET', calc({
    inputs: [['Discount over', random => random.int(6, 10) * 100, 'inputMoney'], ['Discount rate', random => random.pick([0.05, 0.1, 0.15]), 'inputPct']], list: orders, answer: 'Bill after discount',
    formula: c => `LET(total,SUM(${c.list.range}),IF(total>${c.ref(0)},total*(1-${c.ref(1)}),total))`,
    tries: c => [{ [c.ref(0)]: 10 }, { [c.ref(0)]: 99999 }, { [c.ref(0)]: 10, [c.ref(1)]: 0.5 }],
    parts: c => [['LET', 'Name the total once.'], [`SUM(${c.list.range})`, 'What total stands for.'], [`IF(total>${c.ref(0)},total*(1-${c.ref(1)}),total)`, 'Over the limit, take the discount off. Otherwise leave it.']],
    text: c => `Use LET to name the order total: total. If it is over ${c.ref(0)}, take off the discount rate in ${c.ref(1)}; otherwise show it as it is.`,
    hints: c => [`Inside LET: IF(total>${c.ref(0)},total*(1-${c.ref(1)}),total).`, `=LET(total,SUM(${c.list.range}),IF(total>${c.ref(0)},total*(1-${c.ref(1)}),total))`]
  }));

  const CODES = ['INV', 'ORD', 'REF', 'JOB'];
  const code = (word, mark) => using('CONCAT', calc({
    inputs: [['Prefix', random => random.pick(CODES)], ['Number', random => random.int(100, 999)]], answer: word, format: 'number',
    formula: c => `CONCAT(${c.ref(0)},"${mark}",${c.ref(1)})`,
    tries: c => [{ [c.ref(0)]: 'ZZ' }, { [c.ref(1)]: 5 }],
    parts: c => [['CONCAT', 'Glues pieces of text together, in order.'], [c.ref(0), 'First the prefix.'], [`"${mark}"`, 'Then the mark between them, in quotes.'], [c.ref(1), 'Then the number.']],
    text: c => `Use CONCAT to join ${c.ref(0)}, then "${mark}", then ${c.ref(1)}.`,
    hints: c => ['CONCAT(first, second, third).', `=CONCAT(${c.ref(0)},"${mark}",${c.ref(1)})`]
  }));

  // A sign-up list with two gaps in it.
  const WHO = ['Ava', 'Ben', 'Carla', 'Dev', 'Elena', 'Farid', 'Grace', 'Hana'];
  const gaps = o => ({ top, random }) => {
    const names = random.shuffle(WHO).slice(0, 6);
    const empty = random.shuffle([1, 2, 3, 4]).slice(0, 2);
    const cells = { ['A' + (top + 1)]: XQKit.label('Sign-ups') };
    const first = top + 2, last = top + 7, range = `A${first}:A${last}`;
    names.forEach((n, i) => { if (!empty.includes(i)) cells['A' + (first + i)] = XQKit.input(n); });
    cells['A' + (last + 1)] = XQKit.label(o.answer);
    const cell = 'B' + (last + 1);
    return {
      cells, place: 'yellow cell ' + cell,
      targets: [{ cell, kind: 'logic', format: 'number', uses: [o.fn], formula: o.formula(range), refs: [`A${first}`, `A${last}`], lock: [],
        tries: [{ ['A' + first]: 'Zed' }, { ['A' + (first + empty[0])]: 'Yan' }], parts: o.parts(range) }],
      text: o.text(range), hints: o.hints(range)
    };
  };
  const joined = mark => gaps({
    answer: 'Everyone in one cell', fn: 'TEXTJOIN',
    formula: r => `TEXTJOIN("${mark}",TRUE,${r})`,
    parts: r => [['TEXTJOIN', 'Joins a whole list, with a mark between the items.'], [`"${mark}"`, 'What goes between the names.'], ['TRUE', 'TRUE means skip the empty boxes.'], [r, 'The list.']],
    text: r => `Join the names in ${r} into one cell with TEXTJOIN. Put "${mark}" between them and skip the empty boxes.`,
    hints: r => ['TEXTJOIN(mark, skip empty?, list).', `=TEXTJOIN("${mark}",TRUE,${r})`]
  });
  const missing = gaps({
    answer: 'Empty places', fn: 'COUNTBLANK',
    formula: r => `COUNTBLANK(${r})`,
    parts: r => [['COUNTBLANK', 'Counts the empty boxes.'], [r, 'Where to look.']],
    text: r => `Count how many boxes in ${r} are still empty.`,
    hints: r => ['COUNTBLANK(list).', `=COUNTBLANK(${r})`]
  });

  const wholeDays = word => using('NOW', calc({
    inputs: [['Deadline', random => todayNumber() + random.int(5, 90), 'inputDate']], answer: word, format: 'number',
    formula: c => `(${c.ref(0)}-NOW())*24`,
    tries: c => [{ [c.ref(0)]: todayNumber() + 200 }],
    parts: c => [[c.ref(0), 'The deadline.'], ['NOW()', 'The date and the time, right now.'], ['*24', 'Dates count in days, so times 24 turns days into hours.']],
    text: c => `How many hours are left from this very moment until ${c.ref(0)}? Use NOW().`,
    hints: c => ['NOW() is today plus the time of day. A day is 24 hours.', `=(${c.ref(0)}-NOW())*24`]
  }));

  XQKit.level({
    id: 'smart', topic: 'Smarter formulas', icon: 'branch', title: 'Say more with one formula',
    exams: ['MO-210', 'MO-211'], objective: 'MO-211 · IFS and LET, CONCAT and TEXTJOIN, COUNTBLANK, NOW',
    fileName: 'Smarter-formulas', heading: 'The front desk sheet', sheet: 'Desk', sheetTitle: 'Front desk',
    colWidths: [26, 16], timeLimit: 720,
    warmTitle: 'Warm-up: seven formulas, no clock',
    story: {
      from: 'Noor, Front desk lead',
      messages: ['My formulas have IFs inside IFs and nobody can read them.', 'I also glue names together by hand, one at a time.', 'Show me the shorter ways.'],
      button: 'Show me the shorter ways.'
    },
    lesson: [
      { title: 'IFS', text: 'IFS takes pairs: a test, then its answer. The first true test wins. End with TRUE and an answer to catch everything else.', formula: '=IFS(B2>=80,"Gold",B2>=50,"Silver",TRUE,"Bronze")' },
      { title: 'LET', text: 'LET names a part of a formula. Write a name, its value, and then the calculation that uses the name.', formula: '=LET(total,SUM(B2:B5),IF(total>500,total*(1-D1),total))' },
      { title: 'CONCAT and TEXTJOIN', text: 'CONCAT glues pieces together. TEXTJOIN joins a whole list with a mark between the items, and can skip empty boxes.', formula: '=TEXTJOIN(", ",TRUE,A2:A9)' },
      { title: 'COUNTBLANK and NOW', text: 'COUNTBLANK counts empty boxes. NOW() is the date and time, so (deadline - NOW())*24 is the hours left. IFS, CONCAT and TEXTJOIN need Excel 2019 or Microsoft 365. LET needs 2021 or Microsoft 365.', formula: '=COUNTBLANK(A2:A9)' }
    ],
    guided: [
      ['Gold, silver or bronze', grade('Medal', 80, 50)], ['Total with tax', withTax], ['Build a code', code('Order code', '-')],
      ['Everyone in one line', joined(', ')], ['How many gaps', missing], ['Hours from right now', wholeDays('Hours left')],
      ['Discount with a name', discount]
    ],
    challenge: [
      ['Member level', grade('Level', 70, 40)], ['The bill', discount], ['Ticket code', code('Ticket', '/')],
      ['The guest list', joined(' & ')], ['Empty seats', missing], ['Countdown', wholeDays('Hours to go')]
    ],
    reactions: {
      win: 'Noor: "I can read every formula in one go. Even the new starter understands it."',
      late: 'Noor: "All correct, but the guests were already in. Quicker next time!"',
      fail: 'Noor: "One of these is off. Check which function the task asked for."'
    }
  });

  XQKit.tour('smart', {
    title: 'Say more with one formula', cols: [['A', 150], ['B', 220]], rows: [1, 2, 3, 4],
    cells: { A1: 'Score', B1: '85', A2: 'Medal', B2: '=IFS(B1>=80,"Gold",TRUE,"Other")', A3: 'Code', B3: '=CONCAT("INV","-",204)' },
    yellow: ['B2', 'B3'],
    say: [
      ['IFS checks tests one after another and stops at the first true one.', ['B2']],
      ['CONCAT glues pieces together. TEXTJOIN does it for a whole list.', ['B3']],
      ['LET lets you name a part, such as a total, and use the name again. The lesson cards show each one.'],
      ['COUNTBLANK counts gaps, and NOW gives the date and time.']
    ],
    practice: {
      cols: [['A', 80], ['B', 60], ['C', 60], ['D', 30], ['E', 230]], rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      cells: { A1: 'Score', B1: 85, C1: 'Ava', E1: 'Answer', C3: 'Ben', A3: 'Orders', B3: 200, B4: 150, B5: 300, A7: 'Limit', B7: 500, A8: 'Discount', B8: 0.1, A12: 'Deadline', B12: 'in 3 days' }
    },
    build: [
      ['E2', '=IFS(B1>=80,"Gold",B1>=50,"Silver",TRUE,"Bronze")', 'Gold', 'IFS takes test and answer pairs, highest first. TRUE catches everything else. Type:'],
      ['E3', '=LET(total,SUM(B3:B5),IF(total>B7,total*(1-B8),total))', 585, 'LET names the sum once, total, then uses the name three times. Type:'],
      ['E4', '=CONCAT("INV","-",B1)', 'INV-85', 'CONCAT glues the pieces in order. Type:'],
      ['E5', '=TEXTJOIN(", ",TRUE,C1:C3)', 'Ava, Ben', 'TEXTJOIN joins a list and TRUE skips the empty box. Type:'],
      ['E6', '=COUNTBLANK(C1:C3)', 1, 'COUNTBLANK counts the empty boxes. Type:'],
      ['E7', '=(B12-NOW())*24', 60, 'B12 holds a date 3 days away. NOW is this moment, and times 24 turns days into hours. Your number will differ, and it shrinks as time passes. Type:']
    ],
    tips: [
      ['Tip: in IFS put the highest step first.', ['B2']],
      ['Tip: the mark in TEXTJOIN goes in quotes. Good luck!']
    ]
  });
})();
