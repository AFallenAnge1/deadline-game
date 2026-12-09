/* MISSION CONTENT: Locking with $. All words, numbers and tasks live here. */
(function () {
  'use strict';

  const PEOPLE = ['Ava', 'Ben', 'Carla', 'Diego', 'Elena', 'Farid', 'Grace', 'Hugo'];
  const DAYS = ['Friday', 'Saturday', 'Sunday'];
  const GOODS = ['Hot cups', 'Cold cups', 'Lids', 'Napkins', 'Straws', 'Sleeves'];

  const label = v => ({ v, s: 'label' });
  const input = (v, s = 'input') => ({ v, s });
  const L = n => XQFormula.numToCol(n);
  const distinct = (random, count, lo, hi) => random.shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, count);

  // One number that every row uses, then a list below it: the formula is copied DOWN.
  const down = o => ({ top, random }) => {
    const one = 'B' + (top + 1), head = top + 2, first = top + 3, last = first + o.count - 1;
    const cells = {
      ['A' + (top + 1)]: label(o.oneName), [one]: input(o.one(random), o.oneStyle || 'inputMoney'),
      ['A' + head]: label(o.heads[0]), ['B' + head]: label(o.heads[1]), ['C' + head]: label(o.heads[2])
    };
    const names = o.names(random), values = o.values(random, cells[one].v);
    const targets = names.map((name, i) => {
      const r = first + i;
      cells['A' + r] = input(name);
      cells['B' + r] = input(values[i], o.listStyle || 'input');
      return { cell: 'C' + r, kind: o.kind, refs: ['B' + r, one], formula: `B${r}${o.sign}$B$${top + 1}`, lock: [{ ref: one, row: true }], format: o.format };
    });
    return {
      cells, targets, place: `yellow cells C${first}:C${last}`,
      text: `${o.text(one)} Write ONE formula in C${first}, then copy it down to C${last}.`,
      steps: o.steps && o.steps(first, last, one),
      hints: [`${one} is used by every row, so it must not move.`, `Put $ signs on ${one}: press F4 right after you click it.`, `C${first} should be =B${first}${o.sign}$B$${top + 1}. Then drag it down.`]
    };
  };

  // One number that every column uses: the formula is copied ACROSS.
  const across = o => ({ top, random }) => {
    const one = 'B' + (top + 1), head = top + 2, row = top + 3, answer = top + 4;
    const cells = {
      ['A' + (top + 1)]: label(o.oneName), [one]: input(o.one(random), 'inputMoney'),
      ['A' + head]: label('Day'), ['A' + row]: label(o.rowName), ['A' + answer]: label(o.answerName)
    };
    const values = distinct(random, 3, o.range[0], o.range[1]);
    const targets = DAYS.map((day, i) => {
      const c = L(i + 2);
      cells[c + head] = label(day);
      cells[c + row] = input(values[i], o.rowStyle || 'input');
      return { cell: c + answer, kind: o.kind, refs: [c + row, one], formula: `${c}${row}${o.sign}$B$${top + 1}`, lock: [{ ref: one, col: true }] };
    });
    return {
      cells, targets, place: `yellow cells B${answer}:D${answer}`,
      text: `${o.text(one)} Write ONE formula in B${answer}, then copy it across to D${answer}.`,
      steps: o.steps && o.steps(row, answer, one),
      hints: [`Copying sideways changes the letter. ${one} must not move.`, `Put $ signs on ${one}: press F4 right after you click it.`, `B${answer} should be =B${row}${o.sign}$B$${top + 1}. Then drag it right.`]
    };
  };

  // Prices down the side, amounts across the top: one formula fills the whole block.
  const grid = guided => ({ top, random }) => {
    const head = top + 1, first = top + 2, last = top + 4;
    const cells = { ['A' + head]: label('Price / how many') };
    const counts = distinct(random, 3, 2, 12).sort((a, b) => a - b);
    const prices = distinct(random, 3, 2, 9);
    counts.forEach((n, i) => { cells[L(i + 2) + head] = input(n); });
    const targets = [];
    prices.forEach((price, j) => {
      const r = first + j;
      cells['A' + r] = input(price, 'inputMoney');
      counts.forEach((_, i) => {
        const c = L(i + 2);
        targets.push({ cell: c + r, kind: 'multiply', refs: ['A' + r, c + head], formula: `$A${r}*${c}$${head}`, lock: [{ ref: 'A' + r, col: true }, { ref: c + head, row: true }] });
      });
    });
    return {
      cells, targets, place: `yellow cells B${first}:D${last}`,
      text: `Fill the price chart: each price times each amount. Write ONE formula in B${first}, copy it down to B${last}, then copy those across to column D.`,
      steps: guided ? [`Click B${first} and type =`, `Click A${first}, then press [[F4]] three times to get $A${first}.`, `Type [[*]], click B${head}, then press [[F4]] twice to get B$${head}.`, 'Press [[Enter]].', `Drag the tiny square of B${first} down to B${last}.`, 'Then drag the square to the right, to column D.'] : undefined,
      hints: [`The price is always in column A. The amount is always in row ${head}.`, `Lock only half of each: $ before the A, and $ before the ${head}.`, `B${first} should be =$A${first}*B$${head}. Copy it down, then across.`]
    };
  };

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'references',
    topic: 'Locking with $',
    icon: 'lock',
    title: 'Payday is broken',
    exams: ['MO-210'],
    objective: 'MO-210 · Relative, absolute and mixed references',
    checker: 'basics',
    fileName: 'Locking-Payroll',
    note: 'Fill the yellow cells. Write one formula, lock what must not move with $, and copy it. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Priya, Payroll',
      messages: [
        'I copied one formula down the pay sheet and everyone below the first row came out wrong.',
        'The pay rate is right there in one cell. The copies keep wandering away from it.',
        'Teach that cell to stay put, please. Payday is today.'
      ],
      button: 'Show me how to pin it down.'
    },

    lesson: [
      { title: 'Copies move', text: 'When you copy a formula down one row, every cell name in it moves down one row too. Usually that is what you want.', example: '=B7*C7   becomes   =B8*C8' },
      { title: '$ means stay', text: 'A $ in front of the letter or the number glues that part in place.', formula: '$B$5 never moves', example: '=B7*$B$5   becomes   =B8*$B$5' },
      { title: 'F4 does the typing', text: 'Right after clicking a cell in a formula, press F4. Each press changes which part is locked. On some laptops, hold Fn too.', formula: 'B5  →  $B$5  →  B$5  →  $B5' },
      { title: 'Lock just half', text: 'In a price chart, the price stays in one column and the amount stays in one row.', example: '=$A26*B$25' }
    ],

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: four small jobs, no clock',
      colWidths: [22, 14, 14, 14],
      tasks: [
        {
          id: 'g1', title: 'Pin the pay rate', demo: 'lock',
          build: down({
            count: 3, oneName: 'Pay per hour', one: r => r.int(14, 22), heads: ['Name', 'Hours', 'Pay'], kind: 'multiply', sign: '*',
            names: r => r.shuffle(PEOPLE).slice(0, 3), values: r => distinct(r, 3, 12, 40),
            text: one => `Pay is hours times the rate in ${one}.`,
            steps: (first, last, one) => [`Click C${first} and type =`, `Click B${first}, then type [[*]].`, `Click ${one} and press [[F4]] once.`, 'Press [[Enter]].', `Drag the tiny square of C${first} down to C${last}.`]
          })
        },
        {
          id: 'g2', title: 'Add the delivery fee', demo: 'f4',
          build: down({
            count: 3, oneName: 'Delivery fee', one: r => r.int(3, 9), heads: ['Order', 'Food', 'Total'], kind: 'add', sign: '+', listStyle: 'inputMoney',
            names: () => ['Order 1', 'Order 2', 'Order 3'], values: r => distinct(r, 3, 18, 60),
            text: one => `Each total is the food plus the one fee in ${one}.`,
            steps: (first, last, one) => [`Click C${first} and type =`, `Click B${first}, then type +`, `Click ${one} and press [[F4]] once.`, 'Press [[Enter]].', `Drag the tiny square of C${first} down to C${last}.`]
          })
        },
        {
          id: 'g3', title: 'Copy it sideways', demo: 'across',
          build: across({
            oneName: 'Price per ticket', one: r => r.int(6, 15), rowName: 'Tickets sold', answerName: 'Money made', range: [20, 90], kind: 'multiply', sign: '*',
            text: one => `Money made is tickets sold times the price in ${one}.`,
            steps: (row, answer, one) => [`Click B${answer} and type =`, `Click B${row}, then type [[*]].`, `Click ${one} and press [[F4]] once.`, 'Press [[Enter]].', `Drag the tiny square of B${answer} right to D${answer}.`]
          })
        },
        { id: 'g4', title: 'One formula, whole chart', demo: 'grid', build: grid(true) }
      ]
    },

    challenge: {
      timeLimit: 600,
      heading: 'Fix payroll',
      sheetName: 'Payroll',
      sheetTitle: 'Payroll: due today',
      colWidths: [22, 14, 14, 14],
      tasks: [
        {
          id: 'c1', title: 'Bonus per sale',
          build: down({
            count: 5, oneName: 'Bonus per sale', one: r => r.int(4, 12), heads: ['Name', 'Sales', 'Bonus'], kind: 'multiply', sign: '*',
            names: r => r.shuffle(PEOPLE).slice(0, 5), values: r => distinct(r, 5, 6, 48),
            text: one => `Each bonus is the number of sales times ${one}.`
          })
        },
        {
          id: 'c2', title: 'Boxes to order',
          build: down({
            count: 4, oneName: 'Items per box', one: r => r.pick([12, 20, 24, 50]), oneStyle: 'input', heads: ['Supply', 'Needed', 'Boxes'], kind: 'divide', sign: '/', format: 'number',
            names: r => r.shuffle(GOODS).slice(0, 4), values: (r, per) => distinct(r, 4, 2, 15).map(n => n * per),
            text: one => `Boxes is the amount needed divided by ${one}.`
          })
        },
        {
          id: 'c3', title: 'After the booth fee',
          build: across({
            oneName: 'Booth fee', one: r => r.int(40, 90), rowName: 'Sales', rowStyle: 'inputMoney', answerName: 'After the fee', range: [200, 700], kind: 'left', sign: '-',
            text: one => `The same fee in ${one} comes out of every day's sales.`
          })
        },
        { id: 'c4', title: 'The price chart', build: grid(false) }
      ]
    },

    reactions: {
      win: 'Priya: "Everyone got paid the right amount. You pinned it perfectly."',
      late: 'Priya: "All correct! Payday ran a little late, but nobody got shorted."',
      fail: 'Priya: "Something is still wandering. Fix these and send it again."'
    }
  });
})();
