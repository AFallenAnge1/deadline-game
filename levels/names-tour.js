/* NAMES, LINKS AND VIEWS WALKTHROUGHS. */
(function () {
  'use strict';

  const prices = {
    cols: [['A', 110], ['B', 80], ['C', 80], ['D', 40], ['E', 170]],
    cells: { A1: 'Item', B1: 'Cost', C1: 'Price', A2: 'Bagel', B2: 1, C2: 2.5, A3: 'Scone', B3: 1.5, C3: 3, A4: 'Muffin', B4: 1, C4: 2 }
  };
  const chapter = (id, title, steps) => ({ id, title, sheet: 'Prices', steps });
  // Click a cell, press one button.
  const one = (id, title, cell, ask, press, tool, value, after) => chapter(id, title, [
    { say: ask, do: { click: 'cell:' + cell }, then: { active: 'Prices!' + cell } },
    { say: press, do: { click: 'tool:' + tool }, then: { op: value === undefined ? [cell, tool] : [cell, tool, value], active: null } },
    { say: after, point: 'cell:' + cell, happy: true }
  ]);

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.names = {
    tools: 'names',
    tabs: ['Prices'],
    sheets: { Prices: prices },

    chapters: [
      chapter('basics', 'Finding your way', [
        { say: 'Pip here! A workbook is easier to use when things have names and labels.', point: 'cell:A1' },
        { say: 'Today you name cells, add links, and change how the sheet looks to you.' },
        { say: 'The buttons above the sheet stand in for Excel\'s. I will say where each one lives.', point: 'tool:defname', happy: true }
      ]),

      chapter('defname', 'Task 1: name a range', [
        { say: 'Drag from C2 to C4, the prices.', do: { drag: ['C2', 'C4'] }, then: { range: 'C2:C4' } },
        { say: 'Name it Prices. In Excel: type in the Name Box, left of the formula bar, then press Enter.', do: { click: 'tool:defname' }, then: { op: ['C2:C4', 'defname', 'Prices'], range: null } },
        { say: 'Those three cells now answer to Prices. Now you try Task 1.', point: 'cell:C2', happy: true }
      ]),

      one('use', 'Task 2: use the name', 'E2', 'Click E2.', 'I will type a formula with the name: SUM of Prices.', 'formula', '=SUM(C2:C4)', 'In Excel you type the name inside SUM, not the cells. Now you try Task 2.'),
      one('link', 'Task 3: add a link', 'E4', 'Click E4.', 'Add a link. In Excel: Control and K, then type the address.', 'link', 'https://www.example.com', 'Blue and underlined means you can click it. Now you try Task 3.'),
      one('unlink', 'Task 4: remove a link', 'A1', 'Click A1. In real Excel you right-click a link, because a plain click follows it.', 'Remove Hyperlink.', 'unlink', undefined, 'The word stays, the link is gone. Now you try Task 4.'),
      one('title', 'Task 5: title the file', 'A1', 'Click any cell, say A1.', 'Set the Title. In Excel: File, Info, Add a title.', 'title', 'Bakery Prices', 'The bar above the sheet shows it. Now you try Task 5.'),
      one('formulas', 'Task 6: show the working', 'A1', 'Click any cell.', 'Show Formulas, on the Formulas tab.', 'showformulas', undefined, 'Answers hide, formulas show. Now you try Task 6.'),
      one('layoutview', 'Task 7: Page Layout view', 'A1', 'Click any cell.', 'Page Layout view, on the View tab.', 'layoutview', undefined, 'You now see it as pages. Now you try Task 7.'),
      one('gridlines', 'Task 8: no gridlines', 'A1', 'Click any cell.', 'Untick Gridlines, on the View tab.', 'gridlines', undefined, 'A clean page. Now you try Task 8.'),

      chapter('file', 'Using your real file', [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', [
        { say: 'Do every job on the Prices sheet, not the task sheet.' },
        { say: 'Right-click to remove a link. Clicking it just follows it.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
