/* PIVOTTABLE WALKTHROUGHS. */
(function () {
  'use strict';

  const FIELDS = ['Region', 'Product', 'Channel', 'Amount'];
  const RECORDS = [
    ['North', 'Desk', 'Online', 200], ['South', 'Lamp', 'Store', 40], ['North', 'Lamp', 'Store', 60],
    ['East', 'Desk', 'Online', 300], ['South', 'Desk', 'Online', 100], ['East', 'Lamp', 'Store', 50]
  ].map(r => Object.fromEntries(FIELDS.map((f, i) => [f, r[i]])));

  const list = {
    header: true,
    cols: [['A', 90], ['B', 90], ['C', 90], ['D', 90]],
    rows: [1, 2, 3, 4, 5, 6, 7],
    cells: Object.fromEntries(FIELDS.flatMap((f, i) => {
      const L = 'ABCD'[i];
      return [[L + 1, f], ...RECORDS.map((r, n) => [L + (n + 2), r[f]])];
    }))
  };

  const made = { made: true, rows: [], cols: [], filters: [], values: null, pick: {} };
  const set = extra => ({ ...made, ...extra });
  const sum = { field: 'Amount', how: 'sum' };
  const count = { field: 'Amount', how: 'count' };

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.pivot = {
    pivot: { fields: FIELDS, records: RECORDS },
    tabs: ['Sales', 'Report'],
    sheets: { Sales: list, Report: { cols: [['A', 130]], rows: [1], cells: {} } },

    chapters: [
      {
        id: 'basics',
        title: 'What is a PivotTable?',
        sheet: 'Sales',
        steps: [
          { say: 'Six orders here, sixty in your file. How much did North sell? You would have to hunt and add.', point: 'cell:A2' },
          { say: 'A PivotTable does the grouping and adding for you, on its own sheet. Your list stays as it is.', show: { sheet: 'Report', pivot: set({ rows: ['Region'], values: sum }) }, point: 'area:rows', happy: true }
        ]
      },

      {
        id: 'first',
        title: 'Task 1: sales by region',
        sheet: 'Sales',
        steps: [
          { say: 'Click any cell inside the list, so Excel knows which list you mean.', do: { click: 'cell:A2' }, then: { active: 'Sales!A2' } },
          { say: 'Now click PivotTable, on the Insert tab.', do: { click: 'insert' }, then: { sheet: 'Report', pivot: made } },
          { say: 'An empty report, and a list of your column names. What should run down the side? Drag Region into Rows.', do: { move: ['field:Region', 'area:rows'] }, then: { pivot: set({ rows: ['Region'] }) } },
          { say: 'What number do we want? Drag Amount into Values.', do: { move: ['field:Amount', 'area:values'] }, then: { pivot: set({ rows: ['Region'], values: sum }) } },
          { say: 'Done. Every region with its total, and no formulas. Now you try Task 1.', point: 'area:values', happy: true }
        ]
      },

      {
        id: 'count',
        title: 'Task 2: how many orders',
        sheet: 'Report',
        steps: [
          { say: 'This report adds up Amount for each product. We want to COUNT the orders instead. Click the item in Values.', show: { pivot: set({ rows: ['Product'], values: sum }) }, do: { click: 'chip:values:Amount' }, then: { menu: { area: 'values', field: 'Amount' } } },
          { say: 'Choose Count.', do: { click: 'how:count' }, then: { menu: null, pivot: set({ rows: ['Product'], values: count }) } },
          { say: 'Now it counts rows instead of adding money. In real Excel this is under Value Field Settings. Your turn: Task 2.', point: 'area:values', happy: true }
        ]
      },

      {
        id: 'cross',
        title: 'Task 3: two directions',
        sheet: 'Report',
        steps: [
          { say: 'Regions run down the side already. Now put the channels across the top: drag Channel into Columns.', show: { pivot: set({ rows: ['Region'], values: sum }) }, do: { move: ['field:Channel', 'area:cols'] }, then: { pivot: set({ rows: ['Region'], cols: ['Channel'], values: sum }) } },
          { say: 'One grid, answering two questions at once. Now you try Task 3.', point: 'area:cols', happy: true }
        ]
      },

      {
        id: 'file',
        title: 'Using your real file',
        sheet: 'Sales',
        steps: [
          { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true, active: null }, do: { click: 'bar' }, then: { bar: false } },
          { say: 'In real Excel, PivotTable is on the Insert tab, far left. Choose New Worksheet, and make a new one for every task.', point: 'insert' },
          { say: 'After you build them, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
          { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
        ]
      },

      {
        id: 'tricks',
        title: 'A trick for the challenge',
        sheet: 'Report',
        steps: [
          { say: 'To show only some orders, drag Channel into Filters.', show: { pivot: set({ rows: ['Region'], values: sum }) }, do: { move: ['field:Channel', 'area:filters'] }, then: { pivot: set({ rows: ['Region'], filters: ['Channel'], values: sum }) } },
          { say: 'Now open that filter.', do: { click: 'chip:filters:Channel' }, then: { menu: { area: 'filters', field: 'Channel' } } },
          { say: 'Pick Online.', do: { click: 'pick:Online' }, then: { menu: null, pivot: set({ rows: ['Region'], filters: ['Channel'], values: sum, pick: { Channel: 'Online' } }) } },
          { say: 'That is everything. The clock only starts when you press Download. Good luck!', happy: true }
        ]
      }
    ]
  };
})();
