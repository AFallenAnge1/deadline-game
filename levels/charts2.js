/* MISSION CONTENT: Charts, part two. All words, data and tasks live here. */
(function () {
  'use strict';

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr'];

  function generate(random) {
    return MONTHS.map(month => ({ month, online: random.int(10, 60) * 10, shop: random.int(10, 60) * 10 }));
  }

  // The workbook arrives with two charts: one of Online sales to improve, one of everything to turn around.
  const charts = [
    { title: 'Monthly sales', at: [4, 0], categories: 'A2:A5', series: [{ name: 'B1', values: 'B2:B5' }] },
    { title: 'Channel by month', at: [4, 15], categories: 'A2:A5', series: [{ name: 'B1', values: 'B2:B5' }, { name: 'C1', values: 'C2:C5' }] }
  ];

  const job = (top, prop, extra, op, text, hints, steps) => ({
    cells: { ['A' + (top + 1)]: { v: text, s: 'note' } },
    targets: [{ cell: 'A' + top, charts2: { prop, ...extra }, fix: [op] }],
    place: 'Sales sheet',
    text, hints, steps
  });

  const addSeries = guided => ({ top }) => job(top, 'series', {}, ['A1', 'addseries'],
    'Add the Shop numbers to the "Monthly sales" chart as a second series.',
    ['The chart only knows about the cells it was given.', 'Click the chart, then drag the corner of the highlighted blue box to take in the Shop column (or Chart Design > Select Data > Add).'],
    guided ? ['Click the Monthly sales chart.', 'Chart Design > Select Data > Add.', 'Series name: C1. Series values: C2 to C5.'] : undefined);

  const legend = guided => ({ top }) => job(top, 'legend', {}, ['A1', 'legendbottom'],
    'Put a legend at the bottom of the "Monthly sales" chart.',
    ['The legend says which color is which.', 'Chart Design > Add Chart Element > Legend > Bottom.'],
    guided ? ['Click the Monthly sales chart.', 'Chart Design > Add Chart Element > Legend > Bottom.'] : undefined);

  const labels = guided => ({ top }) => job(top, 'labels', {}, ['A1', 'datalabels'],
    'Show the numbers on the bars of the "Monthly sales" chart.',
    ['The numbers on the bars are called data labels.', 'Chart Design > Add Chart Element > Data Labels > Outside End.'],
    guided ? ['Click the chart.', 'Add Chart Element > Data Labels > Outside End.'] : undefined);

  const alt = guided => ({ top }) => job(top, 'alt', {}, ['A1', 'alttext', 'Column chart of sales by month'],
    'Give the "Monthly sales" chart alternative text that says it shows sales by month.',
    ['Alternative text is what a screen reader says in place of the picture.', 'Right-click the chart > Edit Alt Text (or View Alt Text), and write a sentence with the word sales in it.'],
    guided ? ['Right-click the Monthly sales chart.', 'Choose Edit Alt Text (or View Alt Text).', 'Type: Column chart of sales by month.'] : undefined);

  const style = guided => ({ top }) => job(top, 'style', {}, ['A1', 'chartstyle'],
    'Give the "Monthly sales" chart a different chart style.',
    ['Ready-made looks sit on the Chart Design tab.', 'Click the chart, then Chart Design > pick any other style in Chart Styles.'],
    guided ? ['Click the chart.', 'Chart Design > Chart Styles: pick a different one.'] : undefined);

  const quickLayout = guided => ({ top }) => job(top, 'layout', {}, ['A1', 'quicklayout'],
    'Give the "Channel by month" chart Quick Layout 5, the one with a table of numbers under it.',
    ['Ready-made arrangements of titles, legends and tables are on Chart Design.', 'Click "Channel by month" > Chart Design > Quick Layout > Layout 5.'],
    guided ? ['Click the Channel by month chart.', 'Chart Design > Quick Layout > Layout 5.'] : undefined);

  const swap = guided => ({ top }) => job(top, 'switch', {}, ['A1', 'switchrc'],
    'On the "Channel by month" chart, switch rows and columns, so each month becomes a series.',
    ['One button flips what the colors stand for.', 'Click the chart > Chart Design > Switch Row/Column.'],
    guided ? ['Click the Channel by month chart.', 'Chart Design > Switch Row/Column.'] : undefined);

  const chartSheet = guided => ({ top }) => job(top, 'sheet', {}, ['A1', 'chartsheet'],
    'Make a chart of the sales table on a sheet of its own (a chart sheet).',
    ['One key does it.', 'Select A1:C5 and press F11.'],
    guided ? ['Select A1 to C5.', 'Press [[F11]].'] : undefined);

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'charts2',
    topic: 'Charts, part two',
    icon: 'dashboard',
    title: 'Half the story',
    exams: ['MO-210'],
    objective: 'MO-210 · Add data series, switch rows and columns, chart elements, styles, alternative text and chart sheets',
    checker: 'charts2',
    fileName: 'Charts-part-two',
    note: 'Do all the work on the Sales sheet. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Rin, Gift shop',
      messages: [
        'My chart only shows online sales. The shop did half the work!',
        'No legend, no numbers, and our screen-reader user hears nothing.',
        'Fix the charts before the staff meeting.'
      ],
      button: 'Show me how to change a chart.'
    },

    lesson: [
      { title: 'Feed the chart', text: 'Chart Design > Select Data adds another series. Switch Row/Column flips what the colors mean.', formula: 'Chart Design tab' },
      { title: 'Add the pieces', text: 'Add Chart Element puts in legends, titles and data labels. Chart Styles and Quick Layout change the look in one click.' },
      { title: 'For every reader', text: 'Alternative text describes a chart for someone who cannot see it.' },
      { title: 'A sheet of its own', text: 'Press F11 with data selected and the chart gets its own tab.', formula: 'F11' }
    ],

    data: {
      sheetName: 'Sales',
      noFreeze: true,
      charts,
      columns: [
        { key: 'month', header: 'Month', width: 11 },
        { key: 'online', header: 'Online', width: 11 },
        { key: 'shop', header: 'Shop', width: 11 }
      ],
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: eight chart jobs on the Sales sheet, no clock',
      colWidths: [100],
      tasks: [
        { id: 'g1', title: 'Add the shop', demo: 'series', build: addSeries(true) },
        { id: 'g2', title: 'A legend', demo: 'legend', build: legend(true) },
        { id: 'g3', title: 'Numbers on bars', demo: 'labels', build: labels(true) },
        { id: 'g4', title: 'Words for the picture', demo: 'alt', build: alt(true) },
        { id: 'g5', title: 'A new style', demo: 'style', build: style(true) },
        { id: 'g6', title: 'Turn it around', demo: 'switch', build: swap(true) },
        { id: 'g7', title: 'A chart sheet', demo: 'sheet', build: chartSheet(true) },
        { id: 'g8', title: 'A ready-made layout', demo: 'layout', build: quickLayout(true) }
      ]
    },

    challenge: {
      timeLimit: 480,
      heading: 'Before the staff meeting',
      sheetName: 'Meeting',
      sheetTitle: 'Fix the charts on the Sales sheet',
      colWidths: [100],
      tasks: [
        { id: 'c1', title: 'Turn it around', build: swap(false) },
        { id: 'c2', title: 'Add the shop', build: addSeries(false) },
        { id: 'c3', title: 'Numbers on bars', build: labels(false) },
        { id: 'c4', title: 'A legend', build: legend(false) },
        { id: 'c5', title: 'A new style', build: style(false) },
        { id: 'c6', title: 'Words for the picture', build: alt(false) },
        { id: 'c7', title: 'A chart sheet', build: chartSheet(false) },
        { id: 'c8', title: 'A ready-made layout', build: quickLayout(false) }
      ]
    },

    reactions: {
      win: 'Rin: "Both halves on one chart. The shop team cheered."',
      late: 'Rin: "Just right. The meeting started with the old one."',
      fail: 'Rin: "Better. This bit still tells half the story."'
    }
  });
})();
