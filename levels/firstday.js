/* MISSION CONTENT: First day in Excel. All words, numbers and tasks live here. */
(function () {
  'use strict';

  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const FOOD = ['Sandwiches', 'Salads', 'Soups', 'Juices', 'Cookies', 'Wraps', 'Fruit cups'];

  const label = v => ({ v, s: 'label' });
  const input = (v, s = 'input') => ({ v, s });
  const money = random => input(random.int(40, 400) + random.pick([0, 0.25, 0.5, 0.75]), 'inputMoney');

  // A column of amounts with labels beside them, from row `from` down.
  const amounts = (cells, names, from, random) => names.map((name, i) => {
    cells['A' + (from + i)] = label(name);
    cells['B' + (from + i)] = money(random);
    return 'B' + (from + i);
  });

  // "Price times how many" for a few items, one formula copied down.
  const lineTotals = count => ({ top, random }) => {
    const head = top + 1, first = top + 2, last = top + 1 + count;
    const cells = { ['A' + head]: label('Item'), ['B' + head]: label('Price'), ['C' + head]: label('How many'), ['D' + head]: label('Cost') };
    const targets = random.shuffle(FOOD).slice(0, count).map((item, i) => {
      const r = first + i;
      cells['A' + r] = input(item);
      cells['B' + r] = input(random.int(3, 9) + random.pick([0, 0.25, 0.5, 0.75]), 'inputMoney');
      cells['C' + r] = input(random.int(3, 12));
      return { cell: 'D' + r, kind: 'multiply', refs: ['B' + r, 'C' + r] };
    });
    return {
      cells, targets, place: `yellow cells D${first}:D${last}`,
      text: `Work out what each item costs: price times how many. Write ONE formula in D${first}, then copy it down to D${last}.`,
      steps: [`Click the yellow cell D${first}.`, `Type = then click B${first}.`, `Type [[*]] then click C${first}.`, 'Press [[Enter]].', `Click D${first} again. Hold the tiny square in its corner and drag down to D${last}.`],
      hints: ['In Excel, "times" is the star: *', `In D${first}: the price cell, then *, then the how-many cell.`, `D${first} should be =B${first}*C${first}. Then drag it down.`]
    };
  };

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'firstday',
    topic: 'First day in Excel',
    icon: 'start',
    title: 'Lunch gets ordered in 10 minutes',
    exams: ['MO-210'],
    objective: 'MO-210 · Auto Fill, relative references, SUM() and AVERAGE()',
    checker: 'basics',
    fileName: 'FirstDay-Lunch',
    note: 'Fill the yellow cells. In formulas, click cells instead of typing numbers. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Sam, Office Manager',
      messages: [
        'Welcome! First day? Great timing.',
        'The whole office is getting lunch, and the order sheet is blank where the totals should be.',
        'Never used Excel? Perfect. Pip will show you around.'
      ],
      button: 'Show me around.'
    },

    lesson: [
      { title: 'Every box has a name', text: 'A spreadsheet is a grid of boxes called cells. A cell\'s name is its column letter, then its row number: B5. Type into a cell and press Enter to keep it.' },
      { title: 'Formulas start with =', text: 'The equals sign tells Excel to work something out. Click cells to use their numbers, so the answer updates when they change.', formula: '+ add     - take away     * times     / divide', example: '=B8+B9' },
      { title: 'Let Excel do the long ones', text: 'SUM adds a whole list. AVERAGE gives the mean: the total divided by how many there are. (MEDIAN gives the middle one.) B13:B17 means "from B13 to B17".', formula: '=SUM(B13:B17)        =AVERAGE(B13:B17)' },
      { title: 'Write once, copy down', text: 'Drag the tiny square in a cell\'s corner to copy its formula. The cell names move with it, one row at a time.', example: '=B22*C22   becomes   =B23*C23' }
    ],

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: four small jobs, no clock',
      colWidths: [22, 14, 14, 14],
      tasks: [
        {
          id: 'g1', title: 'Type it in', demo: 'type',
          build: ({ top, random }) => {
            const n = random.int(13, 48), cell = 'B' + (top + 1);
            return {
              cells: { ['A' + (top + 1)]: label('Apples in the box') },
              targets: [{ cell, kind: 'type', value: n, format: 'number' }],
              place: 'yellow cell ' + cell,
              text: `The box holds ${n} apples. Put that number in the yellow cell ${cell}.`,
              steps: [`Click the yellow cell ${cell}.`, `Type ${n}`, 'Press [[Enter]].'],
              hints: [`${cell} means column ${cell[0]}, row ${top + 1}.`, `Click ${cell}, type ${n}, then press Enter.`]
            };
          }
        },
        {
          id: 'g2', title: 'Your first formula', demo: 'add',
          build: ({ top, random }) => {
            const cells = {};
            const refs = amounts(cells, ['Morning sales', 'Afternoon sales'], top + 1, random);
            const cell = 'B' + (top + 3);
            cells['A' + (top + 3)] = label('Whole day');
            return {
              cells, targets: [{ cell, kind: 'add', refs }], place: 'yellow cell ' + cell,
              text: `Make ${cell} add the morning and afternoon sales. Point at the cells; don't type the numbers.`,
              steps: [`Click the yellow cell ${cell}.`, 'Type =', `Click ${refs[0]}.`, 'Type +', `Click ${refs[1]} and press [[Enter]].`],
              hints: ['Every formula starts with =.', `You need ${refs[0]}, a plus sign, and ${refs[1]}.`, `=${refs[0]}+${refs[1]}`]
            };
          }
        },
        {
          id: 'g3', title: 'SUM a list', demo: 'sum',
          build: ({ top, random }) => {
            const cells = {};
            const refs = amounts(cells, DAYS, top + 1, random);
            const cell = 'B' + (top + 6), range = `${refs[0]}:${refs[4]}`;
            cells['A' + (top + 6)] = label('Week total');
            return {
              cells, targets: [{ cell, kind: 'sum', refs, range }], place: 'yellow cell ' + cell,
              text: `Add up the whole week in ${cell} with SUM.`,
              steps: [`Click the yellow cell ${cell}.`, 'Type =SUM(', `Drag from ${refs[0]} down to ${refs[4]}.`, 'Type ) and press [[Enter]].'],
              hints: ['SUM adds a whole list at once.', `The list runs from ${refs[0]} to ${refs[4]}.`, `=SUM(${range})`]
            };
          }
        },
        { id: 'g4', title: 'Times, then copy down', demo: 'copy', build: lineTotals(3) }
      ]
    },

    challenge: {
      timeLimit: 600,
      heading: 'Send the lunch order',
      sheetName: 'Lunch Order',
      sheetTitle: 'Lunch Order: due at noon',
      colWidths: [22, 14, 14, 14],
      tasks: [
        { id: 'c1', title: 'Cost of each item', build: lineTotals(5) },
        {
          id: 'c2', title: 'The week\'s snack money',
          build: ({ top, random }) => {
            const cells = {};
            const refs = amounts(cells, DAYS, top + 1, random);
            const cell = 'B' + (top + 6), range = `${refs[0]}:${refs[4]}`;
            cells['A' + (top + 6)] = label('Week total');
            return {
              cells, targets: [{ cell, kind: 'sum', refs, range }], place: 'yellow cell ' + cell,
              text: `Total the five days in ${cell}.`,
              hints: ['One function adds a whole list.', `The list is ${range}.`, `=SUM(${range})`]
            };
          }
        },
        {
          id: 'c3', title: 'A typical day',
          build: ({ top, random }) => {
            const cells = {};
            const refs = amounts(cells, DAYS, top + 1, random);
            const cell = 'B' + (top + 6), range = `${refs[0]}:${refs[4]}`;
            cells['A' + (top + 6)] = label('Average day');
            return {
              cells, targets: [{ cell, kind: 'average', refs, range }], place: 'yellow cell ' + cell,
              text: `Sam wants to know what a typical day costs. Put the average of the five days in ${cell}.`,
              hints: ['Typical means average. There is a function with that name.', 'It works just like SUM, with a different word.', `=AVERAGE(${range})`]
            };
          }
        },
        {
          id: 'c4', title: 'What is left?',
          build: ({ top, random }) => {
            const cells = { ['A' + (top + 1)]: label('Lunch budget'), ['B' + (top + 1)]: input(random.int(1500, 2400), 'inputMoney') };
            const bills = amounts(cells, ['Bakery bill', 'Deli bill', 'Drinks bill'], top + 2, random);
            const budget = 'B' + (top + 1), cell = 'B' + (top + 5);
            cells['A' + (top + 5)] = label('Money left');
            return {
              cells, targets: [{ cell, kind: 'left', refs: [budget, ...bills] }], place: 'yellow cell ' + cell,
              text: `Show how much of the budget is left in ${cell} after all three bills.`,
              hints: ['Start with the budget and take the bills away.', 'Take them away one at a time, or take away one SUM of all three.', `=${budget}-SUM(${bills[0]}:${bills[2]})`]
            };
          }
        }
      ]
    },

    reactions: {
      win: 'Sam: "Lunch is ordered, and the math is right. You\'re hired. Again."',
      late: 'Sam: "All correct! Lunch is a bit late, but nobody is complaining. Much."',
      fail: 'Sam: "Nearly there! Fix these and send it again."'
    }
  });
})();
