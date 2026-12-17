/* FIRST DAY WALKTHROUGHS: what Pip says and shows. Simple words, one action per step.
   Some lines are worded exactly like level 1's, so they share its recordings. */
(function () {
  'use strict';

  const warmup = (rows, cells, yellow) => ({ cols: [['A', 150], ['B', 100], ['C', 100], ['D', 100]], rows, cells, yellow });
  const at = ref => 'Warm-up!' + ref;
  const week = { A13: 'Monday', B13: '$120', A14: 'Tuesday', B14: '$95', A15: 'Wednesday', B15: '$140', A16: 'Thursday', B16: '$110', A17: 'Friday', B17: '$185', A18: 'Week total' };

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.firstday = {
    tabs: ['Warm-up'],
    sheets: {
      'Warm-up': warmup([1, 2, 3, 4, 5, 6], { A1: 'Warm-up', A4: 'Task 1', A5: 'Apples in the box' }, ['B5'])
    },

    chapters: [
      {
        id: 'basics',
        title: 'Meet the grid',
        sheet: 'Warm-up',
        steps: [
          { say: 'Hi, I\'m Pip! This is a spreadsheet: a big page made of little boxes. I\'ll walk you around.' },
          { say: 'Across the top, every column has a LETTER. This is column B.', point: 'col:B', show: { glow: ['Warm-up!B1', 'Warm-up!B2', 'Warm-up!B3', 'Warm-up!B4', 'Warm-up!B5', 'Warm-up!B6'] } },
          { say: 'Down the side, every row has a NUMBER. This is row 3.', point: 'row:3', show: { glow: ['Warm-up!A3', 'Warm-up!B3', 'Warm-up!C3', 'Warm-up!D3'] } },
          { say: 'Each box is called a CELL. Its name is the letter, then the number. Click cell B3.', show: { glow: [] }, do: { click: 'cell:B3' }, then: { active: at('B3') } },
          { say: 'You got it! Now find cell D5.', do: { click: 'cell:D5' }, then: { active: at('D5') } },
          { say: 'That is the whole secret of the grid. Next, let\'s put something in a box.', happy: true }
        ]
      },

      {
        id: 'type',
        title: 'Task 1: type it in',
        sheet: 'Warm-up',
        steps: [
          { say: 'The yellow box is where your answer goes. This one is B5. Click it.', do: { click: 'cell:B5' }, then: { active: at('B5') } },
          { say: 'Now just type the number. Type:', point: 'cell:B5', do: { type: '24' }, then: { edit: at('B5'), formula: '24' } },
          { say: 'A box keeps what you typed only when you press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', values: { [at('B5')]: '24' }, active: at('B6') } },
          { say: 'The number is in, and Excel moved down one box for you. Now you try Task 1.', point: 'cell:B5', happy: true }
        ]
      },

      {
        id: 'add',
        title: 'Task 2: your first formula',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([7, 8, 9, 10], { A7: 'Task 2', A8: 'Morning sales', B8: '$120', A9: 'Afternoon sales', B9: '$80', A10: 'Whole day' }, ['B10'])
        },
        steps: [
          { say: 'Now Excel does the math for you. Click the yellow cell B10.', do: { click: 'cell:B10' }, then: { active: at('B10'), edit: at('B10') } },
          { say: 'Every formula starts with = . Type this:', point: 'cell:B10', do: { type: '=' }, then: { formula: '=' } },
          { say: 'Do not type the numbers. POINT at them. Click cell B8, the morning sales.', do: { click: 'cell:B8' }, then: { formula: '=B8', range: 'B8:B8' } },
          { say: 'To add, type a plus sign.', point: 'fbar', do: { type: '+' }, then: { formula: '=B8+', range: null } },
          { say: 'Now click B9, the afternoon sales.', do: { click: 'cell:B9' }, then: { formula: '=B8+B9', range: 'B9:B9' } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', range: null, values: { [at('B10')]: '$200' } } },
          { say: 'Excel added them. If a number above changes, this answer changes by itself. Now you try Task 2.', point: 'cell:B10', happy: true }
        ]
      },

      {
        id: 'sum',
        title: 'Task 3: SUM a list',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([13, 14, 15, 16, 17, 18], week, ['B18'])
        },
        steps: [
          { say: 'Five days of sales. Adding them one by one is slow. Click the yellow cell B18.', do: { click: 'cell:B18' }, then: { active: at('B18'), edit: at('B18') } },
          { say: 'SUM is a built-in helper that adds a whole list. Type:', point: 'cell:B18', do: { type: '=SUM(' }, then: { formula: '=SUM(' } },
          { say: 'Hold the mouse button on B13, drag down to B17, and let go.', do: { drag: ['B13', 'B17'] }, then: { formula: '=SUM(B13:B17', range: 'B13:B17' } },
          { say: 'B13:B17 means "from B13 to B17". Close the bracket.', point: 'fbar', do: { type: ')' }, then: { formula: '=SUM(B13:B17)' } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', range: null, values: { [at('B18')]: '$650' } } },
          { say: 'One short formula added the whole week. Now you try Task 3.', point: 'cell:B18', happy: true }
        ]
      },

      {
        id: 'copy',
        title: 'Task 4: times, then copy down',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([20, 21, 22, 23, 24],
            { A20: 'Task 4', A21: 'Item', B21: 'Price', C21: 'How many', D21: 'Cost', A22: 'Salads', B22: '$6', C22: '4', A23: 'Soups', B23: '$4', C23: '5', A24: 'Juices', B24: '$3', C24: '10' },
            ['D22', 'D23', 'D24'])
        },
        steps: [
          { say: 'Each line needs price TIMES how many. Click D22.', do: { click: 'cell:D22' }, then: { active: at('D22'), edit: at('D22') } },
          { say: 'Every formula starts with = . Type this:', point: 'cell:D22', do: { type: '=' }, then: { formula: '=' } },
          { say: 'Click the price, in B22.', do: { click: 'cell:B22' }, then: { formula: '=B22', range: 'B22:B22' } },
          { say: 'In Excel, times is written with a star. Type it.', point: 'fbar', do: { type: '*' }, then: { formula: '=B22*', range: null } },
          { say: 'Click how many, in C22.', do: { click: 'cell:C22' }, then: { formula: '=B22*C22', range: 'C22:C22' } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', range: null, values: { [at('D22')]: '$24' } } },
          {
            say: 'Magic time. D22 has a tiny square in its corner. Hold it, drag down to D24, and let go.',
            show: { active: at('D22') },
            do: { fill: 'D24' },
            then: { range: 'D22:D24', values: { [at('D23')]: '$20', [at('D24')]: '$30' } }
          },
          { say: 'Excel moved the formula down for you, so each row uses its own numbers. Now you try Task 4.', point: 'cell:D24', happy: true }
        ]
      },

      {
        id: 'average',
        title: 'Task 5: a typical day',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([2, 3, 4, 5, 7, 8],
            { A2: 'Bills', A3: 'Bakery', B3: '$90', A4: 'Deli', B4: '$150', A5: 'Drinks', B5: '$60', A7: 'Budget', B7: '$500', A8: 'Typical bill' },
            ['B8'])
        },
        steps: [
          { say: 'First tool: AVERAGE finds the mean of a list: the total shared out evenly. Click B8.', do: { click: 'cell:B8' }, then: { active: at('B8'), edit: at('B8') } },
          { say: 'It works like SUM, with a different word. Type:', point: 'cell:B8', do: { type: '=AVERAGE(' }, then: { formula: '=AVERAGE(' } },
          { say: 'Drag over the bills, from B3 down to B5.', do: { drag: ['B3', 'B5'] }, then: { formula: '=AVERAGE(B3:B5', range: 'B3:B5' } },
          { say: 'Close it with ) and press Enter. Now you try Task 5.', point: 'fbar', show: { edit: at('B8'), formula: '=AVERAGE(B3:B5)', range: 'B3:B5' }, happy: true }
        ]
      },

      {
        id: 'left',
        title: 'Task 6: what is left',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([2, 3, 4, 5, 7, 8],
            { A2: 'Bills', A3: 'Bakery', B3: '$90', A4: 'Deli', B4: '$150', A5: 'Drinks', B5: '$60', A7: 'Budget', B7: '$500', A8: 'Money left' },
            ['B8'])
        },
        steps: [
          { say: 'To see what is left, start with the budget. Click B8.', do: { click: 'cell:B8' }, then: { active: at('B8'), edit: at('B8') } },
          { say: 'Second tool: to take away, use the minus sign. Money left is the budget, minus all the bills.', point: 'fbar', show: { edit: at('B8'), formula: '=B7-SUM(B3:B5)', range: 'B3:B5' } },
          { say: 'Press Enter to keep it. Now you try Task 6.', point: 'fbar', happy: true }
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
        title: 'Two tools for the challenge',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([2, 3, 4, 5, 7, 8],
            { A2: 'Bills', A3: 'Bakery', B3: '$90', A4: 'Deli', B4: '$150', A5: 'Drinks', B5: '$60', A7: 'Budget', B7: '$500', A8: 'Typical bill' },
            ['B8'])
        },
        steps: [
          { say: 'First tool: AVERAGE finds the mean of a list: the total shared out evenly. Click B8.', do: { click: 'cell:B8' }, then: { active: at('B8'), edit: at('B8') } },
          { say: 'It works like SUM, with a different word. Type:', point: 'cell:B8', do: { type: '=AVERAGE(' }, then: { formula: '=AVERAGE(' } },
          { say: 'Drag over the bills, from B3 down to B5.', do: { drag: ['B3', 'B5'] }, then: { formula: '=AVERAGE(B3:B5', range: 'B3:B5' } },
          { say: 'Second tool: to take away, use the minus sign. Money left is the budget, minus all the bills.', point: 'fbar', show: { edit: at('B8'), formula: '=B7-SUM(B3:B5)', range: 'B3:B5' } },
          { say: 'That is everything. The clock only starts when you press Download. Good luck!', happy: true }
        ]
      }
    ]
  };
})();
