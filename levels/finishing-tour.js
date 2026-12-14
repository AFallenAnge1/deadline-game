/* FINISHING TOUCHES walkthroughs. */
(function () {
  'use strict';

  const report = {
    cols: [['A', 90], ['B', 60], ['C', 60], ['D', 40], ['E', 70], ['F', 40], ['G', 60], ['H', 60], ['I', 60]],
    cells: {
      A1: 'Item', B1: 'Jan', C1: 'Feb', A2: 'Latte', B2: 90, C2: 120, A3: 'Scone', B3: 40, C3: 65, A4: 'Soup', B4: 130, C4: 80,
      E1: 'Budget', E2: 500, E3: 650, E4: 800, G1: 'Code', H1: 'Old', I1: 'Qty', G2: 'S-1', H2: 'x1', I2: 12, G3: 'S-2', H3: 'x2', I3: 30
    }
  };
  const chapter = (id, title, steps) => ({ id, title, sheet: 'Report', steps });
  const drag = (id, title, ask, from, to, press, tool, after) => chapter(id, title, [
    { say: ask, do: { drag: [from, to] }, then: { range: `${from}:${to}` } },
    { say: press, do: { click: 'tool:' + tool }, then: { op: [`${from}:${to}`, tool], range: null } },
    { say: after, point: `cell:${from}`, happy: true }
  ]);
  const click = (id, title, ask, cell, press, tool, value, after) => chapter(id, title, [
    { say: ask, do: { click: 'cell:' + cell }, then: { active: 'Report!' + cell } },
    { say: press, do: { click: 'tool:' + tool }, then: { op: value === undefined ? [cell, tool] : [cell, tool, value], active: null } },
    { say: after, point: `cell:${cell}`, happy: true }
  ]);

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.finishing = {
    tools: 'finishing',
    tabs: ['Report'],
    sheets: { Report: report },

    chapters: [
      chapter('basics', 'The last ten minutes', [
        { say: 'Pip here! A good report gets a few last touches before anyone sees it.', point: 'cell:A1' },
        { say: 'The buttons above the sheet stand in for Excel\'s. I will say where each one really lives.', point: 'tool:databars', happy: true }
      ]),

      drag('databars', 'Task 1: data bars', 'Drag from C2 to C4, the Feb numbers.', 'C2', 'C4', 'Data Bars. In Excel: Home, Conditional Formatting, Data Bars.', 'databars', 'Longer bar, bigger number. Now you try Task 1.'),

      drag('clearrules', 'Task 2: remove a rule', 'Drag from B2 to B4.', 'B2', 'B4', 'Clear Rules. In Excel: Conditional Formatting, Clear Rules.', 'clearrules', 'The rule is gone and the numbers stayed. Now you try Task 2.'),

      chapter('margins', 'Task 3: margins', [
        { say: 'Narrow Margins. In Excel: Page Layout, Margins, Narrow.', do: { click: 'tool:margins' }, then: { op: ['A1', 'margins'] } },
        { say: 'More of the sheet fits on a page. Now you try Task 3.', point: 'cell:A1', happy: true }
      ]),

      click('note', 'Task 4: a note', 'Click C2.', 'C2', 'New Note. In Excel: right-click the cell.', 'note', 'Checked', 'The red corner shows there is a note. Now you try Task 4.'),

      click('delcolumn', 'Task 5: a table column', 'Click H2, under Old.', 'H2', 'Delete Table Column. In Excel: right-click, Delete, Table Columns.', 'delcolumn', undefined, 'Only the table lost a column. Now you try Task 5.'),

      click('totalavg', 'Task 6: an average total', 'Click G2, inside the table.', 'G2', 'Total Row. In Excel: tick it on Table Design, then pick Average in the total cell.', 'totalavg', undefined, 'A total row can average, count and more. Now you try Task 6.'),

      chapter('goto', 'Task 7: jump to a name', [
        { say: 'Press F5 and pick Budget. This button does it here.', do: { click: 'tool:gotoname' }, then: { op: ['A1', 'gotoname', 'Budget'] } },
        { say: 'The named cells are selected. Now you try Task 7.', point: 'cell:E2', happy: true }
      ]),

      chapter('file', 'Using your real file', [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', [
        { say: 'Jump to the name last, then save without clicking anywhere else.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
