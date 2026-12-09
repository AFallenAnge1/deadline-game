/* XLOOKUP WALKTHROUGHS. Lines worded exactly like level 1's share its recordings. */
(function () {
  'use strict';

  const CODES = 'Products!$A$2:$A$41';
  const NAMES = 'Products!$B$2:$B$41';
  const PRICES = 'Products!$D$2:$D$41';
  const at = ref => 'Warm-up!' + ref;

  const products = {
    header: true,
    cols: [['A', 70], ['B', 180], ['C', 90], ['D', 80], ['E', 110]],
    rows: [1, 2, 3, 4, '…', 41],
    cells: {
      A1: 'Code', B1: 'Product', C1: 'Type', D1: 'Price', E1: 'Supplier',
      A2: 'P-101', B2: 'Red Classic Mug', C2: 'Mug', D2: '$8', E2: 'Northwind',
      A3: 'P-102', B3: 'Blue Travel Lamp', C3: 'Lamp', D3: '$32', E3: 'Brightline',
      A4: 'P-103', B4: 'Green Eco Bottle', C4: 'Bottle', D4: '$14', E4: 'Cedar & Co',
      A41: 'P-140', B41: 'White Mini Chair', C41: 'Chair', D41: '$55', E41: 'Harbor Goods'
    }
  };

  const warmup = (rows, cells, yellow) => ({ cols: [['A', 150], ['B', 150], ['C', 40], ['D', 110], ['E', 80]], rows, cells, yellow });

  // Pick one whole column of the Products sheet and lock it.
  const pickColumn = (L, what, before) => [
    { say: `${what} Click ${L}2, the first one.`, do: { click: `cell:${L}2` }, then: { formula: `${before}Products!${L}2`, range: `${L}2:${L}2` } },
    { say: 'Grab the whole column in one go: hold [[Ctrl]] and [[Shift]], then tap the down arrow [[↓]].', point: `cell:${L}41`, do: { key: 'Ctrl+Shift+↓' }, then: { formula: `${before}Products!${L}2:${L}41`, range: `${L}2:${L}41` } },
    { say: 'Now glue it in place: press [[F4]]. The $ signs mean "do not move". (On some laptops, hold [[Fn]] too.)', point: 'fbar', do: { key: 'F4' }, then: { formula: `${before}Products!$${L}$2:$${L}$41` } }
  ];

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.xlookup = {
    tabs: ['Warm-up', 'Products'],
    sheets: {
      Products: products,
      'Warm-up': warmup([4, 5, 6], { A4: 'Task 1', A5: 'Product code', B5: 'P-102', A6: 'Price' }, ['B6'])
    },

    chapters: [
      {
        id: 'basics',
        title: 'What is a lookup?',
        sheet: 'Warm-up',
        steps: [
          { say: 'A caller gives you a code, and wants the price. The price list is on another sheet. Click the Products tab.', do: { click: 'tab:Products' }, then: { sheet: 'Products' } },
          { say: 'To find it by hand, you run your finger down the codes until you see the right one.', point: 'cell:A3', show: { glow: ['Products!A3'] } },
          { say: 'Then you slide across that same row to the price. That is a lookup.', point: 'cell:D3', show: { glow: ['Products!A3', 'Products!D3'] } },
          { say: 'XLOOKUP does both moves for you. You tell it what to find, where to look, and what to bring back.', show: { glow: [] }, happy: true }
        ]
      },

      {
        id: 'first',
        title: 'Task 1: find one price',
        sheet: 'Warm-up',
        steps: [
          { say: 'The yellow box is where your answer goes. Click cell B6.', do: { click: 'cell:B6' }, then: { active: at('B6'), edit: at('B6') } },
          { say: 'Every formula starts with = . Type this:', point: 'cell:B6', do: { type: '=XLOOKUP(' }, then: { formula: '=XLOOKUP(' } },
          { say: 'First: WHAT are we looking for? The code in B5. Click it.', do: { click: 'cell:B5' }, then: { formula: '=XLOOKUP(B5', range: 'B5:B5' } },
          { say: 'Type a comma. A comma means "next question, please".', point: 'fbar', do: { type: ',' }, then: { formula: '=XLOOKUP(B5,', range: null } },
          { say: 'Second: WHERE should I look? Click the Products tab.', do: { click: 'tab:Products' }, then: { sheet: 'Products' } },
          ...pickColumn('A', 'Codes are in column A.', '=XLOOKUP(B5,'),
          { say: 'Another comma.', point: 'fbar', do: { type: ',' }, then: { formula: `=XLOOKUP(B5,${CODES},`, range: null } },
          ...pickColumn('D', 'Third: WHAT should I bring back? The price, in column D.', `=XLOOKUP(B5,${CODES},`),
          { say: 'Close the bracket.', point: 'fbar', do: { type: ')' }, then: { formula: `=XLOOKUP(B5,${CODES},${PRICES})`, range: null } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { sheet: 'Warm-up', edit: null, formula: '', values: { [at('B6')]: '$32' } } },
          { say: 'It found the code and brought back the price. Now you try Task 1.', point: 'cell:B6', happy: true }
        ]
      },

      {
        id: 'missing',
        title: 'Task 2: when it is not there',
        sheet: 'Warm-up',
        sheets: { 'Warm-up': warmup([8, 9, 10], { A8: 'Task 2', A9: 'Product code', B9: 'P-999', A10: 'Product' }, ['B10']) },
        steps: [
          { say: 'This caller read out a code that does not exist. Without help, Excel would show an ugly error. Click B10.', do: { click: 'cell:B10' }, then: { active: at('B10'), edit: at('B10') } },
          { say: 'I wrote the first three parts: the code, where to look, and the names to bring back.', point: 'fbar', show: { formula: `=XLOOKUP(B9,${CODES},${NAMES}` } },
          { say: 'The fourth part says what to show when nothing matches. Words go inside quote marks. Type this:', point: 'fbar', do: { type: ',"Not found")' }, then: { formula: `=XLOOKUP(B9,${CODES},${NAMES},"Not found")` } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', values: { [at('B10')]: 'Not found' } } },
          { say: 'A calm answer instead of an error. Now you try Task 2.', point: 'cell:B10', happy: true }
        ]
      },

      {
        id: 'copy',
        title: 'Task 3: write once, copy down',
        sheet: 'Warm-up',
        sheets: { 'Warm-up': warmup([12, 13, 14, 15, 16], { A12: 'Task 3', A13: 'Code', B13: 'Price', A14: 'P-101', A15: 'P-103', A16: 'P-140' }, ['B14', 'B15', 'B16']) },
        steps: [
          { say: 'Three codes need prices. Write ONE formula. Click B14.', do: { click: 'cell:B14' }, then: { active: at('B14'), edit: at('B14') } },
          { say: 'The code A14 has no $ signs, so it can move down. The two lists are glued. Finish it with a bracket.', point: 'fbar', show: { formula: `=XLOOKUP(A14,${CODES},${PRICES}` }, do: { type: ')' }, then: { formula: `=XLOOKUP(A14,${CODES},${PRICES})` } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', values: { [at('B14')]: '$8' } } },
          { say: 'B14 has a tiny square in its corner. Hold it, drag down to B16, and let go.', show: { active: at('B14') }, do: { fill: 'B16' }, then: { range: 'B14:B16', values: { [at('B15')]: '$14', [at('B16')]: '$55' } } },
          { say: 'One formula, every price. Now you try Task 3.', point: 'cell:B16', happy: true }
        ]
      },

      {
        id: 'file',
        title: 'Using your real file',
        sheet: 'Warm-up',
        steps: [
          { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true, active: null }, do: { click: 'bar' }, then: { bar: false } },
          { say: 'After you fill the yellow cells, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
          { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
        ]
      },

      {
        id: 'tricks',
        title: 'Two tricks for the challenge',
        sheet: 'Warm-up',
        sheets: { 'Warm-up': warmup([4, 5, 6, 7, 8], { A4: 'Order total', B4: '$640', D4: 'Orders from', E4: 'Fee', D5: '$0', E5: '$25', D6: '$100', E6: '$15', D7: '$500', E7: '$8', D8: '$1,000', E8: '$0' }, ['B5']) },
        steps: [
          { say: 'Trick 1: XLOOKUP looks both ways. You can search the names and bring back the code, even though the code is on the left.', point: 'cell:A4' },
          { say: 'Trick 2 is for steps. An order of 640 is not in the list, so we want the next smaller step: 500.', point: 'cell:D7', show: { glow: ['Warm-up!D7', 'Warm-up!E7'], edit: at('B5'), formula: '=XLOOKUP(B4,D5:D8,E5:E8' } },
          { say: 'Leave the fourth part empty, and make the fifth part minus one. Type this:', point: 'fbar', do: { type: ',,-1)' }, then: { formula: '=XLOOKUP(B4,D5:D8,E5:E8,,-1)' } },
          { say: 'That is everything. The clock only starts when you press Download. Good luck!', show: { glow: [] }, happy: true }
        ]
      }
    ]
  };
})();
