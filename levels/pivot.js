/* MISSION CONTENT: PivotTables. All words, data and tasks live here. */
(function () {
  'use strict';

  const REGIONS = ['East', 'North', 'South', 'West'];
  const PEOPLE = ['Ana', 'Ben', 'Chloe', 'Dev', 'Elena', 'Farid'];
  const PRODUCTS = ['Chair', 'Desk', 'Lamp', 'Monitor', 'Shelf'];
  const CHANNELS = ['Online', 'Phone', 'Store'];

  function generate(random) {
    return Array.from({ length: 60 }, (_, i) => {
      const units = random.int(1, 12);
      return {
        order: 5001 + i,
        // The first rows guarantee that every region, product and channel appears.
        region: i < REGIONS.length ? REGIONS[i] : random.pick(REGIONS),
        person: i < PEOPLE.length ? PEOPLE[i] : random.pick(PEOPLE),
        product: i < PRODUCTS.length ? PRODUCTS[i] : random.pick(PRODUCTS),
        channel: i < CHANNELS.length ? CHANNELS[i] : random.pick(CHANNELS),
        units,
        amount: units * random.int(15, 140)
      };
    });
  }

  const HOW = { sum: 'total', count: 'number of orders', average: 'average order' };

  // One task = one PivotTable. Its wording sits on the task sheet of the workbook.
  const pivot = (top, text, rows, value, how, extra = {}) => ({
    cells: { ['A' + (top + 1)]: { v: text, s: 'note' } },
    targets: [{ cell: 'A' + top, pivot: { rows, cols: [], value, how, ...extra } }],
    text
  });

  const task = (id, title, number, demo, build) => ({ id, title, demo, build: o => ({ place: 'Task ' + number, ...build(o) }) });

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'pivot',
    topic: 'PivotTables',
    icon: 'pivot',
    title: 'The board wants one page, not sixty rows',
    exams: ['MO-211'],
    objective: 'MO-211 · Manage advanced charts and tables · create and modify PivotTables',
    checker: 'pivot',
    fileName: 'Mission-Boardroom',
    note: 'Make a NEW PivotTable for each task (click in the list on the Sales sheet, then Insert > PivotTable > New Worksheet). Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Casey, Sales Director',
      messages: [
        'The board meets in ten minutes and they will not read sixty rows of orders.',
        'They want totals. By region, by person, by whatever they ask next.',
        'Do not write sixty formulas. Summarize it.'
      ],
      button: 'Show me PivotTables.'
    },

    lesson: [
      { title: 'A summary you drag together', text: 'A PivotTable groups a long list and works out totals for each group. The list itself is not changed.', formula: 'Click in the list, then Insert > PivotTable' },
      { title: 'The four boxes', text: 'Rows runs down the side. Columns runs across the top. Values holds the numbers being worked out. Filters shows just part of the list.' },
      { title: 'Sum, Count or Average', text: 'Click the item in Values, choose Value Field Settings, and pick how to work it out.' },
      { title: 'New question, new answer', text: 'Drag a field out and another in. The summary rebuilds itself. If the list changes, right-click the PivotTable and choose Refresh.' }
    ],

    data: {
      sheetName: 'Sales',
      columns: [
        { key: 'order', header: 'Order', width: 9 },
        { key: 'region', header: 'Region', width: 10 },
        { key: 'person', header: 'Salesperson', width: 14 },
        { key: 'product', header: 'Product', width: 11 },
        { key: 'channel', header: 'Channel', width: 10 },
        { key: 'units', header: 'Units', width: 8 },
        { key: 'amount', header: 'Amount', width: 11, style: 'money' }
      ],
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: three PivotTables, no clock',
      colWidths: [110],
      tasks: [
        task('g1', 'Sales by region', 1, 'first', ({ top }) => ({
          ...pivot(top, `Show the ${HOW.sum} Amount for each Region.`, ['Region'], 'Amount', 'sum'),
          steps: ['Click any cell in the list on the Sales sheet.', 'Insert > PivotTable > New Worksheet > OK.', 'Drag Region into Rows.', 'Drag Amount into Values.'],
          hints: ['Rows is what runs down the side.', 'Region goes in Rows, Amount goes in Values.']
        })),
        task('g2', 'How many orders', 2, 'count', ({ top }) => ({
          ...pivot(top, 'Count how many orders there were for each Product.', ['Product'], 'Order', 'count'),
          steps: ['Make a new PivotTable.', 'Drag Product into Rows.', 'Drag Order into Values.', 'Click it there, choose Value Field Settings, pick Count.'],
          hints: ['Counting is not adding up.', 'Change how Values works it out: Count.']
        })),
        task('g3', 'Region against channel', 3, 'cross', ({ top }) => ({
          ...pivot(top, 'Show the total Amount with Region down the side and Channel across the top.', ['Region'], 'Amount', 'sum', { cols: ['Channel'] }),
          steps: ['Make a new PivotTable.', 'Drag Region into Rows and Channel into Columns.', 'Drag Amount into Values.'],
          hints: ['"Across the top" means Columns.', 'Region in Rows, Channel in Columns, Amount in Values.']
        }))
      ]
    },

    challenge: {
      timeLimit: 600,
      heading: 'Answer the board',
      sheetName: 'Board Questions',
      sheetTitle: 'Board Questions: one PivotTable each',
      colWidths: [110],
      tasks: [
        task('c1', 'Who sold what?', 1, undefined, ({ top }) => ({
          ...pivot(top, 'Show the total Amount sold by each Salesperson.', ['Salesperson'], 'Amount', 'sum'),
          hints: ['One field down the side, one in Values.', 'Salesperson in Rows.']
        })),
        task('c2', 'A typical order', 2, undefined, ({ top }) => ({
          ...pivot(top, 'Show the average order Amount for each Product.', ['Product'], 'Amount', 'average'),
          hints: ['Values can do more than add.', 'Value Field Settings, then Average.']
        })),
        task('c3', 'Units, two ways', 3, undefined, ({ top }) => ({
          ...pivot(top, 'Show total Units with Salesperson down the side and Product across the top.', ['Salesperson'], 'Units', 'sum', { cols: ['Product'] }),
          hints: ['Two groupings: one in Rows, one in Columns.', 'This one adds up Units, not Amount.']
        })),
        task('c4', 'Just one channel', 4, undefined, ({ top, random }) => {
          const channel = random.pick(CHANNELS);
          return {
            ...pivot(top, `Show the total Amount for each Region, for ${channel} orders only.`, ['Region'], 'Amount', 'sum', { filter: { field: 'Channel', item: channel } }),
            hints: ['There is a box made for narrowing things down.', `Drag Channel into Filters, then pick ${channel}.`]
          };
        })
      ]
    },

    reactions: {
      win: 'Casey: "They asked three follow-ups and you had all three. Remarkable."',
      late: 'Casey: "All correct. The board has moved on to biscuits."',
      fail: 'Casey: "Nearly. The board will notice these."'
    }
  });
})();
