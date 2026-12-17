/* MISSION CONTENT: the Excel Dashboard boss level. All words, data and tasks live here. */
(function () {
  'use strict';

  const REGIONS = ['East', 'North', 'South', 'West'];
  const PEOPLE = ['Ana', 'Ben', 'Chloe', 'Dev', 'Elena', 'Farid'];
  const PRODUCTS = ['Chair', 'Desk', 'Lamp', 'Monitor', 'Shelf'];

  function generate(random) {
    return Array.from({ length: 60 }, (_, i) => {
      const units = random.int(1, 12);
      return {
        order: 7001 + i,
        region: i < REGIONS.length ? REGIONS[i] : random.pick(REGIONS),
        person: i < PEOPLE.length ? PEOPLE[i] : random.pick(PEOPLE),
        product: i < PRODUCTS.length ? PRODUCTS[i] : random.pick(PRODUCTS),
        units,
        amount: units * random.int(15, 140)
      };
    });
  }

  const task = (id, title, place, demo, build) => ({ id, title, demo, build: o => ({ place, ...build(o) }) });
  const note = (top, text) => ({ ['A' + (top + 1)]: { v: text, s: 'note' } });

  // The region totals are always the first task, so the chart and data bars can rely on rows 6 to 9.
  const totals = ({ top }) => {
    const cells = { ['A' + (top + 1)]: { v: 'Region', s: 'header' }, ['B' + (top + 1)]: { v: 'Total sales', s: 'header' } };
    const targets = REGIONS.map((region, i) => {
      const row = top + 2 + i;
      cells['A' + row] = { v: region, s: 'plain' };
      return { cell: 'B' + row, sum: 'amount', criteria: [{ column: 'region', op: '=', cell: 'A' + row }] };
    });
    return { cells, targets, text: 'In B6 to B9, total the Amount sold in each region. Write one formula and copy it down.' };
  };

  const chart = (type, text) => ({ top }) => ({
    cells: note(top, text),
    targets: [{ cell: 'A' + top, chart: { type, labels: 'A6:A9', values: 'B6:B9' } }],
    text
  });

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'dashboard',
    topic: 'Boss: Excel Dashboard',
    icon: 'dashboard',
    title: 'The investors are in the lobby',
    exams: ['MO-210', 'MO-211'],
    objective: 'Mixed practice · MO-210 charts and conditional formatting · MO-211 SUMIFS, XLOOKUP and PivotTables',
    checker: 'dashboard',
    fileName: 'Mission-Dashboard',
    note: 'Build the dashboard on this sheet. Fill the yellow cells with formulas. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Jordan, Chief Executive',
      messages: [
        'The investors are early. They are in the lobby drinking our bad coffee.',
        'I need one page that shows how we are selling. Totals, a picture, the problems.',
        'Everything you have learned, on one sheet. No pressure. Lots of pressure.'
      ],
      button: 'Show me what a dashboard is.'
    },

    lesson: [
      { title: 'One page, answers first', text: 'A dashboard puts the few numbers people ask about on one sheet, so nobody has to dig through the records.' },
      { title: 'Totals that stay true', text: 'Headline numbers come from formulas, so they follow the records.', formula: '=SUMIFS(add these, test these, for this)', example: '=SUMIFS(Sales!$F$2:$F$61, Sales!$B$2:$B$61, A6)' },
      { title: 'A picture', text: 'Select the names and numbers together, then Insert > Charts. Column bars stand up; bar charts lie sideways. Always give it a title.' },
      { title: 'Make problems jump out', text: 'Conditional Formatting colours what needs attention, and data bars show size inside the cells.' },
      { title: 'The deeper question', text: 'XLOOKUP fetches one record. A PivotTable summarizes all of them a new way.', formula: '=XLOOKUP(find this, in here, bring back this)' }
    ],

    data: {
      sheetName: 'Sales',
      columns: [
        { key: 'order', header: 'Order', width: 9 },
        { key: 'region', header: 'Region', width: 10 },
        { key: 'person', header: 'Salesperson', width: 14 },
        { key: 'product', header: 'Product', width: 11 },
        { key: 'units', header: 'Units', width: 8 },
        { key: 'amount', header: 'Amount', width: 11, style: 'money' }
      ],
      generate
    },

    guided: {
      sheetName: 'Mini Dashboard',
      sheetTitle: 'Mini Dashboard: totals, a chart and data bars',
      colWidths: [24, 16],
      tasks: [
        task('g1', 'Headline totals', 'B6:B9', 'totals', o => ({
          ...totals(o),
          steps: ['In B6 type =SUMIFS( and pick the Amount column on the Sales sheet. Press [[F4]].', 'Type a comma, pick the Region column, press [[F4]].', 'Type a comma, click A6, type ) and press [[Enter]].', 'Drag the little square in B6 down to B9.'],
          hints: ['What to add comes first, then where to test, then what to look for.', '=SUMIFS(Sales!$F$2:$F$61, Sales!$B$2:$B$61, A6)']
        })),
        task('g2', 'Draw it', 'Task 2', 'chart', o => ({
          ...chart('column', 'Make a column chart of the region totals (A5 to B9) and give it a title.')(o),
          steps: ['Select A5 to B9.', 'Insert > Charts > Clustered Column.', 'Click on "Chart Title" and type Sales by Region, then press [[Enter]].'],
          hints: ['Select the names and the numbers together.', 'Insert tab, then the column chart button.']
        })),
        task('g3', 'Bars in the cells', 'B6:B9', 'bars', ({ top }) => {
          const text = 'Add Data Bars to the totals in B6 to B9.';
          return {
            cells: note(top, text),
            targets: [{ cell: 'B6', range: 'B6:B9', rule: { kind: 'bars' } }],
            text,
            steps: ['Select B6 to B9.', 'Home > Conditional Formatting > Data Bars.', 'Pick the blue one.'],
            hints: ['Select the four totals first.', 'Conditional Formatting has a Data Bars menu.']
          };
        })
      ]
    },

    challenge: {
      timeLimit: 900,
      heading: 'Build the dashboard',
      sheetName: 'Dashboard',
      sheetTitle: 'Dashboard: five pieces, one page',
      colWidths: [24, 16],
      tasks: [
        task('c1', 'Headline numbers', 'B6:B9', undefined, o => ({
          ...totals(o),
          hints: ['One SUMIFS, copied down.', 'Lock the two Sales columns with [[F4]], and leave the region cell free.']
        })),
        task('c2', 'The order they will ask about', 'B13:B14', undefined, ({ top, rows, random }) => {
          const wanted = random.pick(rows).order;
          const order = 'B' + (top + 1);
          const look = (row, column) => ({ cell: 'B' + row, lookup: order, find: 'Sales!A2:A61', give: `Sales!${column}2:${column}61` });
          return {
            cells: {
              ['A' + (top + 1)]: { v: 'Order number', s: 'header' }, [order]: { v: wanted, s: 'input' },
              ['A' + (top + 2)]: { v: 'Salesperson', s: 'plain' },
              ['A' + (top + 3)]: { v: 'Amount', s: 'plain' }
            },
            targets: [look(top + 2, 'C'), look(top + 3, 'F')],
            text: `Order ${wanted} is the one the investors heard about. In B13 and B14, look up who sold it and for how much.`,
            hints: ['Two lookups: same order number, different column coming back.', '=XLOOKUP(B12, Sales!A2:A61, Sales!C2:C61), then column F for the amount.']
          };
        }),
        task('c3', 'Flag the problem', 'B19:B24', undefined, ({ top, random }) => {
          const limit = random.int(4, 6);
          const counts = random.shuffle([1, 2, 3, 7, 8, 9]);
          const cells = {
            ['A' + (top + 1)]: { v: 'Late-delivery limit', s: 'label' }, ['B' + (top + 1)]: { v: limit, s: 'input' },
            ['A' + (top + 2)]: { v: 'Salesperson', s: 'header' }, ['B' + (top + 2)]: { v: 'Late deliveries', s: 'header' }
          };
          PEOPLE.forEach((person, i) => {
            cells['A' + (top + 3 + i)] = { v: person, s: 'plain' };
            cells['B' + (top + 3 + i)] = { v: counts[i], s: 'plain' };
          });
          return {
            cells,
            targets: [{ cell: 'B' + (top + 3), range: `B${top + 3}:B${top + 8}`, rule: { kind: 'greater', ref: 'B' + (top + 1) } }],
            text: 'Colour the late-delivery counts in B19 to B24 that are over the limit in B17. The rule must point at B17.',
            hints: ['Highlight Cells Rules has what you need.', 'Greater Than, then click B17 instead of typing a number.']
          };
        }),
        task('c4', 'Sales by product', 'Task 4', undefined, ({ top }) => {
          const text = 'Make a PivotTable (on a new sheet) showing the total Amount for each Product.';
          return {
            cells: note(top, text),
            targets: [{ cell: 'A' + top, pivot: { rows: ['Product'], cols: [], value: 'Amount', how: 'sum' } }],
            text,
            hints: ['Click in the Sales list, then Insert > PivotTable.', 'Product in Rows, Amount in Values.']
          };
        }),
        task('c5', 'The picture', 'Task 5', undefined, o => ({
          ...chart('bar', 'Make a BAR chart (sideways bars) of the region totals in A5 to B9, with a title, on the Dashboard sheet.')(o),
          hints: ['Select A5 to B9 first.', 'Insert > Charts > Bar, not Column. Then click the title and type your own.']
        }))
      ]
    },

    reactions: {
      win: 'Jordan: "They stopped talking and started pointing at the chart. We got the money."',
      late: 'Jordan: "Beautiful page. I stalled them with a second pot of that coffee."',
      fail: 'Jordan: "Close. An investor WILL click on exactly that."'
    }
  });
})();
