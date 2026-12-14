/* TABLES, PART TWO WALKTHROUGHS. */
(function () {
  'use strict';

  const cols = [['A', 70], ['B', 90], ['C', 70], ['D', 70], ['E', 80], ['F', 30], ['G', 30], ['H', 80], ['I', 60]];
  const cells = {
    A1: 'Order', B1: 'Item', C1: 'Units', D1: 'Price', A2: 901, B2: 'Tents', C2: 3, D2: 40, A3: 902, B3: 'Maps', C3: 10, D3: 4, A4: 903, B4: 'Boots', C4: 5, D4: 30,
    H1: 'Old code', I1: 'Qty', H2: 'K-11', I2: 4, H3: 'K-12', I3: 9
  };
  const state = XQTools.from(cells, cols);
  state.tables = [{ name: 'Orders', from: 1, to: 4, last: 4, style: 'Medium 2' }, { name: 'OldCodes', from: 8, to: 9, last: 3, style: 'Medium 2' }];
  const orders = { cols, cells, state };
  const chapter = (id, title, steps) => ({ id, title, sheet: 'Orders', steps });
  const one = (id, title, ask, tool, value, after, cell = 'A1') => chapter(id, title, [
    { say: ask, do: { click: 'tool:' + tool }, then: { op: value === undefined ? [cell, tool] : [cell, tool, value] } },
    { say: after, point: 'cell:' + cell.replace('=', 'A'), happy: true }
  ]);

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.tables2 = {
    tools: 'tables2',
    tabs: ['Orders'],
    sheets: { Orders: orders },

    chapters: [
      chapter('basics', 'Changing a table', [
        { say: 'Pip here! A table can grow, shrink and change its look without falling apart.', point: 'cell:A1' },
        { say: 'In Excel, click inside a table and a Table Design tab appears.' },
        { say: 'The buttons above the sheet stand in for it here.', point: 'tool:tablestyle', happy: true }
      ]),

      one('style', 'Task 1: a new style', 'Pick a style. I chose Medium 4. In Excel: Table Design, Table Styles.', 'tablestyle', 'Medium 4', 'New colors, same data. Now you try Task 1.'),
      one('bandcols', 'Task 2: banded columns', 'Tick Banded Columns, on Table Design.', 'bandcols', undefined, 'Every other column is shaded. Now you try Task 2.'),
      one('firstcol', 'Task 3: first column', 'Tick First Column, on Table Design.', 'firstcol', undefined, 'The first column stands out. Now you try Task 3.'),
      one('addrow', 'Task 4: a late order', 'Add a row. In Excel you just type under the table.', 'addrow', '904, Flasks, 2, 8', 'The table stretched to hold it. Now you try Task 4.'),

      chapter('delrow', 'Task 5: a cancelled order', [
        { say: 'Order 902 was cancelled. Click a cell in its row, B3.', do: { click: 'cell:B3' }, then: { active: 'Orders!B3' } },
        { say: 'Delete Table Row. In Excel: right-click, Delete, Table Rows.', do: { click: 'tool:delrow' }, then: { op: ['B3', 'delrow'], active: null } },
        { say: 'The rows below moved up. Now you try Task 5.', point: 'cell:A3', happy: true }
      ]),

      one('addcol', 'Task 6: a new column', 'Add a column headed Total. In Excel: type the heading right beside the table.', 'addcol', 'Total', 'The table took it in. Now you try Task 6.'),

      chapter('structured', 'Task 7: formulas with names', [
        { say: 'First, a column to fill. Add Total.', do: { click: 'tool:addcol' }, then: { op: ['A1', 'addcol', 'Total'] } },
        { say: 'Now one formula with column names: Units times Price. The at sign means this row.', do: { click: 'tool:structured' }, then: { op: ['A1', 'structured', '=[@Units]*[@Price]'] } },
        { say: 'One formula filled every row. Now you try Task 7.', point: 'cell:E2', happy: true }
      ]),

      chapter('convert', 'Task 8: back to a range', [
        { say: 'Click a cell in the small table, H1.', do: { click: 'cell:H1' }, then: { active: 'Orders!H1' } },
        { say: 'Convert to Range, on Table Design.', do: { click: 'tool:convert' }, then: { op: ['H1', 'convert'], active: null } },
        { say: 'Plain cells again, nothing lost. Now you try Task 8.', point: 'cell:H1', happy: true }
      ]),

      chapter('file', 'Using your real file', [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', [
        { say: 'Two tables live on the Orders sheet. Click inside the one you mean.' },
        { say: 'Delete Table Rows removes a row. Clearing only empties it.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
