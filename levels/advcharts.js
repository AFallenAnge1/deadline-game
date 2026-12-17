/* MISSION CONTENT: Dual-axis charts. Two measures on one picture, and knowing when the second one needs a scale of its own. */
(function () {
  'use strict';

  const WHERE = { true: 'Clustered Column - Line on Secondary Axis', false: 'Clustered Column - Line' };

  // o = { heads: [names, columns, line], names, columns(random), line(random), secondary, title, dataLabels?, text(block), hints }
  const job = (index, o) => ({ top, random }) => {
    const head = top + 1, first = top + 2, last = head + o.names.length;
    const cells = {};
    o.heads.forEach((h, c) => { cells['ABC'[c] + head] = { v: h, s: 'label' }; });
    const columns = o.columns(random), line = o.line(random);
    o.names.forEach((name, i) => {
      cells['A' + (first + i)] = { v: name, s: 'plain' };
      cells['B' + (first + i)] = { v: columns[i], s: 'plain' };
      cells['C' + (first + i)] = { v: line[i], s: 'plain' };
    });
    const block = `A${head}:C${last}`;
    return {
      cells,
      targets: [{ cell: 'A' + top, chart: { type: 'combo', kinds: ['column', 'line'], secondary: o.secondary, title: o.title, dataLabels: !!o.dataLabels,
        labels: `A${first}:A${last}`, values: `B${first}:B${last}`, values2: `C${first}:C${last}` } }],
      place: 'Task ' + index,
      text: o.text(block),
      steps: [`Select ${block}, the headings too.`, `Insert > Charts > Combo > ${WHERE[o.secondary]}.`, `Click on "Chart Title" and type ${o.title}, then press [[Enter]].`, ...(o.dataLabels ? ['Click the chart, then the [[+]] button beside it, and tick Data Labels.'] : [])],
      hints: o.hints
    };
  };

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'], DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const between = (lo, hi, count, by = 1) => random => Array.from({ length: count }, () => random.int(lo, hi) * by);
  const tenths = (lo, hi, count) => random => between(lo, hi, count)(random).map(v => v / 10);

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'advcharts',
    topic: 'Dual-axis charts',
    icon: 'forecast',
    title: 'Two scales, one picture',
    exams: ['MO-211'],
    objective: 'MO-211 · Create and modify dual-axis charts',
    checker: 'chart',
    fileName: 'Dual-axis-charts-Board',
    note: 'Make each chart on this sheet from its own list. Give every chart a title, and data labels when asked. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Priya, Operations lead',
      messages: ['The board wants two things on one slide: how much we sold, and how healthy it was.', 'Last time the percentage line lay flat on the floor and nobody could read it.', 'Give a line its own scale when it needs one, and only then.'],
      button: 'Show me the second axis.'
    },

    lesson: [
      { title: 'Two measures, one picture', text: 'A combo chart draws one measure as columns and the other as a line, such as units sold and return rate.' },
      { title: 'When the line needs its own scale', text: 'Units run in the hundreds, a rate runs under ten. On one scale the line lies flat at the bottom. A secondary axis gives it its own scale on the right side.', formula: 'Insert > Charts > Combo > Clustered Column - Line on Secondary Axis' },
      { title: 'When it does not', text: 'Sales and target are the same kind of number. Keep one scale, or two different scales will make a miss look like a win.' },
      { title: 'Change a chart you already have', text: 'Right-click the line, choose Format Data Series, and pick Secondary Axis. Or use Chart Design > Change Chart Type > Combo.' },
      { title: 'Say what each side means', text: 'In real Excel, add axis titles (Chart Design > Add Chart Element > Axis Titles) so the reader knows which numbers belong to which side.' }
    ],

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: three charts, no clock',
      colWidths: [24, 14, 16],
      tasks: [
        { id: 'g1', title: 'Units and returns', build: job(1, { heads: ['Month', 'Units sold', 'Return rate %'], names: MONTHS, columns: between(40, 90, 6, 10), line: between(2, 9, 6), secondary: true, title: 'Units Sold and Return Rate', text: b => `Show units sold as columns and the return rate as a line you can actually read. Chart ${b} as a combo with a title.`, hints: ['Hundreds of units, single-digit rates: one scale cannot show both.', 'Combo: Clustered Column - Line on Secondary Axis.'] }) },
        { id: 'g2', title: 'Revenue and margin', build: job(2, { heads: ['Quarter', 'Revenue', 'Margin %'], names: QUARTERS, columns: between(40, 90, 4, 1000), line: between(12, 38, 4), secondary: true, title: 'Revenue and Margin', dataLabels: true, text: b => `Is growth still profitable? Chart ${b} as a combo, margin on its own scale, with a title and data labels.`, hints: ['Money in the thousands next to a percentage.', 'Secondary axis for the line, then Data Labels.'] }) },
        { id: 'g3', title: 'Sales against target', build: job(3, { heads: ['Month', 'Sales', 'Target'], names: MONTHS, columns: between(80, 140, 6), line: between(90, 130, 6), secondary: false, title: 'Sales Against Target', text: b => `Show sales as columns and the target as a line, so a miss is obvious. Chart ${b} as a combo with a title. Think before you add a second axis.`, hints: ['Both numbers are the same kind of thing.', 'Combo: Clustered Column - Line, on one shared scale.'] }) }
      ]
    },

    challenge: {
      timeLimit: 720,
      heading: 'Four slides for the board',
      sheetName: 'Board',
      sheetTitle: 'Board meeting: one picture, two measures',
      colWidths: [34, 14, 16],
      tasks: [
        { id: 'c1', title: 'Spend and leads', build: job(1, { heads: ['Month', 'Ad spend', 'Leads'], names: MONTHS, columns: between(20, 60, 6, 100), line: between(30, 95, 6), secondary: true, title: 'Ad Spend and Leads', text: b => `Does spending more bring more leads? Chart ${b} as columns and a line that can both be read, with a title.`, hints: ['Compare the size of the two sets of numbers.', 'The line needs a secondary axis.'] }) },
        { id: 'c2', title: 'Visitors and conversion', build: job(2, { heads: ['Day', 'Visitors', 'Conversion %'], names: DAYS, columns: between(50, 200, 5, 10), line: between(2, 8, 5), secondary: true, title: 'Visitors and Conversion', text: b => `Which days bring crowds, and which bring buyers? Chart ${b} as a combo with a title.`, hints: ['Thousands of visitors, single-digit percentages.', 'The line needs a secondary axis.'] }) },
        { id: 'c3', title: 'Actual against budget', build: job(3, { heads: ['Quarter', 'Actual cost', 'Budget'], names: QUARTERS, columns: between(180, 260, 4, 10), line: between(190, 240, 4, 10), secondary: false, title: 'Actual Cost Against Budget', text: b => `Did we stay inside the budget? Chart ${b} as columns for the actual cost and a line for the budget, with a title.`, hints: ['Both are costs, so compare them on the same scale.', 'Clustered Column - Line, no secondary axis.'] }) },
        { id: 'c4', title: 'Orders and rating', build: job(4, { heads: ['Month', 'Orders', 'Rating out of 5'], names: MONTHS, columns: between(30, 80, 6, 10), line: tenths(35, 49, 6), secondary: true, title: 'Orders and Rating', dataLabels: true, text: b => `Is quality holding while orders change? Chart ${b} as a combo with a title and data labels.`, hints: ['A rating out of 5 disappears next to hundreds of orders.', 'Secondary axis for the line, then Data Labels.'] }) }
      ]
    },

    reactions: {
      win: 'Priya: "Both stories on one slide, and both readable."',
      late: 'Priya: "Lovely charts, but the board already voted. Next quarter!"',
      fail: 'Priya: "One slide misleads. Check which lines need their own scale."'
    }
  });

  XQKit.tour('advcharts', {
    title: 'One picture, two measures', cols: [['A', 90], ['B', 100], ['C', 110]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Month', B1: 'Units sold', C1: 'Return rate %', A2: 'Jan', B2: '620', C2: '4', A3: 'Feb', B3: '710', C3: '6', A4: 'Mar', B4: '540', C4: '3', A5: 'Apr', B5: '680', C5: '8' },
    say: [
      ['Two measures, very different sizes: units in the hundreds, return rate under ten.', ['B1', 'C1', 'B2', 'C2']],
      ['Select all three columns, headings included, then Insert > Charts > Combo.', ['A1', 'C5']],
      ['Pick Clustered Column - Line on Secondary Axis. Columns use the left scale, the line uses the right one.', ['C2', 'C3', 'C4', 'C5']],
      ['If both measures are the same kind, such as sales and target, keep one scale.']
    ],
    tips: [
      ['Tip: a flat line along the bottom usually means it needs a secondary axis.'],
      ['Tip: already made the chart? Right-click the line, Format Data Series, Secondary Axis.'],
      ['Tip: title both axes in real Excel, so nobody reads the line against the wrong side. Good luck!']
    ]
  });
})();
