/* MISSION CONTENT: Everyday functions (MAX, MIN, COUNT, COUNTA). All words, numbers and tasks live here. */
(function () {
  'use strict';

  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const PEOPLE = ['Ava', 'Ben', 'Carla', 'Diego', 'Elena', 'Farid', 'Grace', 'Hugo'];
  const SNACKS = ['Chips', 'Cookies', 'Fruit', 'Brownies', 'Pretzels', 'Muffins'];
  const DRINKS = ['Latte', 'Mocha', 'Chai', 'Cold brew', 'Smoothie', 'Espresso'];

  const label = v => ({ v, s: 'label' });
  const input = (v, s = 'input') => ({ v, s });

  // Different amounts, so there is only ever one biggest and one smallest.
  const distinct = (random, count, lo, hi) => random.shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, count);

  // Labels in column A and values in column B, from row `from` down. An undefined value leaves its cell blank.
  const column = (cells, names, values, from, style) => names.map((name, i) => {
    cells['A' + (from + i)] = label(name);
    if (values[i] !== undefined) cells['B' + (from + i)] = input(values[i], typeof values[i] === 'number' ? style : 'input');
    return 'B' + (from + i);
  });

  // Numbers for most people, a word for the two who have none.
  const withGaps = (random, count, word) => {
    const values = distinct(random, count, 40, 220);
    for (const i of random.shuffle(values.map((_, n) => n)).slice(0, 2)) values[i] = word;
    return values;
  };

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'functions',
    topic: 'Everyday functions',
    icon: 'sum',
    title: 'The team meeting starts in 10 minutes',
    exams: ['MO-210'],
    objective: 'MO-210 · MIN(), MAX(), COUNT() and COUNTA()',
    checker: 'basics',
    fileName: 'Everyday-Functions',
    note: 'Fill the yellow cells with formulas. Point at cells; don\'t type numbers into formulas. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Jordan, Café Shift Lead',
      messages: [
        'The team meeting is almost here, and I need quick answers.',
        'Best day, slowest day, who sent in their numbers... please don\'t count them on your fingers.',
        'Pip knows four short words that answer all of it.'
      ],
      button: 'Teach me the four words.'
    },

    lesson: [
      { title: 'Biggest and smallest', text: 'MAX finds the biggest number in a list. MIN finds the smallest. The list can be any size.', formula: '=MAX(B5:B9)        =MIN(B5:B9)' },
      { title: 'How many numbers?', text: 'COUNT counts the cells that hold a number. Words and blank cells are skipped.', formula: '=COUNT(B21:B26)' },
      { title: 'How many filled in?', text: 'COUNTA counts every cell that is not blank, words included.', formula: '=COUNTA(B30:B35)' },
      { title: 'Mix them', text: 'A function is a number you can do math with. The gap between the best and the worst is one take away the other.', example: '=MAX(B5:B9)-MIN(B5:B9)' },
      { title: 'When Excel says no', text: '#DIV/0! means you divided by zero or by an empty cell. #NAME? means a word is misspelled, or text is missing its quote marks. #REF! means a cell the formula used was deleted. #VALUE! means it met text where it needed a number. #### is not an error: the column is just too narrow.' }
    ],

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: four small jobs, no clock',
      colWidths: [22, 14, 14, 14],
      tasks: [
        {
          id: 'g1', title: 'The best day', demo: 'max',
          build: ({ top, random }) => {
            const cells = {};
            const refs = column(cells, DAYS.slice(0, 5), distinct(random, 5, 120, 480), top + 1, 'inputMoney');
            const cell = 'B' + (top + 6), range = `${refs[0]}:${refs[4]}`;
            cells['A' + (top + 6)] = label('Best day');
            return {
              cells, targets: [{ cell, kind: 'max', refs, range }], place: 'yellow cell ' + cell,
              text: `Show the biggest day of sales in ${cell}.`,
              steps: [`Click the yellow cell ${cell}.`, 'Type =MAX(', `Drag from ${refs[0]} down to ${refs[4]}.`, 'Type ) and press [[Enter]].'],
              hints: ['One function finds the biggest number.', `It is called MAX, and the list is ${range}.`, `=MAX(${range})`]
            };
          }
        },
        {
          id: 'g2', title: 'The fastest order', demo: 'min',
          build: ({ top, random }) => {
            const cells = {};
            const refs = column(cells, ['Order 1', 'Order 2', 'Order 3', 'Order 4', 'Order 5'], distinct(random, 5, 3, 19), top + 1, 'input');
            const cell = 'B' + (top + 6), range = `${refs[0]}:${refs[4]}`;
            cells['A' + (top + 6)] = label('Fastest (minutes)');
            return {
              cells, targets: [{ cell, kind: 'min', refs, range, format: 'number' }], place: 'yellow cell ' + cell,
              text: `These are minutes per order. Put the shortest time in ${cell}.`,
              steps: [`Click the yellow cell ${cell}.`, 'Type =MIN(', `Drag from ${refs[0]} down to ${refs[4]}.`, 'Type ) and press [[Enter]].'],
              hints: ['The shortest time is the smallest number.', `Use MIN on ${range}.`, `=MIN(${range})`]
            };
          }
        },
        {
          id: 'g3', title: 'Who sent sales?', demo: 'count',
          build: ({ top, random }) => {
            const cells = {};
            const refs = column(cells, random.shuffle(PEOPLE).slice(0, 6), withGaps(random, 6, 'off'), top + 1, 'inputMoney');
            const cell = 'B' + (top + 7), range = `${refs[0]}:${refs[5]}`;
            cells['A' + (top + 7)] = label('Sales sent in');
            return {
              cells, targets: [{ cell, kind: 'count', refs, range, format: 'number' }], place: 'yellow cell ' + cell,
              text: `Some people were off. In ${cell}, count how many sent in a number.`,
              steps: [`Click the yellow cell ${cell}.`, 'Type =COUNT(', `Drag from ${refs[0]} down to ${refs[5]}.`, 'Type ) and press [[Enter]].'],
              hints: ['You want to count the numbers, not add them.', `COUNT skips words such as "off". The list is ${range}.`, `=COUNT(${range})`]
            };
          }
        },
        {
          id: 'g4', title: 'Snack sign-ups', demo: 'counta',
          build: ({ top, random }) => {
            const cells = {};
            const snacks = random.shuffle(SNACKS);
            for (const i of random.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 2)) snacks[i] = undefined;
            const refs = column(cells, random.shuffle(PEOPLE).slice(0, 6), snacks, top + 1, 'input');
            const cell = 'B' + (top + 7), range = `${refs[0]}:${refs[5]}`;
            cells['A' + (top + 7)] = label('Bringing a snack');
            return {
              cells, targets: [{ cell, kind: 'counta', refs, range, format: 'number' }], place: 'yellow cell ' + cell,
              text: `A blank means no snack. In ${cell}, count how many people are bringing one.`,
              steps: [`Click the yellow cell ${cell}.`, 'Type =COUNTA(', `Drag from ${refs[0]} down to ${refs[5]}.`, 'Type ) and press [[Enter]].'],
              hints: ['These are words, so COUNT would answer 0.', `COUNTA counts anything that is not blank. The list is ${range}.`, `=COUNTA(${range})`]
            };
          }
        }
      ]
    },

    challenge: {
      timeLimit: 600,
      heading: 'Brief the team meeting',
      sheetName: 'Team Meeting',
      sheetTitle: 'Team Meeting: the numbers Jordan needs',
      colWidths: [22, 14, 14, 14],
      tasks: [
        {
          id: 'c1', title: 'Best and slowest day',
          build: ({ top, random }) => {
            const cells = {};
            const refs = column(cells, DAYS, distinct(random, 7, 180, 900), top + 1, 'inputMoney');
            const best = 'B' + (top + 8), worst = 'B' + (top + 9), range = `${refs[0]}:${refs[6]}`;
            cells['A' + (top + 8)] = label('Best day');
            cells['A' + (top + 9)] = label('Slowest day');
            return {
              cells, targets: [{ cell: best, kind: 'max', refs, range }, { cell: worst, kind: 'min', refs, range }],
              place: `yellow cells ${best}:${worst}`,
              text: `Show the biggest day of the week in ${best} and the smallest in ${worst}.`,
              hints: ['One function for the biggest, another for the smallest.', `Both read the same list: ${range}.`, `=MAX(${range}) and =MIN(${range})`]
            };
          }
        },
        {
          id: 'c2', title: 'Who reported?',
          build: ({ top, random }) => {
            const cells = {};
            const names = random.shuffle(PEOPLE).slice(0, 7);
            const refs = column(cells, names, withGaps(random, 7, 'sick'), top + 1, 'inputMoney');
            const sent = 'B' + (top + 8), team = 'B' + (top + 9), range = `${refs[0]}:${refs[6]}`;
            const who = names.map((_, i) => 'A' + (top + 1 + i)), people = `${who[0]}:${who[6]}`;
            cells['A' + (top + 8)] = label('Sales sent in');
            cells['A' + (top + 9)] = label('People on the team');
            return {
              cells,
              targets: [{ cell: sent, kind: 'count', refs, range, format: 'number' }, { cell: team, kind: 'counta', refs: who, range: people, format: 'number' }],
              place: `yellow cells ${sent}:${team}`,
              text: `In ${sent}, count the sales numbers sent in. In ${team}, count the names in ${people}.`,
              hints: ['One count is of numbers, the other is of words.', 'COUNT counts numbers. COUNTA counts anything that is not blank.', `=COUNT(${range}) and =COUNTA(${people})`]
            };
          }
        },
        {
          id: 'c3', title: 'The price gap',
          build: ({ top, random }) => {
            const cells = {};
            const prices = distinct(random, 5, 12, 38).map(n => n / 4);
            const refs = column(cells, random.shuffle(DRINKS).slice(0, 5), prices, top + 1, 'inputMoney');
            const cell = 'B' + (top + 6), range = `${refs[0]}:${refs[4]}`;
            cells['A' + (top + 6)] = label('Price gap');
            return {
              cells, targets: [{ cell, kind: 'spread', refs, range }], place: 'yellow cell ' + cell,
              text: `How far apart are the dearest and cheapest drinks? Put the difference in ${cell}.`,
              hints: ['Find the biggest, then take away the smallest.', 'Use MAX and MIN in one formula, with a minus sign between them.', `=MAX(${range})-MIN(${range})`]
            };
          }
        },
        {
          id: 'c4', title: 'Each person\'s best shift',
          build: ({ top, random }) => {
            const head = top + 1, first = top + 2, last = top + 6;
            const cells = { ['A' + head]: label('Name'), ['B' + head]: label('Friday'), ['C' + head]: label('Saturday'), ['D' + head]: label('Best shift') };
            const targets = random.shuffle(PEOPLE).slice(0, 5).map((name, i) => {
              const r = first + i, [friday, saturday] = distinct(random, 2, 60, 320);
              cells['A' + r] = input(name);
              cells['B' + r] = input(friday, 'inputMoney');
              cells['C' + r] = input(saturday, 'inputMoney');
              return { cell: 'D' + r, kind: 'max', refs: ['B' + r, 'C' + r], range: `B${r}:C${r}` };
            });
            return {
              cells, targets, place: `yellow cells D${first}:D${last}`,
              text: `Show each person's bigger shift. Write ONE formula in D${first}, then copy it down to D${last}.`,
              hints: ['MAX works across a row too.', `In D${first}, look at B${first} and C${first}.`, `D${first} should be =MAX(B${first}:C${first}). Then drag it down.`]
            };
          }
        }
      ]
    },

    reactions: {
      win: 'Jordan: "Every number, before the coffee got cold. Meeting saved."',
      late: 'Jordan: "All correct! We started late, but we started with facts."',
      fail: 'Jordan: "Close! Fix these before I read them out loud."'
    }
  });
})();
