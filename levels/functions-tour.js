/* EVERYDAY FUNCTIONS WALKTHROUGHS: what Pip says and shows. Simple words, one action per step.
   The "file" lines are worded exactly like the first day's, so they share its recordings. */
(function () {
  'use strict';

  const warmup = (rows, cells, yellow) => ({ cols: [['A', 150], ['B', 100], ['C', 100], ['D', 100]], rows, cells, yellow });
  const at = ref => 'Warm-up!' + ref;
  const sales = { A4: 'Task 1', A5: 'Monday', B5: '$210', A6: 'Tuesday', B6: '$180', A7: 'Wednesday', B7: '$340', A8: 'Thursday', B8: '$260', A9: 'Friday', B9: '$410', A10: 'Best day' };

  // One "type the function, drag the list, close it" lesson.
  const walk = ({ cell, fn, from, to, answer, first, why, last }) => [
    { say: `${first} Click the yellow cell ${cell}.`, do: { click: 'cell:' + cell }, then: { active: at(cell), edit: at(cell) } },
    { say: why, point: 'cell:' + cell, do: { type: `=${fn}(` }, then: { formula: `=${fn}(` } },
    { say: `Drag from ${from} down to ${to}, then let go.`, do: { drag: [from, to] }, then: { formula: `=${fn}(${from}:${to}`, range: `${from}:${to}` } },
    { say: 'Close the bracket.', point: 'fbar', do: { type: ')' }, then: { formula: `=${fn}(${from}:${to})` } },
    { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', range: null, values: { [at(cell)]: answer } } },
    { say: last, point: 'cell:' + cell, happy: true }
  ];

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.functions = {
    tabs: ['Warm-up'],
    sheets: {
      'Warm-up': warmup([4, 5, 6, 7, 8, 9, 10], sales, ['B10'])
    },

    chapters: [
      {
        id: 'basics',
        title: 'Ask a list a question',
        sheet: 'Warm-up',
        steps: [
          { say: 'Pip here! A function is a short word that does a job for you.' },
          { say: 'Here is a week of sales. Reading it yourself is fine for five numbers. Not for five thousand.', show: { glow: ['Warm-up!B5', 'Warm-up!B6', 'Warm-up!B7', 'Warm-up!B8', 'Warm-up!B9'] } },
          { say: 'Every function is shaped the same: = , the word, then the list inside brackets.', show: { glow: [] } },
          { say: 'Learn one and you have learned them all. Let\'s start with the biggest.', happy: true }
        ]
      },

      {
        id: 'max',
        title: 'Task 1: MAX, the biggest',
        sheet: 'Warm-up',
        steps: walk({
          cell: 'B10', fn: 'MAX', from: 'B5', to: 'B9', answer: '$410',
          first: 'We want the best day.',
          why: 'MAX means the biggest number in the list. Type:',
          last: 'Friday won, with $410. Now you try Task 1.'
        })
      },

      {
        id: 'min',
        title: 'Task 2: MIN, the smallest',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([12, 13, 14, 15, 16, 17, 18], { A12: 'Task 2', A13: 'Order 1', B13: '9', A14: 'Order 2', B14: '6', A15: 'Order 3', B15: '14', A16: 'Order 4', B16: '4', A17: 'Order 5', B17: '11', A18: 'Fastest (minutes)' }, ['B18'])
        },
        steps: walk({
          cell: 'B18', fn: 'MIN', from: 'B13', to: 'B17', answer: '4',
          first: 'Now the fastest order, in minutes.',
          why: 'MIN is the opposite of MAX: it finds the smallest. Type:',
          last: 'Four minutes was the fastest. Now you try Task 2.'
        })
      },

      {
        id: 'count',
        title: 'Task 3: COUNT the numbers',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([20, 21, 22, 23, 24, 25, 26, 27], { A20: 'Task 3', A21: 'Ava', B21: '$90', A22: 'Ben', B22: 'off', A23: 'Carla', B23: '$120', A24: 'Diego', B24: '$75', A25: 'Elena', B25: 'off', A26: 'Farid', B26: '$140', A27: 'Sales sent in' }, ['B27'])
        },
        steps: walk({
          cell: 'B27', fn: 'COUNT', from: 'B21', to: 'B26', answer: '4',
          first: 'How many people sent in a number?',
          why: 'COUNT counts the numbers and skips words like "off". Type:',
          last: 'Six people, but only four numbers. Now you try Task 3.'
        })
      },

      {
        id: 'counta',
        title: 'Task 4: COUNTA, anything filled in',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([29, 30, 31, 32, 33, 34, 35, 36], { A29: 'Task 4', A30: 'Ava', B30: 'Chips', A31: 'Ben', A32: 'Carla', B32: 'Fruit', A33: 'Diego', B33: 'Muffins', A34: 'Elena', A35: 'Farid', B35: 'Cookies', A36: 'Bringing a snack' }, ['B36'])
        },
        steps: walk({
          cell: 'B36', fn: 'COUNTA', from: 'B30', to: 'B35', answer: '4',
          first: 'These are words, so COUNT would say zero.',
          why: 'COUNTA, with an A, counts every cell that is not blank. Type:',
          last: 'Four snacks are coming. The two blanks were skipped. Now you try Task 4.'
        })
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
        title: 'One trick for the challenge',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([2, 3, 4, 5, 7], { A2: 'Drinks', A3: 'Latte', B3: '$5', A4: 'Chai', B4: '$4', A5: 'Mocha', B5: '$7', A7: 'Price gap' }, ['B7'])
        },
        steps: [
          { say: 'Functions can team up in one formula. Click B7.', do: { click: 'cell:B7' }, then: { active: at('B7'), edit: at('B7') } },
          { say: 'The gap is the biggest, take away the smallest. First the biggest. Type:', point: 'cell:B7', do: { type: '=MAX(B3:B5)' }, then: { formula: '=MAX(B3:B5)', range: 'B3:B5' } },
          { say: 'Now take away the smallest. Type:', point: 'fbar', do: { type: '-MIN(B3:B5)' }, then: { formula: '=MAX(B3:B5)-MIN(B3:B5)' } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', range: null, values: { [at('B7')]: '$3' } } },
          { say: 'That is everything. The clock only starts when you press Download. Good luck!', happy: true }
        ]
      }
    ]
  };
})();
