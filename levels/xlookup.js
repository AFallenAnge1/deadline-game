/* MISSION CONTENT: XLOOKUP. All words, data and tasks live here. */
(function () {
  'use strict';

  const KINDS = ['Mug', 'Lamp', 'Notebook', 'Backpack', 'Speaker', 'Chair', 'Bottle', 'Keyboard'];
  const LOOKS = [['Red', 'Classic'], ['Blue', 'Travel'], ['Green', 'Eco'], ['Black', 'Pro'], ['White', 'Mini']];
  const SUPPLIERS = ['Northwind', 'Brightline', 'Cedar & Co', 'Harbor Goods'];
  const LAST = 41; // 40 products in rows 2 to 41

  function generate(random) {
    const names = KINDS.flatMap(kind => LOOKS.map(([color, style]) => [`${color} ${style} ${kind}`, kind]));
    return random.shuffle(names).map(([name, kind], i) => ({
      code: 'P-' + (101 + i),
      name,
      kind,
      price: random.int(4, 90) + random.pick([0, 0.25, 0.5, 0.75]),
      supplier: random.pick(SUPPLIERS)
    }));
  }

  const label = v => ({ v, s: 'label' });
  const input = (v, s = 'input') => ({ v, s });
  const col = letter => `Products!${letter}2:${letter}${LAST}`;
  const locked = letter => `Products!$${letter}$2:$${letter}$${LAST}`;
  const LETTER = { code: 'A', name: 'B', price: 'D', supplier: 'E' };

  // A short list: the thing to look up in column A, its answer in column B.
  const list = (top, headings, items, find, give, extra) => {
    const cells = { ['A' + (top + 1)]: label(headings[0]), ['B' + (top + 1)]: label(headings[1]) };
    const targets = items.map((item, i) => {
      const r = top + 2 + i;
      cells['A' + r] = input(item);
      return { cell: 'B' + r, lookup: 'A' + r, find: col(LETTER[find]), give: col(LETTER[give]), ...extra };
    });
    return { cells, targets, place: `yellow cells B${top + 2}:B${top + 1 + items.length}` };
  };

  const some = (random, rows, count) => random.shuffle(rows).slice(0, count);

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'xlookup',
    topic: 'XLOOKUP',
    icon: 'lookup',
    title: 'The customer is still on hold',
    exams: ['MO-211'],
    objective: 'MO-211 · Create advanced formulas and macros · look up data with XLOOKUP()',
    checker: 'xlookup',
    fileName: 'Mission-OrderDesk',
    note: 'Fill the yellow cells with XLOOKUP. Point at cells instead of typing codes. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Riley, Order Desk Lead',
      messages: [
        'Line two has been holding for six minutes. They want prices.',
        'The product list is forty rows long and I am not scrolling through it again.',
        'Make the sheet find things for us.'
      ],
      button: 'Show me how to look things up.'
    },

    lesson: [
      { title: 'Find it, bring it back', text: 'XLOOKUP finds one thing in a list and brings back what sits in the same row of another list. It needs Microsoft 365 or Excel 2021 or newer.', formula: '=XLOOKUP( what_to_find , where_to_look , what_to_bring_back )', example: '=XLOOKUP(B5, Products!$A$2:$A$41, Products!$D$2:$D$41)' },
      { title: 'When it is not there', text: 'A fourth part says what to show when nothing matches. Without it Excel shows #N/A.', formula: '=XLOOKUP( B10 , codes , names , "Not found" )' },
      { title: 'Steps and brackets', text: 'For price steps, a fifth part of -1 takes the next smaller step. 640 lands on the 500 step.', formula: '=XLOOKUP( B5 , from_amounts , fees , , -1 )' },
      { title: 'It looks both ways', text: 'The list you bring back can sit left or right of the list you search. Find a name, bring back its code.', example: '=XLOOKUP(A20, Products!$B$2:$B$41, Products!$A$2:$A$41)' }
    ],

    data: {
      sheetName: 'Products',
      columns: [
        { key: 'code', header: 'Code', width: 9 },
        { key: 'name', header: 'Product', width: 24 },
        { key: 'kind', header: 'Type', width: 12 },
        { key: 'price', header: 'Price', width: 11, style: 'money' },
        { key: 'supplier', header: 'Supplier', width: 15 }
      ],
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: three lookups, no clock',
      colWidths: [22, 22, 4, 18],
      tasks: [
        {
          id: 'g1', title: 'Find one price', demo: 'first',
          build: ({ top, rows, random }) => {
            const cell = 'B' + (top + 2), code = 'B' + (top + 1);
            return {
              cells: { ['A' + (top + 1)]: label('Product code'), [code]: input(random.pick(rows).code), ['A' + (top + 2)]: label('Price') },
              targets: [{ cell, lookup: code, find: col('A'), give: col('D') }],
              place: 'yellow cell ' + cell,
              text: `Show the price of the product whose code is in ${code}.`,
              steps: [`Click the yellow cell ${cell}.`, `Type =XLOOKUP( then click ${code} and type a comma.`, 'Click the Products tab. Click A2, press [[Ctrl]]+[[Shift]]+[[↓]], press [[F4]], type a comma.', 'Click D2, press [[Ctrl]]+[[Shift]]+[[↓]], press [[F4]].', 'Type ) and press [[Enter]].'],
              hints: ['Codes are in column A. Prices are in column D.', `=XLOOKUP(${code}, codes, prices)`, `=XLOOKUP(${code}, ${locked('A')}, ${locked('D')})`]
            };
          }
        },
        {
          id: 'g2', title: 'When it is not there', demo: 'missing',
          build: ({ top, random }) => {
            const cell = 'B' + (top + 2), code = 'B' + (top + 1);
            return {
              cells: { ['A' + (top + 1)]: label('Product code'), [code]: input('P-' + random.int(900, 999)), ['A' + (top + 2)]: label('Product') },
              targets: [{ cell, lookup: code, find: col('A'), give: col('B'), fallback: 'Not found' }],
              place: 'yellow cell ' + cell,
              text: `A caller read out the code in ${code}. Show the product name, or the words Not found if there is no such code.`,
              steps: [`Click ${cell} and type =XLOOKUP( then click ${code}.`, 'Pick the codes (Products column A), then the names (column B), locking each with [[F4]].', 'Type ,"Not found") and press [[Enter]].'],
              hints: ['A fourth part says what to show when nothing matches.', 'Words in a formula go inside quote marks.', `=XLOOKUP(${code}, ${locked('A')}, ${locked('B')}, "Not found")`]
            };
          }
        },
        {
          id: 'g3', title: 'Write once, copy down', demo: 'copy',
          build: ({ top, rows, random }) => {
            const part = list(top, ['Code', 'Price'], some(random, rows, 4).map(r => r.code), 'code', 'price');
            const first = 'B' + (top + 2), last = 'B' + (top + 5);
            return {
              ...part,
              text: `Fill in the price for each code. Write ONE formula in ${first} and copy it down to ${last}.`,
              steps: [`Click ${first}.`, `Type =XLOOKUP(A${top + 2}, then pick the codes and the prices, locking both with [[F4]].`, 'Type ) and press [[Enter]].', `Click ${first} again and drag its corner square down to ${last}.`],
              hints: ['The code cell should move. The two lists must not.', `In ${first}: =XLOOKUP(A${top + 2}, codes with $, prices with $)`, `=XLOOKUP(A${top + 2}, ${locked('A')}, ${locked('D')})`]
            };
          }
        }
      ]
    },

    challenge: {
      timeLimit: 600,
      heading: 'Clear the call queue',
      sheetName: 'Call Queue',
      sheetTitle: 'Call Queue: line two is waiting',
      colWidths: [28, 22, 4, 16, 12],
      tasks: [
        {
          id: 'c1', title: 'Quote the prices',
          build: ({ top, rows, random }) => ({
            ...list(top, ['Code', 'Price'], some(random, rows, 5).map(r => r.code), 'code', 'price'),
            text: 'Give the price for every code. One formula, copied down.',
            hints: ['Search the codes, bring back the prices.', 'Lock both lists with $ before copying.', `=XLOOKUP(A${top + 2}, ${locked('A')}, ${locked('D')})`]
          })
        },
        {
          id: 'c2', title: 'They only know the name',
          build: ({ top, rows, random }) => ({
            ...list(top, ['Product', 'Code'], some(random, rows, 3).map(r => r.name), 'name', 'code'),
            text: 'The caller knows each product\'s name. Find its code.',
            hints: ['The list you search can be to the right of the list you bring back.', 'Search the Product column, bring back the Code column.', `=XLOOKUP(A${top + 2}, ${locked('B')}, ${locked('A')})`]
          })
        },
        {
          id: 'c3', title: 'Who supplies these?',
          build: ({ top, rows, random }) => {
            const codes = random.shuffle([...some(random, rows, 3).map(r => r.code), 'P-' + random.int(900, 949), 'P-' + random.int(950, 999)]);
            return {
              ...list(top, ['Code', 'Supplier'], codes, 'code', 'supplier', { fallback: 'Not found' }),
              text: 'Show each code\'s supplier. Some of these codes are wrong: show Not found for those.',
              hints: ['Use the fourth part of XLOOKUP.', 'Put the words in quote marks.', `=XLOOKUP(A${top + 2}, ${locked('A')}, ${locked('E')}, "Not found")`]
            };
          }
        },
        {
          id: 'c4', title: 'Delivery fees',
          build: ({ top, random }) => {
            const head = top + 1, steps = [[0, 25], [100, 15], [500, 8], [1000, 0]];
            const cells = {
              ['A' + head]: label('Order total'), ['B' + head]: label('Delivery fee'),
              ['D' + head]: label('Orders from'), ['E' + head]: label('Fee')
            };
            steps.forEach(([from, fee], i) => {
              cells['D' + (head + 1 + i)] = input(from, 'inputMoney');
              cells['E' + (head + 1 + i)] = input(fee, 'inputMoney');
            });
            // One order sits exactly on a step, the others between steps.
            const orders = random.shuffle([random.int(20, 99), random.pick([100, 500]), random.int(501, 999), random.int(1001, 2400)]);
            const targets = orders.map((total, i) => {
              const r = head + 1 + i;
              cells['A' + r] = input(total, 'inputMoney');
              return { cell: 'B' + r, lookup: 'A' + r, find: `D${head + 1}:D${head + 4}`, give: `E${head + 1}:E${head + 4}`, mode: -1 };
            });
            return {
              cells, targets, place: `yellow cells B${head + 1}:B${head + 4}`,
              text: `Fill in each order's delivery fee from the steps table in D${head}:E${head + 4}. An order of 640 pays the "from 500" fee.`,
              hints: ['You want the next smaller step when there is no exact match.', 'Leave the fourth part empty and make the fifth part -1.', `=XLOOKUP(A${head + 1}, $D$${head + 1}:$D$${head + 4}, $E$${head + 1}:$E$${head + 4}, , -1)`]
            };
          }
        }
      ]
    },

    reactions: {
      win: 'Riley: "Line two hung up happy. I didn\'t know that could happen."',
      late: 'Riley: "All correct. Line two has started humming the hold music."',
      fail: 'Riley: "Almost! Fix these before they hang up."'
    }
  });
})();
