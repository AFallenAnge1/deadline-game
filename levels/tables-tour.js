/* TABLES, SORT AND FILTER WALKTHROUGHS. The "file" lines are worded like the first day's, to share its recordings. */
(function () {
  'use strict';

  const orders = {
    cols: [['A', 80], ['B', 90], ['C', 100]],
    cells: { A1: 'Order', B1: 'Region', C1: 'Amount', A2: 301, B2: 'North', C2: 120, A3: 302, B3: 'East', C3: 450, A4: 303, B4: 'West', C4: 90, A5: 304, B5: 'East', C5: 200, A6: 305, B6: 'North', C6: 310 }
  };
  const made = { op: ['A1', 'table'] };
  const sorted = { op: ['C1', 'sortDesc'] };
  const chapter = (id, title, steps) => ({ id, title, sheet: 'Orders', steps });

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.tables = {
    tools: 'list',
    tabs: ['Orders'],
    sheets: { Orders: orders },

    chapters: [
      chapter('basics', 'What is a tidy list?', [
        { say: 'Pip here! This is a tidy list: one row of headings, then one order on each row.', point: 'cell:A1' },
        { say: 'Everything on a row belongs together. Row two is order 301, from the North, for 120.', show: { range: 'A2:C2' }, point: 'cell:A2' },
        { say: 'Keep it like that, with no blank rows, and Excel can rearrange it for you.', show: { range: null }, happy: true }
      ]),

      chapter('table', 'Task 1: make a Table', [
        { say: 'Click any one cell in the list. Try B3.', do: { click: 'cell:B3' }, then: { active: 'Orders!B3' } },
        { say: 'Now press Format as Table. In real Excel, that is Control and T.', do: { click: 'tool:table' }, then: made },
        { say: 'Stripes, and an arrow on every heading. Excel now treats it as one thing. Now you try Task 1.', point: 'cell:A1', happy: true }
      ]),

      chapter('sort', 'Task 2: sort', [
        { say: 'We want the biggest orders on top. Click one cell in the Amount column.', show: made, do: { click: 'cell:C2' }, then: { active: 'Orders!C2' } },
        { say: 'Sort Z to A. For numbers, that means largest first.', do: { click: 'tool:sortDesc' }, then: sorted },
        { say: 'Look: each order number and region moved along with its amount. Now you try Task 2.', point: 'cell:C2', happy: true }
      ]),

      chapter('filter', 'Task 3: filter', [
        { say: 'Now show only the East. Click one cell in the Region column.', show: made, do: { click: 'cell:B2' }, then: { active: 'Orders!B2' } },
        { say: 'Open the filter.', do: { click: 'tool:filter' }, then: { panel: 'B' } },
        { say: 'Pick East.', do: { click: 'pick:East' }, then: { op: ['B1', 'filter', 'East'], panel: null, active: null } },
        { say: 'The other rows are only hidden. Nothing was deleted. Now you try Task 3.', point: 'cell:B1', happy: true }
      ]),

      chapter('total', 'Task 4: Total Row', [
        { say: 'Last one. Turn on the Total Row.', show: made, do: { click: 'tool:total' }, then: { op: ['A1', 'total'] } },
        { say: 'Excel added up the amounts. Filter the list and the total follows what you can see.', point: 'cell:C7' },
        { say: 'No formula typed. Now you try Task 4.', point: 'cell:C7', happy: true }
      ]),

      chapter('file', 'Using your real file', [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', [
        { say: 'To sort two ways in real Excel, press Data, then Sort, and use Add Level. The first level is the most important.' },
        { say: 'And clear a filter before you sort, or the hidden rows get left behind.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
