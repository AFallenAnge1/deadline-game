/* MISSION CONTENT: PivotTable extras. Show Values As, slicers, timelines, grouping, calculated fields and PivotCharts. */
(function () {
  'use strict';

  const REGIONS = ['East', 'North', 'South', 'West'];
  const PRODUCTS = ['Chair', 'Desk', 'Lamp', 'Monitor'];

  // Excel counts days from 1899-12-30; 46023 is 1 January 2026.
  const START = 46023;

  function generate(random) {
    return Array.from({ length: 48 }, (_, i) => {
      const amount = random.int(80, 520);
      return {
        order: 6001 + i,
        // The first rows guarantee that every region and product appears.
        region: i < REGIONS.length ? REGIONS[i] : random.pick(REGIONS),
        product: i < PRODUCTS.length ? PRODUCTS[i] : random.pick(PRODUCTS),
        // Spread over the whole year, so that months are worth grouping.
        date: START + Math.min(364, i * 7 + random.int(0, 6)),
        amount,
        cost: Math.round(amount * random.int(45, 80) / 100)
      };
    });
  }

  // One task = one PivotTable. Its wording sits on the task sheet of the workbook.
  const pivot = (top, text, rows, value, how, extra = {}) => ({
    cells: { ['A' + (top + 1)]: { v: text, s: 'note' } },
    targets: [{ cell: 'A' + top, pivot: { rows, cols: [], value, how, ...extra } }],
    text
  });

  const task = (id, title, number, build) => ({ id, title, build: o => ({ place: 'Task ' + number, ...build(o) }) });
  const NEW = 'Click any cell in the list on the Sales sheet, then Insert > PivotTable > New Worksheet > OK.';

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'pivotplus',
    topic: 'PivotTable extras',
    icon: 'pivot',
    title: 'Slice it, group it, show it',
    exams: ['MO-211'],
    objective: 'MO-211 · Show Values As, slicers and timelines, grouping, calculated fields and PivotCharts',
    checker: 'pivot',
    fileName: 'PivotTable-extras',
    note: 'Make a NEW PivotTable for each task (click in the list on the Sales sheet, then Insert > PivotTable > New Worksheet). Slicers, timelines and charts belong to the PivotTable you are on. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Casey, Sales Director',
      messages: [
        'Last time the board wanted totals. Now they want answers they can click.',
        'Shares instead of raw money. Months instead of every date. A profit figure that is not even in the list.',
        'A PivotTable can do all of that. Let me show you how.'
      ],
      button: 'Show me the extras.'
    },

    lesson: [
      { title: 'Show Values As', text: 'Right-click a number, choose Show Values As, and pick % of Grand Total, % of Column Total or Running Total. The first two show shares. Running Total In adds them up as you go.' },
      { title: 'Slicers and timelines', text: 'A slicer is a set of buttons that filters the PivotTable. A timeline does the same for dates. Insert > Slicer or Insert > Timeline.' },
      { title: 'Grouping', text: 'Right-click a date in the PivotTable, choose Group, and pick Months. Hundreds of dates become twelve rows.' },
      { title: 'Calculated fields', text: 'Need a figure that is not in the list, like profit? PivotTable Analyze > Fields, Items & Sets > Calculated Field, and type =Amount-Cost.' },
      { title: 'PivotCharts', text: 'Click inside the PivotTable and choose Insert > PivotChart. The chart follows the PivotTable as it changes.' },
      { title: 'Finish the PivotChart', text: 'Click the chart, then use the Design tab: Add Chart Element for a title and data labels, Change Chart Type, and Chart Styles.' },
      { title: 'Drill down', text: 'Double-click any number in a PivotTable and Excel lists the records behind it on a new sheet.' }
    ],

    data: {
      sheetName: 'Sales',
      columns: [
        { key: 'order', header: 'Order', width: 9 },
        { key: 'region', header: 'Region', width: 10 },
        { key: 'product', header: 'Product', width: 11 },
        { key: 'date', header: 'Date', width: 13, style: 'date' },
        { key: 'amount', header: 'Amount', width: 11, style: 'money' },
        { key: 'cost', header: 'Cost', width: 11, style: 'money' }
      ],
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: six PivotTables, no clock',
      colWidths: [110],
      tasks: [
        task('g1', 'Share of the total', 1, ({ top }) => ({
          ...pivot(top, 'Show each Region\'s Amount as a percentage of the grand total.', ['Region'], 'Amount', 'sum', { show: 'percentOfTotal' }),
          steps: [NEW, 'Drag Region into Rows and Amount into Values.', 'Right-click a number, choose Show Values As, then % of Grand Total.'],
          hints: ['Shares, not money.', 'Right-click a number: Show Values As > % of Grand Total.']
        })),
        task('g2', 'Buttons that filter', 2, ({ top }) => ({
          ...pivot(top, 'Show the total Amount for each Product, with a slicer on Region so the board can click a region.', ['Product'], 'Amount', 'sum', { slicer: 'Region' }),
          steps: [NEW, 'Drag Product into Rows and Amount into Values.', 'Click inside the PivotTable, then Insert > Slicer, tick Region and press OK.'],
          hints: ['A slicer is a box of buttons.', 'Insert > Slicer, then tick Region.']
        })),
        task('g3', 'A picture of it', 3, ({ top }) => ({
          ...pivot(top, 'Show the total Cost for each Region, with a PivotChart beside it.', ['Region'], 'Cost', 'sum', { chart: true }),
          steps: [NEW, 'Drag Region into Rows and Cost into Values.', 'Click inside the PivotTable, then Insert > PivotChart, and pick a column chart.'],
          hints: ['The chart is made from the PivotTable.', 'Insert > PivotChart.']
        })),
        task('g4', 'Finish the PivotChart', 4, ({ top }) => ({
          ...pivot(top, 'Show the total Cost for each Product, with a PivotChart that has a title of your own and data labels.', ['Product'], 'Cost', 'sum', { chart: true, look: { title: true, labels: true } }),
          steps: [NEW, 'Drag Product into Rows and Cost into Values.', 'Insert > PivotChart and pick a column chart.', 'Design > Add Chart Element: give it a Chart Title, then Data Labels.'],
          hints: ['A chart is not finished until it says what it shows.', 'Design > Add Chart Element > Chart Title, and Data Labels.']
        })),
        task('g5', 'Change its look', 5, ({ top }) => ({
          ...pivot(top, 'Show the total Amount with Region down the side and Product across the top, as a PivotChart made of bars, in a different chart style.', ['Region'], 'Amount', 'sum', { cols: ['Product'], chart: true, look: { type: 'bar', style: true } }),
          steps: [NEW, 'Drag Region into Rows, Product into Columns and Amount into Values.', 'Insert > PivotChart and pick a bar chart.', 'Click the chart, then pick another style on Design > Chart Styles.'],
          hints: ['Bars lie sideways.', 'Change Chart Type > Bar, then Design > Chart Styles.']
        })),
        task('g6', 'Behind the number', 6, ({ top }) => ({
          ...pivot(top, 'Count the orders for each Region, then get the list of the North orders behind that number.', ['Region'], 'Order', 'count', { drill: { field: 'Region', item: 'North' } }),
          steps: [NEW, 'Drag Region into Rows and Order into Values, then set it to Count.', 'Double-click the North number. The records appear on a new sheet.'],
          hints: ['A PivotTable number can show what it is made of.', 'Double-click the North number.']
        }))
      ]
    },

    challenge: {
      timeLimit: 1200,
      heading: 'Six answers for the board',
      sheetName: 'Board Questions',
      sheetTitle: 'Board Questions: one PivotTable each',
      colWidths: [110],
      tasks: [
        task('c1', 'Who buys what, as shares', 1, ({ top }) => ({
          ...pivot(top, 'Show each Product\'s Amount as a percentage of its Region\'s column total, with Product down the side and Region across the top.', ['Product'], 'Amount', 'sum', { cols: ['Region'], show: 'percentOfCol' }),
          hints: ['Two fields, and shares inside each column.', 'Show Values As > % of Column Total.']
        })),
        task('c2', 'Sales by month', 2, ({ top }) => ({
          ...pivot(top, 'Show the total Amount for each month of the year, not every single date.', ['Date'], 'Amount', 'sum', { group: { field: 'Date', by: 'months' } }),
          hints: ['Dates are too detailed.', 'Right-click a date, choose Group, and pick Months only.']
        })),
        task('c3', 'Profit per product', 3, ({ top }) => ({
          ...pivot(top, 'Show the total Profit for each Product. Profit is not in the list: it is Amount minus Cost.', ['Product'], 'Profit', 'sum', { calc: { name: 'Profit', formula: 'Amount-Cost' } }),
          hints: ['Make a new field from two existing ones.', 'PivotTable Analyze > Fields, Items & Sets > Calculated Field.']
        })),
        task('c4', 'Click by region and by date', 4, ({ top }) => ({
          ...pivot(top, 'Show the total Amount for each Region, with a slicer on Product and a timeline on Date.', ['Region'], 'Amount', 'sum', { slicer: 'Product', timeline: 'Date' }),
          hints: ['Two ways to filter at once.', 'Insert > Slicer for Product, Insert > Timeline for Date.']
        })),
        task('c5', 'A chart for the wall', 5, ({ top }) => ({
          ...pivot(top, 'Show the total Cost for each Region as a PivotChart made of bars, with a title, data labels and a different chart style.', ['Region'], 'Cost', 'sum', { chart: true, look: { type: 'bar', title: true, labels: true, style: true } }),
          hints: ['Four things on one chart.', 'Bar chart, then Design > Add Chart Element and Chart Styles.']
        })),
        task('c6', 'Which desk orders?', 6, ({ top }) => ({
          ...pivot(top, 'Count the orders for each Product, then get the list of the Desk orders behind that number.', ['Product'], 'Order', 'count', { drill: { field: 'Product', item: 'Desk' } }),
          hints: ['Count first, then open the number.', 'Double-click the Desk number.']
        }))
      ]
    },

    reactions: {
      win: 'Casey: "They clicked, they sliced, they decided. Best board meeting of the year."',
      late: 'Casey: "All correct. The board is already at lunch."',
      fail: 'Casey: "Close. One of these answers is not what they asked for."'
    }
  });

  XQKit.tour('pivotplus', {
    title: 'PivotTable extras', cols: [['A', 110], ['B', 90], ['C', 90]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Region', B1: 'Sum of Amount', C1: 'Share', A2: 'East', B2: '300', C2: '30%', A3: 'North', B3: '200', C3: '20%', A4: 'South', B4: '500', C4: '50%', A5: 'Grand Total', B5: '1000', C5: '100%' },
    say: [
      ['Same PivotTable as before, but now the numbers are shares. Right-click a number, then Show Values As.', ['C2', 'C4']],
      ['Slicers are buttons that filter it. Timelines do the same for dates. Both are on the Insert tab.'],
      ['Group turns every date into months. A calculated field makes a new figure, such as profit, from two columns.'],
      ['And a PivotChart draws the PivotTable and follows it when it changes.']
    ],
    tips: [
      ['Tip: a slicer belongs to the PivotTable you were inside when you inserted it.'],
      ['Tip: group dates by Months only, unless the task also asks for Years. Good luck!']
    ]
  });
})();
