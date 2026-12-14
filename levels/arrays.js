/* MISSION CONTENT: Lists that build themselves. FILTER, SORT, SORTBY, UNIQUE, SEQUENCE and RANDARRAY:
   one formula that fills several cells. The warm-up asks for every skill the timed challenge does. */
(function () {
  'use strict';

  const L = XQKit.label, I = XQKit.input;
  const NAMES = ['Ava', 'Ben', 'Carla', 'Dev', 'Elena', 'Farid', 'Grace', 'Hana'];
  const REGIONS = ['North', 'South', 'East', 'West'];

  // Six people with a region and a sales amount. Amounts never tie, so there is only one right order.
  function people(random) {
    const names = random.shuffle(NAMES).slice(0, 6);
    const amounts = random.shuffle([120, 180, 240, 310, 370, 450, 520, 610]).slice(0, 6);
    const regions = random.shuffle(['North', 'North', 'South', 'South', 'East', random.pick(REGIONS)]);
    return names.map((n, i) => [n, regions[i], amounts[i]]);
  }

  /* o = { inputs?: (random, data) => [[label, value, style]], data?: false, answer, spill: [rows, cols], format?,
           random?, fn, formula(c), refs(c), tries?(c), parts(c), text(c), hints(c) }
     c = { a, b, c: the name, region and amount ranges, ref(i), first, last, data, val(i) } */
  const job = o => ({ top, random }) => {
    const cells = {};
    const data = people(random);
    const inputs = o.inputs ? o.inputs(random, data) : [];
    inputs.forEach(([name, v, style], i) => { cells['A' + (top + 1 + i)] = L(name); cells['B' + (top + 1 + i)] = I(v, style); });
    let at = top + 1 + inputs.length;
    const first = at + 1, last = at + data.length;
    if (o.data !== false) {
      ['Name', 'Region', 'Sales'].forEach((h, i) => { cells['ABC'[i] + at] = L(h); });
      data.forEach((row, r) => row.forEach((v, i) => { cells['ABC'[i] + (first + r)] = I(v, i === 2 ? 'inputMoney' : 'input'); }));
      at = last + 1;
    }
    cells['A' + at] = L(o.answer);
    const cell = 'B' + at;
    const col = l => `${l}${first}:${l}${last}`;
    const c = { a: col('A'), b: col('B'), c: col('C'), first, last, data, ref: i => 'B' + (top + 1 + i), val: i => inputs[i][1] };
    return {
      cells, place: 'yellow cells from ' + cell,
      targets: [{
        cell, kind: 'logic', spill: o.spill, random: o.random, format: o.format, uses: [o.fn],
        formula: o.formula(c), refs: o.refs(c), lock: [], tries: o.tries ? o.tries(c) : [], parts: o.parts(c)
      }],
      text: o.text(c) + ` Write one formula in ${cell} only: Excel fills the cells under it by itself.`,
      hints: o.hints(c)
    };
  };

  const ends = (c, l) => [l + c.first, l + c.last];
  // Changing one region makes a typed list, or a list that stops short, give itself away.
  const newRegion = c => [{ ['B' + c.first]: 'Central' }, { ['B' + c.last]: 'Central' }];
  const newSales = c => [{ ['C' + c.first]: 9000 }, { ['C' + c.last]: 1 }];

  const regionsOnce = job({
    answer: 'Each region once', spill: [6, 1], fn: 'UNIQUE', format: 'number',
    formula: c => `UNIQUE(${c.b})`, refs: c => ends(c, 'B'), tries: newRegion,
    parts: c => [['UNIQUE', 'Gives every value one time, without the repeats.'], [c.b, 'The Region column, with its repeats.']],
    text: c => `List each region in ${c.b} one time.`,
    hints: c => ['UNIQUE takes one list and removes the repeats.', `=UNIQUE(${c.b})`]
  });

  const biggestSales = job({
    answer: 'Sales, biggest first', spill: [6, 1], fn: 'SORT',
    formula: c => `SORT(${c.c},1,-1)`, refs: c => ends(c, 'C'), tries: newSales,
    parts: c => [['SORT', 'Gives a sorted copy. The original list does not move.'], [c.c, 'The list to sort.'], ['1', 'Sort by the first column of that list.'], ['-1', '-1 means biggest first. 1 means smallest first.']],
    text: c => `Show the sales in ${c.c} from biggest to smallest, using SORT.`,
    hints: c => ['SORT(list, column, order). Order -1 is biggest first.', `=SORT(${c.c},1,-1)`]
  });

  const namesAZ = job({
    answer: 'Names, A to Z', spill: [6, 1], fn: 'SORT', format: 'number',
    formula: c => `SORT(${c.a})`, refs: c => ends(c, 'A'), tries: c => [{ ['A' + c.first]: 'Zed' }, { ['A' + c.last]: 'Abe' }],
    parts: c => [['SORT', 'With nothing else, SORT puts words A to Z and numbers smallest first.'], [c.a, 'The names.']],
    text: c => `Show the names in ${c.a} in A to Z order, using SORT.`,
    hints: c => ['SORT with only a list sorts A to Z.', `=SORT(${c.a})`]
  });

  const oneRegion = job({
    inputs: (random, data) => [['Show this region', random.pick(data)[1], 'input']],
    answer: 'Names in that region', spill: [6, 1], fn: 'FILTER', format: 'number',
    formula: c => `FILTER(${c.a},${c.b}=${c.ref(0)})`, refs: c => [...ends(c, 'A'), ...ends(c, 'B'), c.ref(0)],
    tries: c => [{ [c.ref(0)]: 'North' }, { [c.ref(0)]: 'South' }, { ['B' + c.last]: c.val(0) }],
    parts: c => [['FILTER', 'Keeps only the rows that pass a test.'], [c.a, 'What to show: the names.'], [`${c.b}=${c.ref(0)}`, 'The test, row by row: is this region the one asked for?']],
    text: c => `Show the names of everyone in the region typed in ${c.ref(0)}, using FILTER.`,
    hints: c => ['FILTER(what to show, test).', `The test is ${c.b}=${c.ref(0)}.`, `=FILTER(${c.a},${c.b}=${c.ref(0)})`]
  });

  const overLimit = job({
    inputs: (random, data) => [['Sales over', data.map(r => r[2]).sort((x, y) => x - y)[2], 'inputMoney']],
    answer: 'Sales over that', spill: [6, 1], fn: 'FILTER',
    formula: c => `FILTER(${c.c},${c.c}>${c.ref(0)})`, refs: c => [...ends(c, 'C'), c.ref(0)],
    tries: c => [{ [c.ref(0)]: 100 }, { ['C' + c.first]: 9000 }, { ['C' + c.last]: 9000 }],
    parts: c => [['FILTER', 'Keeps only the values that pass a test.'], [c.c, 'What to show: the sales.'], [`${c.c}>${c.ref(0)}`, 'The test: is this sale bigger than the limit?']],
    text: c => `Show only the sales bigger than the number in ${c.ref(0)}, using FILTER.`,
    hints: c => ['FILTER(what to show, test).', `The test is ${c.c}>${c.ref(0)}.`, `=FILTER(${c.c},${c.c}>${c.ref(0)})`]
  });

  const byList = (way, answer, words) => job({
    answer, spill: [6, 1], fn: 'SORTBY', format: 'number',
    formula: c => `SORTBY(${c.a},${c.c},${way})`, refs: c => [...ends(c, 'A'), ...ends(c, 'C')], tries: newSales,
    parts: c => [['SORTBY', 'Sorts one list by the values in another.'], [c.a, 'What to show: the names.'], [c.c, 'What to sort by: their sales.'], [String(way), way < 0 ? '-1 means biggest first.' : '1 means smallest first.']],
    text: c => `Show the names, ${words} sales first, using SORTBY with the sales in ${c.c}.`,
    hints: c => ['SORTBY(what to show, what to sort by, order). -1 is biggest first, 1 is smallest first.', `=SORTBY(${c.a},${c.c},${way})`]
  });

  const tickets = step => job({
    data: false,
    inputs: random => [['How many tickets', random.int(4, 6), 'input'], ['First number', random.int(10, 40) * 10, 'input']].concat(step ? [['Step', random.pick([5, 10, 20]), 'input']] : []),
    answer: 'Ticket numbers', spill: [8, 1], fn: 'SEQUENCE', format: 'number',
    formula: c => `SEQUENCE(${c.ref(0)},1,${c.ref(1)}${step ? ',' + c.ref(2) : ''})`,
    refs: c => [c.ref(0), c.ref(1)].concat(step ? [c.ref(2)] : []),
    tries: c => [{ [c.ref(0)]: 3 }, { [c.ref(1)]: 7 }].concat(step ? [{ [c.ref(2)]: 3 }] : []),
    parts: c => [['SEQUENCE', 'Makes a run of numbers.'], [c.ref(0), 'How many rows.'], ['1', 'How many columns.'], [c.ref(1), 'Where to start.']].concat(step ? [[c.ref(2), 'How much to add each time.']] : []),
    text: c => `Number the tickets with SEQUENCE: ${c.ref(0)} rows, 1 column, starting at ${c.ref(1)}${step ? `, going up by ${c.ref(2)}` : ''}.`,
    hints: c => ['SEQUENCE(rows, columns, start, step).', `=SEQUENCE(${c.ref(0)},1,${c.ref(1)}${step ? ',' + c.ref(2) : ''})`]
  });

  const draw = (count, min, max) => job({
    data: false, answer: 'Lucky numbers', spill: [count, 1], fn: 'RANDARRAY', format: 'number', random: { min, max },
    formula: () => `RANDARRAY(${count},1,${min},${max},TRUE)`, refs: () => [],
    parts: () => [['RANDARRAY', 'Fills a block with random numbers.'], [String(count), 'How many rows.'], ['1', 'One column.'], [String(min), 'The smallest number allowed.'], [String(max), 'The biggest number allowed.'], ['TRUE', 'TRUE means whole numbers only.']],
    text: () => `Draw ${count} random whole numbers from ${min} to ${max}, in one column, with RANDARRAY.`,
    hints: () => ['RANDARRAY(rows, columns, smallest, biggest, whole numbers?).', `=RANDARRAY(${count},1,${min},${max},TRUE)`]
  });

  XQKit.level({
    id: 'arrays', topic: 'Lists that fill themselves', icon: 'table', title: 'One formula, a whole list',
    exams: ['MO-211'], objective: 'MO-211 · FILTER, SORT, SORTBY, UNIQUE, SEQUENCE and RANDARRAY',
    fileName: 'Dynamic-lists', heading: 'Lists on demand', sheet: 'Lists', sheetTitle: 'Sales lists',
    colWidths: [24, 14, 14], timeLimit: 720,
    warmTitle: 'Warm-up: nine lists, no clock',
    story: {
      from: 'Ines, Sales coordinator',
      messages: ['Every Monday I copy, sort and delete rows to make the same lists by hand.', 'Then one sale changes and I start again.', 'I need lists that build and update themselves.'],
      button: 'Show me formulas that fill a list.'
    },
    lesson: [
      { title: 'One formula, many cells', text: 'Some formulas answer with a whole list. Write it in one cell and Excel fills the cells under it. This is called spilling. If something is in the way you see #SPILL!. These list formulas need Microsoft 365 or Excel 2021 or newer.' },
      { title: 'UNIQUE and SORT', text: 'UNIQUE gives each value once. SORT(list, column, order) gives a sorted copy: 1 is smallest or A to Z, -1 is biggest first.', formula: '=SORT(C2:C7,1,-1)' },
      { title: 'FILTER and SORTBY', text: 'FILTER(what to show, test) keeps the rows that pass. SORTBY(what to show, what to sort by, order) sorts one list by another.', formula: '=FILTER(A2:A7,B2:B7="North")' },
      { title: 'SEQUENCE and RANDARRAY', text: 'SEQUENCE(rows, columns, start, step) makes a run of numbers. RANDARRAY(rows, columns, smallest, biggest, TRUE) makes random whole numbers, and draws new ones every time Excel recalculates.', formula: '=SEQUENCE(5,1,100,10)' }
    ],
    guided: [
      ['Each region once', regionsOnce], ['Biggest sales first', biggestSales], ['One region only', oneRegion],
      ['Names by their sales', byList(-1, 'Names, biggest sales first', 'biggest')], ['Ticket numbers', tickets(false)], ['A lucky draw', draw(5, 1, 100)],
      ['Tickets in steps', tickets(true)], ['Names A to Z', namesAZ], ['Big sales only', overLimit]
    ],
    challenge: [
      ['Names in order', namesAZ], ['Sales worth a call', overLimit], ['Who needs help first', byList(1, 'Names, smallest sales first', 'smallest')],
      ['Regions for the report', regionsOnce], ['Seat numbers', tickets(true)], ['Raffle numbers', draw(4, 10, 20)]
    ],
    reactions: {
      win: 'Ines: "One sale changed and every list fixed itself. My Mondays are mine again."',
      late: 'Ines: "All correct, but the meeting already had the old list. Faster next time!"',
      fail: 'Ines: "One list is off. Check which column you pointed at."'
    }
  });

  XQKit.tour('arrays', {
    title: 'One formula, a whole list', cols: [['A', 110], ['B', 100], ['C', 100]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Name', B1: 'Region', C1: 'Sorted', A2: 'Ben', B2: 'North', A3: 'Ava', B3: 'South', A4: 'Carla', B4: 'North', C2: '=SORT(A2:A4)', C3: 'Ben', C4: 'Carla' },
    say: [
      ['I typed one formula in C2. Excel filled C3 and C4 by itself. That is called spilling.', ['C2', 'C3', 'C4']],
      ['UNIQUE, SORT, FILTER and SORTBY all work this way, and they update when the list changes.', ['C2']],
      ['Keep the cells below empty. If something is in the way, you see #SPILL!.'],
      ['SEQUENCE and RANDARRAY make numbers from nothing: tell them how many rows and columns you want.']
    ],
    practice: {
      cols: [['A', 80], ['B', 80], ['C', 70], ['D', 30], ['E', 220]], rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
      cells: { A1: 'Name', B1: 'Region', C1: 'Sales', E1: 'Answer', A2: 'Ben', B2: 'North', C2: 120, A3: 'Ava', B3: 'South', C3: 300, A4: 'Carla', B4: 'North', C4: 200 }
    },
    build: [
      ['E2', '=UNIQUE(B2:B4)', { E2: 'North', E3: 'South' }, 'One formula, and the list spills down by itself. UNIQUE gives each region once. Type:'],
      ['E5', '=SORT(C2:C4,1,-1)', { E5: 300, E6: 200, E7: 120 }, 'SORT with -1 puts the biggest first. Type:'],
      ['E9', '=FILTER(A2:A4,B2:B4="North")', { E9: 'Ben', E10: 'Carla' }, 'FILTER takes what to show, then the test. Type:'],
      ['E12', '=SORTBY(A2:A4,C2:C4,-1)', { E12: 'Ava', E13: 'Carla', E14: 'Ben' }, 'SORTBY shows the names in the order of their sales. Type:'],
      ['E16', '=SEQUENCE(3,1,100,10)', { E16: 100, E17: 110, E18: 120 }, 'SEQUENCE: 3 rows, 1 column, start at 100, step 10. Type:']
    ],
    tips: [
      ['Tip: write the formula in the top cell only. Do not copy it down.', ['C2']],
      ['Tip: in FILTER, the test must be the same height as the list you show. Good luck!']
    ]
  });
})();
