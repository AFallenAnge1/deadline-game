/* CHARTS WALKTHROUGHS. The "file" lines are worded like the first day's, to share its recordings. */
(function () {
  'use strict';

  // One small list, its sheet, and the chart drawn from it.
  const make = (heads, names, numbers) => ({
    sheet: {
      cols: [['A', 110], ['B', 90]],
      rows: Array.from({ length: names.length + 1 }, (_, i) => i + 1),
      cells: Object.fromEntries([heads, ...names.map((n, i) => [n, numbers[i]])].flatMap((row, r) => [['A' + (r + 1), row[0]], ['B' + (r + 1), row[1]]]))
    },
    chart: (type, title, dataLabels) => ({ type, names, numbers, title, dataLabels })
  });

  const classes = make(['Class', 'Members'], ['Yoga', 'Spin', 'Dance'], [30, 18, 24]);
  const visits = make(['Month', 'Visits'], ['Jan', 'Feb', 'Mar', 'Apr'], [200, 240, 290, 350]);
  const costs = make(['Cost', 'Percent'], ['Rent', 'Staff', 'Gear'], [50, 35, 15]);
  const chapter = (id, title, data, steps) => ({ id, title, sheet: 'Warm-up', sheets: { 'Warm-up': data.sheet }, steps });

  const build = (data, type, name, title, words) => [
    { say: 'Select the names and the numbers: hold on A1 and drag to B' + Object.keys(data.sheet.cells).length / 2 + '.', do: { drag: ['A1', 'B' + Object.keys(data.sheet.cells).length / 2] }, then: { range: 'A1:B' + Object.keys(data.sheet.cells).length / 2 } },
    { say: 'Now pick ' + name + '.', do: { click: 'chart:' + type }, then: { range: null, chart: data.chart(type, '') } },
    { say: 'Every chart needs a title. Click on Chart Title.', do: { click: 'title' }, then: { chart: data.chart(type, title) } },
    { say: words, point: 'title', happy: true }
  ];

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.charts = {
    chart: true,
    tabs: ['Warm-up'],
    sheets: { 'Warm-up': classes.sheet },

    chapters: [
      chapter('basics', 'Which chart?', classes, [
        { say: 'Pip here! A chart answers a question, so first decide what the question is.' },
        { say: 'Which is biggest? Use columns or bars.', show: { chart: classes.chart('column', 'Members by Class') }, point: 'title' },
        { say: 'Which way is it heading over time? Use a line.', show: { chart: visits.chart('line', 'Visits by Month') }, point: 'title' },
        { say: 'How is one whole split up? Use a pie.', show: { chart: costs.chart('pie', 'Where the Money Goes', true) }, point: 'title', happy: true }
      ]),

      chapter('column', 'Task 1: columns', classes, build(classes, 'column', 'Column', 'Members by Class', 'Yoga wins, and you can see it without reading a number. Now you try Task 1.')),
      chapter('line', 'Task 2: a line', visits, build(visits, 'line', 'Line', 'Visits by Month', 'The line climbs, so the gym is growing. Now you try Task 2.')),

      chapter('pie', 'Task 3: a pie with labels', costs, [
        ...build(costs, 'pie', 'Pie', 'Where the Money Goes', 'Half goes on rent. But how much exactly?').slice(0, 3),
        { say: 'Press Data Labels to put the numbers on the slices.', do: { click: 'labels' }, then: { chart: costs.chart('pie', 'Where the Money Goes', true) } },
        { say: 'Picture and numbers together. Now you try Task 3.', point: 'title', happy: true }
      ]),

      chapter('file', 'Using your real file', classes, [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', classes, [
        { say: 'Read the question first. Compare, change over time, or parts of a whole.' },
        { say: 'Drag a finished chart out of the way so it does not cover the next list.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
