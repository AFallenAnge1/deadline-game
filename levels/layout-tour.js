/* ROWS, CELLS AND LAYOUT WALKTHROUGHS. The "file" lines are worded like the first day's, to share its recordings. */
(function () {
  'use strict';

  const stock = {
    cols: [['A', 110], ['B', 70], ['C', 80], ['D', 70], ['E', 80], ['F', 70], ['G', 150]],
    cells: {
      A1: 'Item', B1: 'Units', C1: 'Old code', D1: 'Price', E1: 'Total', F1: 'In stock', G1: 'Notes',
      A2: 'Wood glue', B2: { v: 6, s: 'header' }, C2: 'X-204', D2: 3, E2: 18, F2: 'Yes', G2: 'Sells fastest on Saturday mornings',
      A3: 'Cable ties', B3: { v: 20, s: 'header' }, C3: 'X-511', D3: 2, E3: 40, F3: 'Yes', G3: 'Kept on the top shelf behind the counter'
    }
  };
  const chapter = (id, title, steps) => ({ id, title, sheet: 'Stock', steps });
  // Select by dragging, then press one button.
  const two = (id, title, ask, from, to, press, tool, op, after) => chapter(id, title, [
    { say: ask, do: { drag: [from, to] }, then: { range: `${from}:${to}` } },
    { say: press, do: { click: 'tool:' + tool }, then: { op, range: null } },
    { say: after, point: `cell:${from}`, happy: true }
  ]);

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.layout = {
    tools: 'layout',
    tabs: ['Stock'],
    sheets: { Stock: stock },

    chapters: [
      chapter('basics', 'Reshaping a sheet', [
        { say: 'Pip here! Sometimes the facts are right and the shape is wrong.', point: 'cell:A1' },
        { say: 'You can move whole rows and columns, and change how words sit in a cell.' },
        { say: 'The buttons above the sheet stand in for Excel\'s. I will tell you where each one really lives.', point: 'tool:insertrow', happy: true }
      ]),

      chapter('insertrow', 'Task 1: room for a title', [
        { say: 'Click cell A1, in the row we want to push down.', do: { click: 'cell:A1' }, then: { active: 'Stock!A1' } },
        { say: 'Now Insert Row. In Excel: right-click row number 1, then Insert.', do: { click: 'tool:insertrow' }, then: { op: ['A1', 'insertrow'], active: null } },
        { say: 'Everything moved down, and nothing was lost. Now you try Task 1.', point: 'cell:A2', happy: true }
      ]),

      two('delcol', 'Task 2: remove a column', 'Select the Old code column: drag from C1 to C3.', 'C1', 'C3', 'Delete Column. In Excel: right-click the column letter, then Delete.', 'delcol', ['C1:C3', 'delcol'], 'The columns beside it closed the gap. Now you try Task 2.'),

      chapter('inscol', 'Task 3: a new column', [
        { say: 'A new column appears to the left of where you are. Click B1, just after Item.', do: { click: 'cell:B1' }, then: { active: 'Stock!B1' } },
        { say: 'Insert Column. In Excel: right-click the column letter, then Insert.', do: { click: 'tool:insertcol' }, then: { op: ['B1', 'insertcol'], active: null } },
        { say: 'An empty column, ready to fill. Now you try Task 3.', point: 'cell:B1', happy: true }
      ]),

      chapter('rowheight', 'Task 4: taller headings', [
        { say: 'Click a cell in the heading row, A1.', do: { click: 'cell:A1' }, then: { active: 'Stock!A1' } },
        { say: 'Row Height. I set 30 here. In Excel: right-click the row number, then Row Height.', do: { click: 'tool:rowheight' }, then: { op: ['A1', 'rowheight', '30'], active: null } },
        { say: 'The row is taller. Now you try Task 4.', point: 'cell:A1', happy: true }
      ]),

      two('wrap', 'Task 5: wrap the notes', 'These notes spill out. Drag from G2 to G3.', 'G2', 'G3', 'Press Wrap Text, on the Home tab.', 'wrap', ['G2:G3', 'wrap'], 'Each note now stays in its own cell. Now you try Task 5.'),

      two('indent', 'Task 6: indent', 'Drag from A2 to A3, the item names.', 'A2', 'A3', 'Press Increase Indent, on the Home tab.', 'indent', ['A2:A3', 'indent'], 'A neat step in, with no spaces typed. Now you try Task 6.'),

      two('angle', 'Task 7: angle the headings', 'Drag across the headings, from A1 to G1.', 'A1', 'G1', 'Angle Text. In Excel: Home, Orientation, Angle Counterclockwise.', 'angle', ['A1:G1', 'angle'], 'Tilted headings. Now you try Task 7.'),

      two('style', 'Task 8: a named look', 'Drag from F2 to F3, under In stock.', 'F2', 'F3', 'Cell Styles. I picked Good. In Excel it is on the Home tab.', 'cellstyle', ['F2:F3', 'cellstyle', 'Good'], 'Green, and Excel knows it by name. Now you try Task 8.'),

      two('clear', 'Task 9: wipe the paint', 'Those Units numbers are painted. Drag from B2 to B3.', 'B2', 'B3', 'Clear Formats. In Excel: Home, Clear, Clear Formats.', 'clearfmt', ['B2:B3', 'clearfmt'], 'The paint is gone and the numbers stayed. Now you try Task 9.'),

      two('values', 'Task 10: paste values', 'The totals are formulas. Drag from E2 to E3.', 'E2', 'E3', 'Paste Values. In Excel: copy them, then Home, Paste, Values.', 'pastevalues', ['E2:E3', 'pastevalues'], 'Same numbers, no formulas behind them. Now you try Task 10.'),

      chapter('file', 'Using your real file', [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', [
        { say: 'Do every job on the Stock sheet, not the task sheet.' },
        { say: 'Right-click a row number or a column letter to insert or delete.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
