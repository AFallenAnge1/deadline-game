/* PAPER TO SPREADSHEET WALKTHROUGHS: what Pip says and shows. Simple words, one action per step. */
(function () {
  'use strict';

  const grid = (rows, cells, yellow) => ({ cols: [['A', 190], ['B', 100], ['C', 100], ['D', 100]], rows, cells, yellow });
  const at = ref => 'Warm-up!' + ref;
  const napkin = [
    'Rosa\'s napkin:', 'Lamp: 3 sold, $12.50 each', 'Books: 6 sold, $4.00 each'
  ];

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.paper = {
    tabs: ['Warm-up'],
    sheets: {
      'Warm-up': grid([1, 2, 3, 4, 5, 6, 7], { A1: 'Warm-up', A2: napkin[0], A3: napkin[1], A4: napkin[2], A6: 'Item', B6: 'How many', C6: 'Price', A7: 'Lamp', B7: '3', C7: '12.50' }, [])
    },

    chapters: [
      {
        id: 'basics',
        title: 'From napkin to grid',
        sheet: 'Warm-up',
        steps: [
          { say: 'Rosa wrote her garage sale on a napkin. Paper is easy: you can write anywhere. Excel is tidier.', show: { glow: ['A2', 'A3', 'A4'].map(at) } },
          { say: 'A tidy sheet starts with HEADINGS: one word per box, side by side in one row.', point: 'row:6', show: { glow: ['A6', 'B6', 'C6'].map(at) } },
          { say: 'Under the headings, every THING gets its own row.', point: 'row:7', show: { glow: ['A7', 'B7', 'C7'].map(at) } },
          { say: 'And every FACT gets its own box. "Lamp: 3 sold, $12.50 each" is three facts, so it becomes three boxes: Lamp, 3 and 12.50.', show: { glow: ['A7', 'B7', 'C7'].map(at) } },
          { say: 'Let\'s build one together. Task 1 is the headings.', happy: true, show: { glow: [] } }
        ]
      },

      {
        id: 'heads',
        title: 'Task 1: headings first',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': grid([1, 2, 3, 4, 5, 6], { A1: 'Warm-up', A2: 'Task 1', A3: napkin[0], A4: 'name, how many sold, and the price' }, ['A6', 'B6', 'C6'])
        },
        steps: [
          { say: 'The napkin needs three columns: the item, how many, and the price. Click the first yellow box, A6.', do: { click: 'cell:A6' }, then: { active: at('A6'), edit: at('A6') } },
          { say: 'Type the first heading.', point: 'cell:A6', do: { type: 'Item' }, then: { formula: 'Item' } },
          { say: 'Press [[Tab]] to keep it and move one box to the right.', point: 'fbar', do: { key: 'Tab' }, then: { edit: at('B6'), active: at('B6'), formula: '', values: { [at('A6')]: 'Item' } } },
          { say: 'Type the second heading.', point: 'cell:B6', do: { type: 'How many' }, then: { formula: 'How many' } },
          { say: 'Tab again.', point: 'fbar', do: { key: 'Tab' }, then: { edit: at('C6'), active: at('C6'), formula: '', values: { [at('B6')]: 'How many' } } },
          { say: 'And the last one.', point: 'cell:C6', do: { type: 'Price' }, then: { formula: 'Price' } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', values: { [at('C6')]: 'Price' }, active: at('C7') } },
          { say: 'Three headings, side by side. Now you try Task 1.', point: 'cell:A6', happy: true }
        ]
      },

      {
        id: 'rows',
        title: 'Task 2: one row for each thing',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': grid([8, 9, 10, 11, 12], { A8: 'Task 2', A9: 'Lamp: 3 sold, $12.50 each', A11: 'Item', B11: 'How many', C11: 'Price' }, ['A12', 'B12', 'C12'])
        },
        steps: [
          { say: 'One line of the napkin becomes one row. This line has three facts: Lamp, 3, and 12.50. Click A12.', point: 'cell:A12', do: { click: 'cell:A12' }, then: { active: at('A12'), edit: at('A12') } },
          { say: 'First fact: the item.', point: 'cell:A12', do: { type: 'Lamp' }, then: { formula: 'Lamp' } },
          { say: '[[Tab]] to the next box.', point: 'fbar', do: { key: 'Tab' }, then: { edit: at('B12'), active: at('B12'), formula: '', values: { [at('A12')]: 'Lamp' } } },
          { say: 'How many sold. Type just the number, no words after it. Excel can only add numbers.', point: 'cell:B12', do: { type: '3' }, then: { formula: '3' } },
          { say: '[[Tab]] again.', point: 'fbar', do: { key: 'Tab' }, then: { edit: at('C12'), active: at('C12'), formula: '', values: { [at('B12')]: '3' } } },
          { say: 'The price, just the number.', point: 'cell:C12', do: { type: '12.50' }, then: { formula: '12.50' } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', values: { [at('C12')]: '12.50' }, active: at('C13') } },
          { say: 'One napkin line, one row, three boxes. Do every line of the napkin the same way. Now you try Task 2.', point: 'cell:A12', happy: true }
        ]
      },

      {
        id: 'total',
        title: 'Task 3: add it up',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': grid([14, 15, 16, 17, 18, 19], { A14: 'Task 3', A15: 'Item', B15: 'How many', C15: 'Price', A16: 'Lamp', B16: '3', C16: '$12.50', A17: 'Books', B17: '6', C17: '$4.00', A18: 'Fan', B18: '2', C18: '$9.00', A19: 'Total sold' }, ['B19'])
        },
        steps: [
          { say: 'How many things sold in all? Do not add it up in your head, and never type a total. Let a formula do it. Click B19.', do: { click: 'cell:B19' }, then: { active: at('B19'), edit: at('B19') } },
          { say: 'SUM adds a whole list. Type:', point: 'cell:B19', do: { type: '=SUM(' }, then: { formula: '=SUM(' } },
          { say: 'Drag over the How many numbers, from B16 down to B18.', do: { drag: ['B16', 'B18'] }, then: { formula: '=SUM(B16:B18', range: 'B16:B18' } },
          { say: 'Close the bracket.', point: 'fbar', do: { type: ')' }, then: { formula: '=SUM(B16:B18)' } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', range: null, values: { [at('B19')]: '11' } } },
          { say: 'If a number above changes, this total changes with it. Now you try Task 3.', point: 'cell:B19', happy: true }
        ]
      },

      {
        id: 'lines',
        title: 'Task 4: what each line made',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': grid([20, 21, 22, 23, 24], { A20: 'Task 4', A21: 'Item', B21: 'How many', C21: 'Price', D21: 'Cost', A22: 'Lamp', B22: '3', C22: '12.50', A23: 'Books', B23: '6', C23: '4.00', A24: 'Fan', B24: '2', C24: '9.00' }, ['D22', 'D23', 'D24'])
        },
        steps: [
          { say: 'Each line made how many TIMES the price. Click D22.', do: { click: 'cell:D22' }, then: { active: at('D22'), edit: at('D22') } },
          { say: 'Every formula starts with = . Type it:', point: 'cell:D22', do: { type: '=' }, then: { formula: '=' } },
          { say: 'Click how many, in B22.', do: { click: 'cell:B22' }, then: { formula: '=B22', range: 'B22:B22' } },
          { say: 'Times is a star in Excel. Type it.', point: 'fbar', do: { type: '*' }, then: { formula: '=B22*', range: null } },
          { say: 'Click the price, in C22.', do: { click: 'cell:C22' }, then: { formula: '=B22*C22', range: 'C22:C22' } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', range: null, values: { [at('D22')]: '37.50' } } },
          { say: 'Now copy it. D22 has a tiny square in its corner. Hold it, drag down to D24, and let go.', show: { active: at('D22') }, do: { fill: 'D24' }, then: { range: 'D22:D24', values: { [at('D23')]: '24.00', [at('D24')]: '18.00' } } },
          { say: 'Each row used its own numbers. Now you try Task 4.', point: 'cell:D24', happy: true }
        ]
      },

      {
        id: 'file',
        title: 'Using your real file',
        sheet: 'Warm-up',
        steps: [
          { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true, active: null }, do: { click: 'bar' }, then: { bar: false } },
          { say: 'The napkin lines are in the sheet, so you can read them while you type. After you fill the yellow cells, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
          { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
        ]
      },

      {
        id: 'tricks',
        title: 'Tidy rules for the challenge',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': grid([1, 2, 3, 4, 5, 6], { A1: 'Item', B1: 'How many', C1: 'Price', A2: 'Lamp', B2: '3 sold', C2: '12.50', A4: 'Books', B4: '6', C4: '4.00' }, [])
        },
        steps: [
          { say: 'Three tidy rules for the challenge. Look at this sheet. First: type numbers with NOTHING after them. "3 sold" is words, so Excel cannot add it.', show: { glow: [at('B2')] } },
          { say: 'Second: no blank rows in the middle of a list. This gap splits the list in two, and sorting and totals will miss Books.', show: { glow: ['A3', 'B3', 'C3'].map(at) } },
          { say: 'Third: headings go in the first row, and every column holds one kind of thing. Follow the napkin, and totals are always formulas. Good luck!', happy: true, show: { glow: ['A1', 'B1', 'C1'].map(at) } }
        ]
      }
    ]
  };
})();
