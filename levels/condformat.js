/* MISSION CONTENT: Conditional Formatting. All words, data and tasks live here. */
(function () {
  'use strict';

  const ITEMS = ['Gloves', 'Tape', 'Boxes', 'Labels', 'Pallets', 'Cutters', 'Markers', 'Wrap', 'Straps', 'Crates', 'Twine', 'Staples'];
  const PEOPLE = ['Ana', 'Ben', 'Chloe', 'Dev', 'Elena', 'Farid', 'Grace', 'Hugo', 'Ines', 'Jon'];
  const SHOPS = ['Acme', 'Birch', 'Cobalt', 'Delta', 'Elm', 'Fjord', 'Gale', 'Harbor'];
  const COSTS = ['Travel', 'Fuel', 'Repairs', 'Packing', 'Training', 'Cleaning', 'Software', 'Meals'];

  const label = v => ({ v, s: 'label' });
  const input = (v, s = 'input') => ({ v, s });
  const some = (random, list, count) => random.shuffle(list).slice(0, count);

  // Different numbers, so "top 3" never has a tie.
  const different = (random, count, lo, hi, avoid = []) => {
    const out = [];
    while (out.length < count) {
      const n = random.int(lo, hi);
      if (!out.includes(n) && !avoid.includes(n)) out.push(n);
    }
    return out;
  };

  // A table: heading row at `head`, one row per record below it. columns = [[heading, values, style]]
  const table = (head, columns) => {
    const cells = {};
    columns.forEach(([heading, values, style], c) => {
      const L = 'ABC'[c];
      cells[L + head] = label(heading);
      values.forEach((v, i) => { cells[L + (head + 1 + i)] = input(v, style); });
    });
    return cells;
  };

  const target = (column, head, count, rule, lastColumn) => {
    const range = `${column}${head + 1}:${lastColumn || column}${head + count}`;
    return { targets: [{ cell: column + (head + 1), range, rule }], place: 'cells ' + range, range };
  };

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'condformat',
    topic: 'Conditional Formatting',
    icon: 'format',
    title: 'The report is a wall of numbers',
    exams: ['MO-210', 'MO-211'],
    objective: 'MO-210 · built-in conditional formatting · MO-211 · formula-based rules',
    checker: 'cf',
    fileName: 'Mission-Warehouse',
    note: 'Add Conditional Formatting rules (Home tab). Do not change the numbers or colour cells by hand. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Morgan, Warehouse Lead',
      messages: [
        'The stand-up is in ten minutes and this report is just rows of grey numbers.',
        'Nobody can see what is running out, what is late, or what is a mess.',
        'Make the problems jump out. And no colouring by hand, it changes daily.'
      ],
      button: 'Show me how to make it light up.'
    },

    lesson: [
      { title: 'Rules, not paint', text: 'A conditional formatting rule colours a cell only while its test is true. Change the number and the colour changes with it.', formula: 'Select the cells, then Home > Conditional Formatting' },
      { title: 'Quick rules', text: 'Highlight Cells Rules compares with a number or a cell. Top/Bottom Rules finds the biggest. Data Bars draws a bar inside each cell.' },
      { title: 'Point at the limit', text: 'In a rule window, click the cell that holds the limit instead of typing the number.', example: 'Less Than: =$B$5' },
      { title: 'Colour a whole row', text: 'Select the whole block, choose New Rule, and write a test for the TOP row. Lock the column with $, leave the row free. In real Excel, pick "Use a formula", then click Format to choose a fill colour.', formula: '=$C14="Late"' }
      ,{ title: 'Manage your rules', text: 'Home > Conditional Formatting > Manage Rules lists every rule on the sheet. Edit one, delete one, or move it up: rules at the top win when two disagree. Tick Stop If True to end the checks for that cell. Clear Rules removes them from the selected cells or the whole sheet.' }
    ],

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: three rules, no clock',
      colWidths: [20, 16, 16],
      tasks: [
        {
          id: 'g1', title: 'Flag low stock', demo: 'less',
          build: ({ top, random }) => {
            const limit = random.int(18, 30), limitCell = 'B' + (top + 1), head = top + 2;
            const stock = random.shuffle([...different(random, 3, 2, limit - 1), ...different(random, 3, limit + 1, 90)]);
            const t = target('B', head, 6, { kind: 'less', ref: limitCell });
            return {
              ...t,
              cells: { ['A' + (top + 1)]: label('Reorder below'), [limitCell]: input(limit), ...table(head, [['Item', some(random, ITEMS, 6)], ['In stock', stock]]) },
              text: `Colour every stock number in ${t.range} that is less than the limit in ${limitCell}.`,
              steps: [`Drag from B${head + 1} down to B${head + 6}.`, 'Home > Conditional Formatting > Highlight Cells Rules > Less Than.', `Click ${limitCell} to point at the limit, then press OK.`],
              hints: ['Select only the stock numbers first.', 'It is under Highlight Cells Rules.', `Less Than, with =$B$${top + 1} in the box.`]
            };
          }
        },
        {
          id: 'g2', title: 'Show size with bars', demo: 'bars',
          build: ({ top, random }) => {
            const head = top + 1;
            const t = target('B', head, 6, { kind: 'bars' });
            return {
              ...t,
              cells: table(head, [['Item', some(random, ITEMS, 6)], ['Units sold', different(random, 6, 10, 400)]]),
              text: `Put data bars on the units sold in ${t.range}.`,
              steps: [`Drag from B${head + 1} down to B${head + 6}.`, 'Home > Conditional Formatting > Data Bars, and pick one.'],
              hints: ['Select the numbers first.', 'Data Bars has its own line in the menu.']
            };
          }
        },
        {
          id: 'g3', title: 'Light up whole rows', demo: 'row',
          build: ({ top, random }) => {
            const head = top + 1, first = head + 1;
            const status = random.shuffle(['Late', 'Late', 'Sent', 'Sent', 'Packing', 'Sent']);
            const t = target('A', head, 6, { kind: 'row', column: 'C', value: 'Late' }, 'C');
            return {
              ...t,
              cells: table(head, [['Order', different(random, 6, 1001, 1999)], ['Customer', some(random, SHOPS, 6)], ['Status', status]]),
              text: `Colour the whole row (all three columns of ${t.range}) for every order whose status is Late.`,
              steps: [`Drag from A${first} to C${head + 6}.`, 'Home > Conditional Formatting > New Rule, then "Use a formula to determine which cells to format".', `Type =$C${first}="Late" in the box. Click Format, pick a Fill colour, then press OK twice.`],
              hints: ['Select all three columns, not just the status.', 'Use New Rule and write a test for the top row.', `=$C${first}="Late"`]
            };
          }
        }
      ]
    },

    challenge: {
      timeLimit: 600,
      heading: 'Make the problems jump out',
      sheetName: 'Stand-up',
      sheetTitle: 'Stand-up report: ten minutes',
      colWidths: [20, 16, 18],
      tasks: [
        {
          id: 'c1', title: 'Over the spending limit',
          build: ({ top, random }) => {
            const limit = random.int(40, 70) * 10, limitCell = 'B' + (top + 1), head = top + 2;
            const spend = random.shuffle([...different(random, 3, limit + 5, limit + 400), ...different(random, 4, 50, limit - 5)]);
            const t = target('B', head, 7, { kind: 'greater', ref: limitCell });
            return {
              ...t,
              cells: { ['A' + (top + 1)]: label('Spending limit'), [limitCell]: input(limit, 'inputMoney'), ...table(head, [['Cost', some(random, COSTS, 7)], ['Spent', spend, 'inputMoney']]) },
              text: `Colour the amounts in ${t.range} that are over the limit in ${limitCell}.`,
              hints: ['Highlight Cells Rules compares with a cell.', 'Greater Than, pointing at the limit.', `Greater Than, with =$B$${top + 1}`]
            };
          }
        },
        {
          id: 'c2', title: 'Top three pickers',
          build: ({ top, random }) => {
            const head = top + 1;
            const t = target('B', head, 8, { kind: 'top' });
            return {
              ...t,
              cells: table(head, [['Picker', some(random, PEOPLE, 8)], ['Orders picked', different(random, 8, 20, 250)]]),
              text: `Colour the three biggest numbers in ${t.range}. It must still be right tomorrow when the numbers change.`,
              hints: ['Look under Top/Bottom Rules.', 'Top 10 Items lets you change the 10.', 'Top 10 Items, with 3 in the box.']
            };
          }
        },
        {
          id: 'c3', title: 'Billed twice?',
          build: ({ top, random }) => {
            const head = top + 1;
            const numbers = different(random, 7, 5000, 5999);
            const list = random.shuffle([...numbers, numbers[0], numbers[1]]).map(n => 'INV-' + n);
            const t = target('A', head, 9, { kind: 'duplicates' });
            return {
              ...t,
              cells: table(head, [['Invoice', list]]),
              text: `Some invoice numbers in ${t.range} appear twice. Make every repeat light up.`,
              hints: ['One of the quick rules finds repeats.', 'Highlight Cells Rules > Duplicate Values.']
            };
          }
        },
        {
          id: 'c4', title: 'Rows to reorder',
          build: ({ top, random }) => {
            const head = top + 1, first = head + 1;
            const need = different(random, 6, 20, 60);
            const low = random.shuffle([true, true, true, false, false, false]);
            const have = need.map((n, i) => low[i] ? random.int(1, n - 1) : random.int(n + 1, n + 50));
            const t = target('A', head, 6, { kind: 'row', column: 'B', other: 'C' }, 'C');
            return {
              ...t,
              cells: table(head, [['Item', some(random, ITEMS, 6)], ['In stock', have], ['Reorder level', need]]),
              text: `Colour the whole row (all of ${t.range}) when the stock is below that row's reorder level.`,
              hints: ['This needs New Rule with a formula.', 'Compare column B with column C on the top row. Lock the columns only.', `=$B${first}<$C${first}`]
            };
          }
        }
      ]
    },

    reactions: {
      win: 'Morgan: "I could read that from across the room."',
      late: 'Morgan: "Perfect, though the stand-up started without us."',
      fail: 'Morgan: "Close. Some of these colours are telling fibs."'
    }
  });
})();
