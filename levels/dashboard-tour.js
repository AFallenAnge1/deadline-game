/* DASHBOARD WALKTHROUGHS. */
(function () {
  'use strict';

  const REGIONS = ['East', 'North', 'South'];
  const TOTALS = [350, 260, 140];

  const dash = {
    cols: [['A', 110], ['B', 110]],
    rows: [1, 2, 3, 4],
    yellow: ['B2', 'B3', 'B4'],
    cells: { A1: 'Region', B1: 'Total sales', A2: 'East', A3: 'North', A4: 'South' },
    header: true
  };
  const sales = {
    header: true,
    cols: [['A', 90], ['B', 90]],
    rows: [1, 2, 3, 4, 5, 6, 7],
    cells: { A1: 'Region', B1: 'Amount', A2: 'North', B2: 200, A3: 'South', B3: 40, A4: 'North', B4: 60, A5: 'East', B5: 300, A6: 'South', B6: 100, A7: 'East', B7: 50 }
  };
  // The same page once the totals are in.
  const done = { ...dash, yellow: [], cells: { ...dash.cells, B2: 350, B3: 260, B4: 140 }, styles: { B2: 'answer', B3: 'answer', B4: 'answer' } };

  const picture = (title, type = 'column') => ({ type, names: REGIONS, numbers: TOTALS, title });
  const FORMULA = '=SUMIFS(Sales!$B$2:$B$7,Sales!$A$2:$A$7,A2)';

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.dashboard = {
    tabs: ['Dashboard', 'Sales'],
    sheets: { Dashboard: dash, Sales: sales },

    chapters: [
      {
        id: 'basics',
        title: 'What is a dashboard?',
        sheet: 'Sales',
        chart: true,
        sheets: { Dashboard: done },
        steps: [
          { say: 'Records like these answer nothing at a glance. Nobody in a meeting wants to read them.', point: 'cell:A2' },
          { say: 'A dashboard is one page with the answers already worked out: totals, a picture, and warnings.', show: { sheet: 'Dashboard', chart: picture('Sales by Region') }, point: 'title', happy: true },
          { say: 'You know the tools already. The only new one is the chart. Let us build a small page.', point: 'title' }
        ]
      },

      {
        id: 'totals',
        title: 'Task 1: headline totals',
        sheet: 'Dashboard',
        steps: [
          { say: 'The total for East goes in B2. Click it.', do: { click: 'cell:B2' }, then: { active: 'Dashboard!B2' } },
          { say: 'SUMIFS: what to add, where to test, what to look for. This is the finished formula. Read it with me.', show: { edit: 'Dashboard!B2', formula: FORMULA }, point: 'fbar' },
          { say: 'The $ signs hold the two Sales lists still. A2 has no $, so it can move down. Now press [[Enter]].', do: { key: 'Enter' }, then: { edit: null, values: { 'Dashboard!B2': '$350.00' } } },
          { say: 'Copy it down: hold the little square and drag to B4.', do: { fill: 'B4' }, then: { values: { 'Dashboard!B3': '$260.00', 'Dashboard!B4': '$140.00' } } },
          { say: 'Three totals from one formula. Now you try Task 1.', point: 'cell:B4', happy: true }
        ]
      },

      {
        id: 'chart',
        title: 'Task 2: draw a chart',
        sheet: 'Dashboard',
        chart: true,
        sheets: { Dashboard: done },
        steps: [
          { say: 'To draw a chart, first select the names AND the numbers. Hold on A1 and drag to B4.', do: { drag: ['A1', 'B4'] }, then: { range: 'A1:B4' } },
          { say: 'Now pick Column.', do: { click: 'chart:column' }, then: { range: null, chart: picture('') } },
          { say: 'A chart needs a title that says what it shows. Click on Chart Title.', do: { click: 'title' }, then: { chart: picture('Sales by Region') } },
          { say: 'Anyone can read that in one second. Now you try Task 2: pick the type, then click the title and type it.', point: 'title', happy: true }
        ]
      },

      {
        id: 'bars',
        title: 'Task 3: data bars',
        sheet: 'Dashboard',
        cf: true,
        sheets: { Dashboard: done },
        steps: [
          { say: 'Little bars inside the cells show size without a chart. Select the totals: drag from B2 to B4.', do: { drag: ['B2', 'B4'] }, then: { range: 'B2:B4' } },
          { say: 'Open Conditional Formatting.', do: { click: 'cf' }, then: { menu: 'root' } },
          { say: 'Choose Data Bars.', do: { click: 'cf:bars' }, then: { menu: 'bars' } },
          { say: 'Pick the blue one.', do: { click: 'cf:bar' }, then: { menu: null, range: null, rules: [{ ranges: ['B2:B4'], type: 'dataBar', formulas: [] }] } },
          { say: 'Your mini dashboard is complete. Now you try Task 3.', point: 'cell:B2', happy: true }
        ]
      },

      {
        id: 'file',
        title: 'Using your real file',
        sheet: 'Dashboard',
        steps: [
          { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
          { say: 'In real Excel, charts are on the Insert tab. Hover over the little chart pictures to see their names.', point: 'fbar' },
          { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
          { say: 'Then drop your file in the green box. I\'ll check every piece.', happy: true }
        ]
      },

      {
        id: 'tricks',
        title: 'Boss level tips',
        sheet: 'Dashboard',
        sheets: { Dashboard: done },
        steps: [
          { say: 'The boss round has five pieces: totals, a lookup, a warning colour, a PivotTable and a chart.', point: 'cell:A1' },
          { say: 'Do the totals first. The chart is drawn from them.', point: 'cell:B2' },
          { say: 'Read the chart type twice. A column chart stands up; a bar chart lies sideways.', point: 'cell:A2' },
          { say: 'The clock only starts when you press Download. Go get that money!', happy: true }
        ]
      }
    ]
  };
})();
