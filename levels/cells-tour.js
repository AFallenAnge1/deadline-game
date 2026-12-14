/* MAKE IT LOOK RIGHT WALKTHROUGHS. The "file" lines are worded like the first day's, to share its recordings. */
(function () {
  'use strict';

  const cols = [['A', 120], ['B', 92], ['C', 92]];
  const list = { cols, cells: { A1: 'Item', B1: 'Price', C1: 'Sold', A2: 'Honey', B2: 8, C2: 12, A3: 'Jam', B3: 5, C3: 20, A4: 'Soap', B4: 4, C4: 9 } };
  const scores = { cols, cells: { A1: 'Name', B1: 'Score', A2: 'Ava', B2: 0.9, A3: 'Ben', B3: 0.75, A4: 'Carla', B4: 0.6 } };
  const mails = { cols: [['A', 90], ['B', 80]], cells: { A1: 'Name', B1: 'Email', A2: 'Ava', B2: 'alexandra.montgomery@mail.com', A3: 'Ben', B3: 'bartholomew.ellison@mail.com' } };
  const chapter = (id, title, sheet, steps) => ({ id, title, sheet: 'Warm-up', sheets: { 'Warm-up': sheet }, steps });

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.cells = {
    tools: 'format',
    tabs: ['Warm-up'],
    sheets: { 'Warm-up': list },

    chapters: [
      chapter('basics', 'Looks are not values', list, [
        { say: 'Pip here! A sheet can be perfectly right and still be hard to read.' },
        { say: 'Formatting changes only how a cell looks. The number inside never changes.', point: 'cell:B2' },
        { say: 'You always do it the same way: select the cells first, then press the button.', point: 'tool:bold', happy: true }
      ]),

      chapter('heading', 'Task 1: headings', list, [
        { say: 'Select the three headings: hold on A1 and drag to C1.', do: { drag: ['A1', 'C1'] }, then: { range: 'A1:C1' } },
        { say: 'Now click Bold.', do: { click: 'tool:bold' }, then: { op: ['A1:C1', 'bold'] } },
        { say: 'And give them a fill color.', do: { click: 'tool:fill' }, then: { op: ['A1:C1', 'fill'] } },
        { say: 'Now the eye knows where the list starts. Now you try Task 1.', point: 'cell:C1', happy: true }
      ]),

      chapter('money', 'Task 2: money', list, [
        { say: 'These prices are just bare numbers. Drag from B2 to B4.', do: { drag: ['B2', 'B4'] }, then: { range: 'B2:B4' } },
        { say: 'Click the dollar button. Excel calls this the Accounting format.', do: { click: 'tool:currency' }, then: { op: ['B2:B4', 'currency'] } },
        { say: 'Same numbers, and now nobody has to guess what they are. Now you try Task 2.', point: 'cell:B4', happy: true }
      ]),

      chapter('percent', 'Task 3: percents', scores, [
        { say: 'A score of 0.9 means ninety percent. Drag from B2 to B4.', do: { drag: ['B2', 'B4'] }, then: { range: 'B2:B4' } },
        { say: 'Click the percent button.', do: { click: 'tool:percent' }, then: { op: ['B2:B4', 'percent'] } },
        { say: 'Excel multiplied nothing. It only shows the same number differently. Now you try Task 3.', point: 'cell:B4', happy: true }
      ]),

      chapter('width', 'Task 4: cut-off words', mails, [
        { say: 'These email addresses do not fit. Drag from B2 to B3.', do: { drag: ['B2', 'B3'] }, then: { range: 'B2:B3' } },
        { say: 'Press AutoFit Width. In real Excel, double-click the line beside the column letter.', do: { click: 'tool:widen' }, then: { op: ['B2:B3', 'widen'], range: null } },
        { say: 'Every letter shows. Now you try Task 4.', point: 'cell:B3', happy: true }
      ]),

      chapter('file', 'Using your real file', list, [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', list, [
        { say: 'Three habits: select first, format second, and never retype a number to dress it up.' },
        { say: 'If something looks odd, press Control and Z to undo.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
