/* LEVEL 1 WALKTHROUGHS: what Pip says and shows. Simple words, one action per step. */
(function () {
  'use strict';

  const SUM = 'Expenses!$F$2:$F$61';
  const DEPT = 'Expenses!$B$2:$B$61';

  const expenses = {
    header: true,
    cols: [['A', 78], ['B', 100], ['C', 86], ['D', 100], ['E', 84], ['F', 80]],
    rows: [1, 2, 3, 4, 5, '…', 61],
    cells: {
      A1: 'Date', B1: 'Department', C1: 'Category', D1: 'Vendor', E1: 'Status', F1: 'Amount',
      A2: '10-03', B2: 'Sales', C2: 'Travel', D2: 'SkyHop Air', E2: 'Approved', F2: '$420',
      A3: '10-09', B3: 'IT', C3: 'Software', D3: 'Cloudnine', E3: 'Pending', F3: '$900',
      A4: '10-17', B4: 'Sales', C4: 'Events', D4: 'BrightHall', E4: 'Approved', F4: '$300',
      A5: '11-02', B5: 'HR', C5: 'Travel', D5: 'Metro Cabs', E5: 'Rejected', F5: '$150',
      A61: '12-28', B61: 'Sales', C61: 'Supplies', D61: 'InkWorks', E61: 'Approved', F61: '$180'
    }
  };

  const warmup = (rows, cells, yellow) => ({ cols: [['A', 150], ['B', 150], ['C', 40], ['D', 130]], rows, cells, yellow });

  // The steps that pick one whole column of the Expenses sheet and lock it.
  const pickColumn = (L, what, before) => [
    {
      say: `${what} Click ${L}2, the first one.`,
      do: { click: `cell:${L}2` },
      then: { formula: `${before}Expenses!${L}2`, range: `${L}2:${L}2` }
    },
    {
      say: 'Grab the whole column in one go: hold [[Ctrl]] and [[Shift]], then tap the down arrow [[↓]].',
      point: `cell:${L}61`,
      do: { key: 'Ctrl+Shift+↓' },
      then: { formula: `${before}Expenses!${L}2:${L}61`, range: `${L}2:${L}61` }
    },
    {
      say: 'Now glue it in place: press [[F4]]. The $ signs mean "do not move". (On some laptops, hold [[Fn]] too.)',
      point: 'fbar',
      do: { key: 'F4' },
      then: { formula: `${before}Expenses!$${L}$2:$${L}$61` }
    }
  ];

  const G1 = 'Warm-up!B6';
  const G2 = 'Warm-up!B11';
  const G3 = 'Warm-up!B15';
  const g2Start = `=SUMIFS(${SUM},${DEPT},B9`;
  const g3Start = `=SUMIFS(${SUM},${DEPT},A15`;

  const copyNames = ['Marketing', 'Sales', 'IT', 'Operations', 'HR'];
  const copyCells = { A14: 'Department', B14: 'Total', D14: 'Status to count', D15: 'Approved' };
  copyNames.forEach((n, i) => { copyCells['A' + (15 + i)] = n; });

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.sumifs = {
    tabs: ['Warm-up', 'Expenses'],
    sheets: {
      Expenses: expenses,
      'Warm-up': warmup([1, 2, 3, 4, 5, 6], { A1: 'Warm-up', A4: 'Task 1', A5: 'Department', B5: 'Sales', A6: 'Total spent' }, ['B6'])
    },

    chapters: [
      {
        id: 'basics',
        title: 'What is Excel?',
        sheet: 'Warm-up',
        steps: [
          { say: 'Hi, I\'m Pip! This is a spreadsheet: a big page made of little boxes. I\'ll walk you around.' },
          { say: 'Across the top, every column has a LETTER. This is column B.', point: 'col:B', show: { glow: ['Warm-up!B1', 'Warm-up!B2', 'Warm-up!B3', 'Warm-up!B4', 'Warm-up!B5', 'Warm-up!B6'] } },
          { say: 'Down the side, every row has a NUMBER. This is row 3.', point: 'row:3', show: { glow: ['Warm-up!A3', 'Warm-up!B3', 'Warm-up!C3', 'Warm-up!D3'] } },
          { say: 'Each box is called a CELL. Its name is the letter, then the number. Click cell B3.', show: { glow: [] }, do: { click: 'cell:B3' }, then: { active: 'Warm-up!B3' } },
          { say: 'You got it! Now find cell D5.', do: { click: 'cell:D5' }, then: { active: 'Warm-up!D5' } },
          { say: 'One file can hold many pages, called SHEETS. Click the Expenses tab at the bottom.', do: { click: 'tab:Expenses' }, then: { sheet: 'Expenses', active: null } },
          { say: 'This is a list of money the company spent. Each row is one thing somebody bought.', point: 'cell:F2', show: { glow: ['Expenses!A2', 'Expenses!B2', 'Expenses!C2', 'Expenses!D2', 'Expenses!E2', 'Expenses!F2'] } },
          { say: 'Your boss asks: "How much did SALES spend?" Only the Sales rows count. See them light up?', point: 'cell:B4', show: { glow: ['Expenses!B2', 'Expenses!F2', 'Expenses!B4', 'Expenses!F4', 'Expenses!B61', 'Expenses!F61'] } },
          { say: 'SUMIFS does that for you. SUM means add. IFS means "only if it matches". Ready to build one?', happy: true }
        ]
      },

      {
        id: 'first',
        title: 'Task 1: your first total',
        sheet: 'Warm-up',
        steps: [
          { say: 'The yellow box is where your answer goes. Click cell B6.', do: { click: 'cell:B6' }, then: { active: G1, edit: G1 } },
          { say: 'Every formula starts with = . Type this:', point: 'cell:B6', do: { type: '=SUMIFS(' }, then: { formula: '=SUMIFS(' } },
          { say: 'SUMIFS asks three things. First: WHAT should I add? The money lives on another sheet. Click the Expenses tab.', do: { click: 'tab:Expenses' }, then: { sheet: 'Expenses' } },
          ...pickColumn('F', 'Money is in column F (Amount).', '=SUMIFS('),
          { say: 'Type a comma. A comma means "next question, please".', point: 'fbar', do: { type: ',' }, then: { formula: `=SUMIFS(${SUM},`, range: null } },
          ...pickColumn('B', 'Second: WHERE should I look? Department names are in column B.', `=SUMIFS(${SUM},`),
          { say: 'Another comma.', point: 'fbar', do: { type: ',' }, then: { formula: `=SUMIFS(${SUM},${DEPT},`, range: null } },
          { say: 'Third: WHO should I look for? The name is in cell B5 of the Warm-up sheet. Just type B5 and close with ) .', point: 'fbar', do: { type: 'B5)' }, then: { formula: `=SUMIFS(${SUM},${DEPT},B5)` } },
          { say: 'Finished! Press [[Enter]] and watch the yellow box.', point: 'fbar', do: { key: 'Enter' }, then: { sheet: 'Warm-up', edit: null, formula: '', range: null, values: { [G1]: '$8,460' } } },
          { say: 'You did it! Excel added every Sales row, even the tucked-away ones.', point: 'cell:B6', happy: true }
        ]
      },

      {
        id: 'two',
        title: 'Task 2: two rules at once',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([8, 9, 10, 11], { A8: 'Task 2', A9: 'Department', B9: 'Sales', A10: 'Category', B10: 'Travel', A11: 'Total spent' }, ['B11'])
        },
        steps: [
          { say: 'Now two rules: it must be Sales AND it must be Travel. Click the yellow cell B11.', do: { click: 'cell:B11' }, then: { active: G2, edit: G2 } },
          { say: 'It starts just like Task 1: the money, the department column, then the name in B9. I wrote that part for you.', point: 'fbar', show: { formula: g2Start } },
          { say: 'For a second rule, add two more things. Type a comma.', point: 'fbar', do: { type: ',' }, then: { formula: `${g2Start},` } },
          { say: 'WHERE should I look this time? Click the Expenses tab.', do: { click: 'tab:Expenses' }, then: { sheet: 'Expenses' } },
          ...pickColumn('C', 'Categories are in column C.', `${g2Start},`),
          { say: 'WHAT should it say? That is in cell B10. Type a comma, B10, and ) .', point: 'fbar', do: { type: ',B10)' }, then: { formula: `${g2Start},Expenses!$C$2:$C$61,B10)`, range: null } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { sheet: 'Warm-up', edit: null, formula: '', values: { [G2]: '$2,130' } } },
          { say: 'Only rows that passed BOTH rules were added. Now you try Task 2.', point: 'cell:B11', happy: true }
        ]
      },

      {
        id: 'copy',
        title: 'Task 3: write once, copy down',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([14, 15, 16, 17, 18, 19], copyCells, ['B15', 'B16', 'B17', 'B18', 'B19'])
        },
        steps: [
          { say: 'Five departments need totals. You only write ONE formula. Click B15.', do: { click: 'cell:B15' }, then: { active: G3, edit: G3 } },
          { say: 'I wrote the start. Look: A15 has NO $ signs. That is on purpose, so it can move down to the next name.', point: 'fbar', show: { formula: g3Start } },
          { say: 'We only want Approved money. Type a comma.', point: 'fbar', do: { type: ',' }, then: { formula: `${g3Start},` } },
          { say: 'WHERE is the status written? Click the Expenses tab.', do: { click: 'tab:Expenses' }, then: { sheet: 'Expenses' } },
          ...pickColumn('E', 'Status is in column E.', `${g3Start},`),
          { say: 'The word Approved sits in D15, and every row must use that same box. Glue it with $ signs. Type this:', point: 'fbar', do: { type: ',$D$15)' }, then: { formula: `${g3Start},Expenses!$E$2:$E$61,$D$15)`, range: null } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { sheet: 'Warm-up', edit: null, formula: '', values: { [G3]: '$5,210' } } },
          {
            say: 'Magic time. B15 has a tiny square in its corner. Hold it, drag down to B19, and let go.',
            show: { active: G3 },
            do: { fill: 'B19' },
            then: { range: 'B15:B19', values: { 'Warm-up!B16': '$3,905', 'Warm-up!B17': '$4,480', 'Warm-up!B18': '$2,760', 'Warm-up!B19': '$3,120' } }
          },
          { say: 'One formula, five answers! Now you try Task 3.', point: 'cell:B19', happy: true }
        ]
      },

      {
        id: 'file',
        title: 'Using your real file',
        sheet: 'Warm-up',
        steps: [
          { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true, active: null, values: { [G1]: '' } }, do: { click: 'bar' }, then: { bar: false } },
          { say: 'After you fill the yellow cells, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
          { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
        ]
      },

      {
        id: 'tricks',
        title: 'Two tricks for the challenge',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([2, 3, 4, 5, 7, 8],
            { A2: 'Practice grid', B2: 'Travel', D2: 'Events', A3: 'Sales', A4: 'IT', A5: 'HR', A7: 'Smallest amount', B7: '$500' },
            ['B3', 'B4', 'B5', 'D3', 'D4', 'D5', 'B8'])
        },
        steps: [
          { say: 'Trick 1 is for grids. Names run DOWN column A. Categories run ACROSS row 2.', point: 'cell:B3', show: { glow: ['Warm-up!A3', 'Warm-up!A4', 'Warm-up!A5', 'Warm-up!B2', 'Warm-up!D2'] } },
          { say: 'A $ glues only what comes right after it. To keep looking in column A, glue the letter. Type:', point: 'cell:A3', do: { type: '$A3' } },
          { say: 'To keep looking in row 2, glue the number. Type:', point: 'cell:B2', do: { type: 'B$2' } },
          { say: 'Use those two inside your SUMIFS, and one formula can be copied across AND down.', point: 'cell:D5', happy: true },
          { say: 'Trick 2 is for "at least". Put >= in quotes, then & to stick the cell on. B7 holds the smallest amount. Type:', point: 'cell:B7', show: { glow: ['Warm-up!B7'] }, do: { type: '">="&B7' } },
          { say: '"At most" is the same with <= . To pick dates BETWEEN two days, check the Date column twice: once with >= and once with <= .', happy: true },
          { say: 'That is everything. The clock only starts when you press Download. Good luck!', show: { glow: [] }, happy: true }
        ]
      }
    ]
  };
})();
