/* LOCKING WITH $ WALKTHROUGHS: what Pip says and shows. Simple words, one action per step.
   The "file" lines are worded exactly like the first day's, so they share its recordings. */
(function () {
  'use strict';

  const warmup = (rows, cells, yellow) => ({ cols: [['A', 150], ['B', 100], ['C', 100], ['D', 100]], rows, cells, yellow });
  const at = ref => 'Warm-up!' + ref;
  const enter = (cell, value) => ({ say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', range: null, values: { [at(cell)]: value } } });
  const pay = { A4: 'Task 1', A5: 'Pay per hour', B5: '$15', A6: 'Name', B6: 'Hours', C6: 'Pay', A7: 'Ava', B7: '10', A8: 'Ben', B8: '20', A9: 'Carla', B9: '30' };

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.references = {
    tabs: ['Warm-up'],
    sheets: {
      'Warm-up': warmup([4, 5, 6, 7, 8, 9], pay, ['C7', 'C8', 'C9'])
    },

    chapters: [
      {
        id: 'basics',
        title: 'Why copies go wrong',
        sheet: 'Warm-up',
        steps: [
          { say: 'Pip here! One pay rate, three people. Let\'s copy a formula the careless way and watch.' },
          { say: 'This first formula is right: Ava\'s hours times the rate.', show: { active: at('C7'), formula: '=B7*B5', mark: [1, 6], values: { [at('C7')]: '$150' }, glow: [at('B7'), at('B5')] } },
          { say: 'Copied down, BOTH names move. Ben\'s copy reads B6, which is a heading, not the rate. Broken!', show: { active: at('C8'), formula: '=B8*B6', mark: [1, 6], values: { [at('C8')]: '#VALUE!' }, glow: [at('B8')], bad: [at('B6')] } },
          { say: 'We need the hours to move, and the rate to stay. A dollar sign does that.', show: { glow: [], bad: [], mark: null, active: null }, happy: true }
        ]
      },

      {
        id: 'lock',
        title: 'Task 1: pin the rate',
        sheet: 'Warm-up',
        steps: [
          { say: 'Click the first yellow cell, C7.', do: { click: 'cell:C7' }, then: { active: at('C7'), edit: at('C7') } },
          { say: 'Start the formula. Type:', point: 'cell:C7', do: { type: '=' }, then: { formula: '=' } },
          { say: 'Click Ava\'s hours, in B7.', do: { click: 'cell:B7' }, then: { formula: '=B7', range: 'B7:B7' } },
          { say: 'Type the star, for times.', point: 'fbar', do: { type: '*' }, then: { formula: '=B7*', range: null } },
          { say: 'Now click the rate, in B5.', do: { click: 'cell:B5' }, then: { formula: '=B7*B5', range: 'B5:B5' } },
          { say: 'Here is the magic key. Press [[F4]] to pin B5 down.', point: 'fbar', do: { key: 'F4' }, then: { formula: '=B7*$B$5' } },
          enter('C7', '$150'),
          { say: 'Now hold the tiny square of C7, drag down to C9, and let go.', show: { active: at('C7') }, do: { fill: 'C9' }, then: { range: 'C7:C9', values: { [at('C8')]: '$300', [at('C9')]: '$450' } } },
          { say: 'Every copy moved down for the hours and stayed on the rate. Now you try Task 1.', point: 'cell:C9', happy: true }
        ]
      },

      {
        id: 'f4',
        title: 'Task 2: what the $ means',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([11, 12, 13, 14, 15, 16], { A11: 'Task 2', A12: 'Delivery fee', B12: '$5', A13: 'Order', B13: 'Food', C13: 'Total', A14: 'Order 1', B14: '$20', A15: 'Order 2', B15: '$35', A16: 'Order 3', B16: '$50' }, ['C14', 'C15', 'C16'])
        },
        steps: [
          { say: 'In $B$12, the first dollar sign holds the letter B. The second holds the row 12.' },
          { say: 'Click C14.', do: { click: 'cell:C14' }, then: { active: at('C14'), edit: at('C14') } },
          { say: 'The food, plus the fee. Type:', point: 'cell:C14', do: { type: '=B14+B12' }, then: { formula: '=B14+B12', range: 'B12:B12' } },
          { say: 'Press [[F4]] to lock the fee.', point: 'fbar', do: { key: 'F4' }, then: { formula: '=B14+$B$12' } },
          enter('C14', '$25'),
          { say: 'Drag the tiny square down to C16.', show: { active: at('C14') }, do: { fill: 'C16' }, then: { range: 'C14:C16', values: { [at('C15')]: '$40', [at('C16')]: '$55' } } },
          { say: 'One fee, three totals. Now you try Task 2.', point: 'cell:C16', happy: true }
        ]
      },

      {
        id: 'across',
        title: 'Task 3: copy sideways',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([18, 19, 20, 21, 22], { A18: 'Task 3', A19: 'Price per ticket', B19: '$8', A20: 'Day', B20: 'Friday', C20: 'Saturday', D20: 'Sunday', A21: 'Tickets sold', B21: '30', C21: '50', D21: '40', A22: 'Money made' }, ['B22', 'C22', 'D22'])
        },
        steps: [
          { say: 'This time the list runs sideways. Click B22.', do: { click: 'cell:B22' }, then: { active: at('B22'), edit: at('B22') } },
          { say: 'Tickets times price. Type:', point: 'cell:B22', do: { type: '=B21*B19' }, then: { formula: '=B21*B19', range: 'B19:B19' } },
          { say: 'Press [[F4]] to lock the price.', point: 'fbar', do: { key: 'F4' }, then: { formula: '=B21*$B$19' } },
          enter('B22', '$240'),
          { say: 'Hold the tiny square and drag to the right, to D22.', show: { active: at('B22') }, do: { fill: 'D22', across: true }, then: { range: 'B22:D22', values: { [at('C22')]: '$400', [at('D22')]: '$320' } } },
          { say: 'Sideways copies change the letter, and the lock held it still. Now you try Task 3.', point: 'cell:D22', happy: true }
        ]
      },

      {
        id: 'grid',
        title: 'Task 4: lock just half',
        sheet: 'Warm-up',
        sheets: {
          'Warm-up': warmup([24, 25, 26, 27, 28], { A24: 'Task 4', A25: 'Price / how many', B25: '2', C25: '5', D25: '10', A26: '$3', A27: '$4', A28: '$6' }, ['B26', 'C26', 'D26', 'B27', 'C27', 'D27', 'B28', 'C28', 'D28'])
        },
        steps: [
          { say: 'One formula can fill this whole chart. Click B26.', do: { click: 'cell:B26' }, then: { active: at('B26'), edit: at('B26') } },
          { say: 'The price is always in column A, so hold the A. Type:', point: 'cell:B26', do: { type: '=$A26' }, then: { formula: '=$A26', range: 'A26:A26' } },
          { say: 'The amount is always in row 25, so hold the 25. Type:', point: 'fbar', do: { type: '*B$25' }, then: { formula: '=$A26*B$25', range: 'B25:B25' } },
          enter('B26', '6'),
          { say: 'First copy down. Drag the tiny square to B28.', show: { active: at('B26') }, do: { fill: 'B28' }, then: { range: 'B26:B28', values: { [at('B27')]: '8', [at('B28')]: '12' } } },
          { say: 'Now drag the square to the right, to column D.', show: { active: at('B26') }, do: { fill: 'D26', across: true }, then: { range: 'B26:D28', values: { [at('C26')]: '15', [at('D26')]: '30', [at('C27')]: '20', [at('D27')]: '40', [at('C28')]: '30', [at('D28')]: '60' } } },
          { say: 'Nine answers from one formula. That is the whole trick. Now you try Task 4.', point: 'cell:D28', happy: true }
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
        title: 'Before the challenge',
        sheet: 'Warm-up',
        steps: [
          { say: 'Before you write a formula, ask one question: when I copy this, what must NOT move?' },
          { say: 'Put dollar signs on that, and only that.' },
          { say: 'The clock only starts when you press Download. Good luck!', happy: true }
        ]
      }
    ]
  };
})();
