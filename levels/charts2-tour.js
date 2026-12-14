/* CHARTS, PART TWO WALKTHROUGHS. */
(function () {
  'use strict';

  const cols = [['A', 90], ['B', 80], ['C', 80]];
  const cells = { A1: 'Month', B1: 'Online', C1: 'Shop', A2: 'Jan', B2: 300, C2: 200, A3: 'Feb', B3: 420, C3: 260, A4: 'Mar', B4: 380, C4: 410 };
  const state = XQTools.from(cells, cols);
  state.charts = [{ title: 'Monthly sales', series: ['B'] }, { title: 'Channel by month', series: ['B', 'C'] }];
  const sales = { cols, cells, state };
  const chapter = (id, title, steps) => ({ id, title, sheet: 'Sales', steps });
  const one = (id, title, ask, tool, value, after) => chapter(id, title, [
    { say: ask, do: { click: 'tool:' + tool }, then: { op: value === undefined ? ['A1', tool] : ['A1', tool, value] } },
    { say: after, point: 'cell:A1', happy: true }
  ]);

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.charts2 = {
    tools: 'charts2',
    tabs: ['Sales'],
    sheets: { Sales: sales },

    chapters: [
      chapter('basics', 'Changing a chart', [
        { say: 'Pip here! A chart can be fed more numbers, turned around and dressed up.', point: 'cell:A1' },
        { say: 'The two charts are drawn under the table here.' },
        { say: 'In Excel, click a chart first and a Chart Design tab appears.', point: 'tool:addseries', happy: true }
      ]),

      one('series', 'Task 1: add the shop', 'Add the Shop series. In Excel: Chart Design, Select Data, Add.', 'addseries', undefined, 'A second set of bars. Now you try Task 1.'),
      one('legend', 'Task 2: a legend', 'Legend at the bottom. In Excel: Add Chart Element, Legend, Bottom.', 'legendbottom', undefined, 'Now the colors have names. Now you try Task 2.'),
      one('labels', 'Task 3: numbers on bars', 'Data Labels, under Add Chart Element.', 'datalabels', undefined, 'Every bar says its number. Now you try Task 3.'),
      one('alt', 'Task 4: words for the picture', 'Add alternative text. In Excel: right-click the chart, View Alt Text.', 'alttext', 'Column chart of sales by month', 'A screen reader can now say it. Now you try Task 4.'),
      one('style', 'Task 5: a new style', 'Pick another chart style, on Chart Design.', 'chartstyle', undefined, 'A fresh look. Now you try Task 5.'),
      one('switch', 'Task 6: turn it around', 'Switch Row and Column, on the second chart.', 'switchrc', undefined, 'The months are the colors now. Now you try Task 6.'),
      one('sheet', 'Task 7: a chart sheet', 'In Excel: select the table and press F11.', 'chartsheet', undefined, 'The chart got a tab of its own. Now you try Task 7.'),

      one('layout', 'Task 8: a ready-made layout', 'Quick Layout 5 for the second chart. It puts a table under the bars.', 'quicklayout', undefined, 'Numbers and picture together. Now you try Task 8.'),

      chapter('file', 'Using your real file', [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', [
        { say: 'There are two charts. Read the title before you click.' },
        { say: 'Click a chart once to get its Chart Design tab.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
