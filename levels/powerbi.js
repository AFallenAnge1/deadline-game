/* MISSION CONTENT: Power BI. Power BI itself is a separate tool, so this mission is the Excel half of the job:
   shaping a tidy table with helper columns that a Power BI report can use. */
(function () {
  'use strict';

  const PRODUCTS = ['Tea', 'Coffee', 'Cocoa', 'Juice', 'Water', 'Soda'];
  const dates = (random, n) => Array.from({ length: n }, () => XQMission.excelDate(2025, random.int(1, 12), random.int(1, 28)));

  // A date column and one helper column pulled from it.
  const fromDate = (head, formula, say, text, hint) => XQKit.table({
    heads: ['Date', head], reads: ['A'], styles: ['inputDate'], format: 'number', lockInputs: false,
    rows: random => dates(random, 5).map(d => [d]),
    formula: r => formula(r),
    parts: r => say(r),
    tries: r => [{ ['A' + r]: XQMission.excelDate(2024, 11, 5) }, { ['A' + r]: XQMission.excelDate(2026, 3, 30) }],
    text: () => text,
    hints: c => [hint, 'Point at the date cell.', '=' + formula(c.first)]
  });
  const year = fromDate('Year', r => `YEAR(A${r})`, r => [[`YEAR(A${r})`, 'YEAR pulls the year out of a date.']], 'Power BI likes a column for each thing you will want to group by. Make a Year column from each date.', 'There is a function named after the thing you want.');
  const month = fromDate('Month number', r => `MONTH(A${r})`, r => [[`MONTH(A${r})`, 'MONTH pulls the month number (1 to 12) out of a date.']], 'Make a Month number column from each date, so a report can group by month.', 'Same idea as year, a different function.');
  const quarter = fromDate('Quarter', r => `ROUNDUP(MONTH(A${r})/3,0)`, r => [[`MONTH(A${r})`, 'The month number, 1 to 12.'], ['/3', 'Three months make a quarter.'], ['ROUNDUP(..., 0)', 'Round UP, so months 1 to 3 give 1, months 4 to 6 give 2, and so on.']], 'Make a Quarter column (1 to 4). A quarter is three months: divide the month number by 3 and round UP.', 'MONTH first, then divide by 3, then round up.');

  const revenueCol = XQKit.table({
    heads: ['Product', 'Units', 'Price', 'Revenue'], reads: ['B', 'C'], styles: ['input', 'input', 'inputMoney'], lockInputs: false,
    rows: random => random.shuffle(PRODUCTS).slice(0, 5).map(p => [p, random.int(2, 40), random.int(2, 12) + random.pick([0, 0.5])]),
    formula: r => `B${r}*C${r}`,
    parts: r => [[`B${r}`, 'Units sold.'], ['*', 'Times'], [`C${r}`, 'the price of one.']],
    tries: r => [{ ['B' + r]: 7 }, { ['C' + r]: 9 }],
    text: c => 'Add a Revenue column: units times price, for every row. A report can then add up or chart revenue without extra work.',
    hints: c => ['Units times price.', 'Write it once, then copy down.', `=B${c.first}*C${c.first}`]
  });

  const size = XQKit.table({
    inputs: [['Big order from', r => r.pick([100, 150, 200]), 'inputMoney']],
    heads: ['Order', 'Revenue', 'Size'], reads: ['B'], styles: ['input', 'inputMoney'],
    rows: random => ['A-1', 'A-2', 'A-3', 'A-4', 'A-5'].map(o => [o, random.int(2, 40) * 10]),
    formula: (r, c) => `IF(B${r}>=${c.inputs[0].fixed},"Big","Small")`,
    parts: (r, c) => [[`B${r}>=${c.inputs[0].fixed}`, 'Is the order at least the big-order line?'], ['"Big","Small"', 'A label a report can group and filter by.']],
    tries: (r, c) => [{ ['B' + r]: c.inputs[0].v }, { ['B' + r]: c.inputs[0].v - 1 }],
    text: c => `Label each order "Big" if its revenue is at least ${c.inputs[0].ref}, and "Small" if not. Reports can then group by size.`,
    hints: c => ['IF the revenue reaches the line.', 'Lock the line with $.', `=IF(B${c.first}>=${c.inputs[0].fixed},"Big","Small")`]
  });

  const regions = XQKit.table({
    heads: ['Region as typed', 'Clean region'], reads: ['A'], lockInputs: false,
    rows: random => random.shuffle(['  north', 'SOUTH ', 'East  ', ' wEST', 'north ']).map(x => [x]),
    formula: r => `PROPER(TRIM(A${r}))`,
    parts: r => [[`TRIM(A${r})`, 'Removes the stray spaces.'], ['PROPER(...)', 'Makes the first letter a capital. Now every label looks the same.']],
    tries: r => [{ ['A' + r]: '  zed  ' }],
    text: c => 'These region names have stray spaces and mixed capitals. Make a clean column: no stray spaces and a capital first letter.',
    hints: c => ['TRIM first, then PROPER.', 'One function inside the other.', `=PROPER(TRIM(A${c.first}))`]
  });

  const margin = XQKit.table({
    heads: ['Product', 'Price', 'Cost', 'Margin'], reads: ['B', 'C'], styles: ['input', 'inputMoney', 'inputMoney'], format: 'percent', lockInputs: false,
    rows: random => random.shuffle(PRODUCTS).slice(0, 5).map(p => { const price = random.int(4, 20); return [p, price, Math.round(price * random.pick([0.4, 0.5, 0.6, 0.7]) * 100) / 100]; }),
    formula: r => `(B${r}-C${r})/B${r}`,
    parts: r => [[`(B${r}-C${r})`, 'What one item earns after its cost.'], [`/B${r}`, 'As a share of the price. A percent column is easy for a report to compare.']],
    tries: r => [{ ['B' + r]: 30 }, { ['C' + r]: 1 }],
    text: c => 'Add a Margin column: what one item earns as a share of its price. Format the answers as percents.',
    hints: c => ['(Price minus cost) divided by price.', 'Format as a percent.', `=(B${c.first}-C${c.first})/B${c.first}`]
  });

  const shareOf = XQKit.table({
    heads: ['Product', 'Revenue', 'Share'], reads: ['B'], styles: ['input', 'inputMoney'], format: 'percent', lockInputs: false,
    rows: random => random.shuffle(PRODUCTS).slice(0, 5).map(p => [p, random.int(5, 60) * 10]),
    formula: (r, c) => `B${r}/SUM(${c.lock('B')})`,
    parts: (r, c) => [[`B${r}`, 'This product\'s revenue.'], [`SUM(${c.lock('B')})`, 'All revenue, locked with $ so the range stays put.']],
    tries: r => [{ ['B' + r]: 5 }],
    text: c => 'Add a Share column: each product\'s part of all the revenue. Format the answers as percents.',
    hints: c => ['This row divided by the whole column.', 'Lock the total range with $.', `=B${c.first}/SUM($B$${c.first}:$B$${c.last})`]
  });

  XQKit.level({
    id: 'powerbi', topic: 'Power BI', icon: 'powerbi', title: 'Feed the dashboard tool',
    exams: ['Separate tool, not MOS Excel'], objective: 'Finance · Shape tidy data in Excel for Power BI: date parts, calculated columns, labels and clean text',
    fileName: 'PowerBI-Prep', heading: 'Prepare the table', sheet: 'Prep', sheetTitle: 'Sales table: ready for a Power BI report',
    colWidths: [22, 16, 16, 16],
    story: {
      from: 'Zoe, Data analyst',
      messages: ['The team wants a Power BI report with filters, charts and a map. Power BI can clean data in Power Query, but a tidy table saves you the work.', 'It likes a tidy table: one fact per column, clean labels, and helper columns for the things people will group by.', 'Most of the work is getting the table ready in Excel. Let me show you what Power BI wants to see.'],
      button: 'Show me what Power BI likes.'
    },
    lesson: [
      { title: 'Tidy in, good report out', text: 'Power BI reads a table: headings in the first row, one record per row, one kind of thing per column. No blank rows, no totals in the middle, no merged boxes.' },
      { title: 'Helper columns', text: 'To group sales by year or quarter, the table needs a Year or Quarter column. Pull them out of the date with YEAR, MONTH and a little maths.', formula: '=YEAR(A2)' },
      { title: 'Calculated columns and labels', text: 'Revenue (units times price), margin (a percent) and Big/Small labels are all calculated columns. Do it once in the table and every chart can use it.', example: '=IF(B2>=$B$5,"Big","Small")' },
      { title: 'Clean text', text: 'A leading space makes " north" a separate region in Power BI. Capitals and trailing spaces are merged, but clean them anyway so labels look right. TRIM removes stray spaces, PROPER fixes capitals.', example: '=PROPER(TRIM(A2))' }
    ],
    guided: [['A Year column', year], ['A Month column', month], ['A Revenue column', revenueCol], ['Big or small', size]],
    challenge: [['A Year column', year], ['A Quarter column', quarter], ['A Revenue column', revenueCol], ['Clean region names', regions], ['A Margin column', margin], ['Share of revenue', shareOf]],
    reactions: { win: 'Zoe: "This table is a joy to build a report on. Every chart will just work."', late: 'Zoe: "All correct, but the report was due. Tidy data is faster the second time."', fail: 'Zoe: "Power BI would still choke on a few of these columns."' }
  });

  XQKit.tour('powerbi', {
    title: 'What Power BI likes', cols: [['A', 110], ['B', 70], ['C', 80], ['D', 90]], rows: [1, 2, 3, 4],
    cells: { A1: 'Date', B1: 'Year', C1: 'Quarter', D1: 'Revenue', A2: '2025-05-14', B2: '=YEAR(A2)', C2: '=ROUNDUP(MONTH(A2)/3,0)', D2: '=B2*C2' },
    say: [
      ['Power BI is a different tool, built for interactive reports. This mission is the Excel half: getting the table ready for it.'],
      ['Power BI wants a tidy table: headings in row 1, one record per row, one kind of thing per column.', ['A1', 'B1', 'C1', 'D1']],
      ['To group by year or quarter, the table needs those columns. Pull them out of the date with YEAR and MONTH.', ['B2', 'C2']],
      ['Calculated columns (revenue, margin, Big/Small labels) are done once in the table, and every chart can use them.']
    ],
    tips: [
      ['Tip: no blank rows, no totals in the middle, no merged boxes. They confuse reports.'],
      ['Tip: clean text first. " north" and "north" would be counted as two regions.'],
      ['Tip: for percent columns, format the answer cells as percents. Good luck!']
    ]
  });
})();
