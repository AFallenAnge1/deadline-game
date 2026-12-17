/* MISSION CONTENT: Newer chart types. Waterfall, histogram, box and whisker, funnel, treemap, sunburst and combo charts, each matched to the question it answers. */
(function () {
  'use strict';

  const LETTERS = 'ABCDE';

  /* o = { heads: [..], columns: (random) => [[col A values], [col B values], ...], want: { type, ... },
           where: 'Insert > ...', text: block => '...', hints, labelCols, kinds? }
     Column 1..labelCols hold words (or none for a histogram), the next column holds numbers, a combo has a second. */
  const job = (index, o) => ({ top, random }) => {
    const head = top + 1, first = top + 2;
    const columns = o.columns(random);
    const rows = columns[0].length, last = head + rows;
    const cells = {};
    o.heads.forEach((h, c) => { cells[LETTERS[c] + head] = { v: h, s: 'label' }; });
    columns.forEach((col, c) => col.forEach((v, r) => { cells[LETTERS[c] + (first + r)] = { v, s: 'plain' }; }));
    const words = o.labelCols || 0;
    const valueCol = LETTERS[words], lastCol = LETTERS[o.heads.length - 1];
    const block = `A${head}:${lastCol}${last}`;
    const want = { values: `${valueCol}${first}:${valueCol}${last}`, ...o.want };
    if (words) want.labels = `A${first}:${LETTERS[words - 1]}${last}`;
    if (o.want.kinds) want.values2 = `${LETTERS[words + 1]}${first}:${LETTERS[words + 1]}${last}`;
    return {
      cells,
      targets: [{ cell: 'A' + top, chart: want }],
      place: 'Task ' + index,
      text: o.text(block),
      steps: [`Select ${block}, the headings too.`, `${o.where}.`, `Click on "Chart Title" and type ${o.want.title}, then press [[Enter]].`],
      hints: o.hints
    };
  };

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const pick = (random, list) => list[random.int(0, list.length - 1)];

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'chartplus',
    topic: 'Newer chart types',
    icon: 'forecast',
    title: 'Beyond columns and pies',
    exams: ['MO-211'],
    objective: 'MO-211 · Waterfall, histogram, box and whisker, funnel, treemap, sunburst and combo charts',
    checker: 'chart',
    fileName: 'Newer-charts-Board',
    note: 'Make each chart on this sheet from its own list. The newer charts are on the Insert tab: a waterfall or funnel under the little waterfall icon, a histogram or box and whisker under the statistics icon, a treemap or sunburst under the hierarchy icon. Give every chart a title. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Marcus, Analytics lead',
      messages: ['Columns and pies only go so far. Some questions need a sharper picture.', 'Where did the profit go? How are the scores spread? Who drops out along the way?', 'Excel has a chart for each of those. Let me show you which, and where to find it.'],
      button: 'Show me the newer charts.'
    },

    lesson: [
      { title: 'Where did it go? Waterfall', text: 'A waterfall starts with a number and shows each rise and fall until the end. Perfect for a budget or profit story.' },
      { title: 'How is it spread? Histogram and box', text: 'A histogram counts how many values fall in each range. A box and whisker shows the middle, the spread and the oddballs for each group.' },
      { title: 'Who drops out? Funnel', text: 'A funnel lines up stages from widest to narrowest, so you see where people leave.' },
      { title: 'Big picture of parts: treemap and sunburst', text: 'A treemap packs shares into boxes. A sunburst does the same in rings, with groups inside groups.' },
      { title: 'Two measures at once: combo', text: 'A combo mixes columns with a line, such as revenue as columns and margin as a line. When the two are very different sizes, put the line on a secondary axis (a second scale on the right), or it lies flat. Insert > Combo, or change one series\' type.' },
      { title: 'Newer charts live in a different place', text: 'They are on the Insert tab behind the small icons, not in the first column and pie menus. A filled map (shaded countries or states) is there too, but it needs an online connection, so you will only see it in real life.' }
    ],

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: three charts, no clock',
      colWidths: [24, 14, 14],
      tasks: [
        { id: 'g1', title: 'Where did the profit go?', build: job(1, { heads: ['Item', 'Amount'], labelCols: 1, columns: random => [['Opening', 'Sales', 'Costs', 'Refunds'], [random.int(200, 400), random.int(120, 300), -random.int(60, 150), -random.int(10, 50)]], want: { type: 'waterfall', title: 'Profit Walk' }, where: 'Insert > Charts > Waterfall, Funnel, Stock, Surface or Radar > Waterfall', text: b => `Show how the money moved: start, rises and falls. Chart ${b} as a waterfall with a title.`, hints: ['A starting number, then rises and falls.', 'Waterfall, under Insert > Charts.'] }) },
        { id: 'g2', title: 'How were the scores spread?', build: job(2, { heads: ['Score'], labelCols: 0, columns: random => [Array.from({ length: 12 }, () => random.int(40, 100))], want: { type: 'histogram', title: 'Score Spread' }, where: 'Insert > Charts > Statistical > Histogram', text: b => `How are the test scores spread out? Chart ${b} as a histogram with a title.`, hints: ['Counting how many fall in each range.', 'Histogram, under the Statistical icon.'] }) },
        { id: 'g3', title: 'Revenue and margin together', build: job(3, { heads: ['Month', 'Revenue', 'Margin'], labelCols: 1, columns: random => [MONTHS.slice(0, 4), Array.from({ length: 4 }, (_, i) => 100 + i * 20 + random.int(0, 15)), Array.from({ length: 4 }, () => random.int(10, 40))], want: { type: 'combo', kinds: ['column', 'line'], secondary: true, title: 'Revenue and Margin' }, where: 'Insert > Charts > Combo > Clustered Column - Line on Secondary Axis', text: b => `Show revenue as columns and margin as a line with its own secondary axis. Chart ${b} as a combo with a title.`, hints: ['Revenue and margin are different sizes, so the line needs a scale of its own.', 'Combo: Clustered Column - Line on Secondary Axis.'] }) }
      ]
    },

    challenge: {
      timeLimit: 840,
      heading: 'Four slides for the analysts',
      sheetName: 'Board',
      sheetTitle: 'Analytics review: pick the sharper chart',
      colWidths: [24, 14, 14],
      tasks: [
        { id: 'c1', title: 'Where do customers drop out?', build: job(1, { heads: ['Stage', 'People'], labelCols: 1, columns: random => { const a = random.int(900, 1200); const b = Math.round(a * 0.6), c = Math.round(b * 0.5), d = Math.round(c * 0.5); return [['Visited', 'Signed up', 'Trialled', 'Paid'], [a, b, c, d]]; }, want: { type: 'funnel', title: 'Sign-up Funnel' }, where: 'Insert > Charts > Waterfall, Funnel, Stock, Surface or Radar > Funnel', text: b => `Show how many people are left at each stage. Chart ${b} as a funnel with a title.`, hints: ['Stages that get narrower.', 'Funnel, with the waterfall icon.'] }) },
        { id: 'c2', title: 'Compare two teams\' spread', build: job(2, { heads: ['Team', 'Score'], labelCols: 1, columns: random => [['Team A', 'Team A', 'Team A', 'Team A', 'Team A', 'Team B', 'Team B', 'Team B', 'Team B', 'Team B'], Array.from({ length: 10 }, (_, i) => (i < 5 ? 60 : 50) + random.int(0, 35))], want: { type: 'box', title: 'Team Scores' }, where: 'Insert > Charts > Statistical > Box and Whisker', text: b => `Compare how spread out each team's scores are. Chart ${b} as a box and whisker with a title.`, hints: ['The middle and spread for each group.', 'Box and Whisker, under Statistical.'] }) },
        { id: 'c3', title: 'Share of sales by product', build: job(3, { heads: ['Product', 'Sales'], labelCols: 1, columns: random => [['Coffee', 'Tea', 'Cake', 'Juice', 'Soup'], random.shuffle([300, 220, 150, 90, 40]).slice(0, 5)], want: { type: 'treemap', title: 'Sales by Product' }, where: 'Insert > Charts > Hierarchy > Treemap', text: b => `Show each product's share as boxes sized by sales. Chart ${b} as a treemap with a title.`, hints: ['Shares as boxes sized by value.', 'Treemap, under Hierarchy.'] }) },
        { id: 'c4', title: 'Region, then product', build: job(4, { heads: ['Region', 'Product', 'Sales'], labelCols: 2, columns: random => [['North', 'North', 'South', 'South'], ['Coffee', 'Tea', 'Coffee', 'Tea'], Array.from({ length: 4 }, () => random.int(40, 200))], want: { type: 'sunburst', title: 'Sales by Region and Product' }, where: 'Insert > Charts > Hierarchy > Sunburst', text: b => `Show sales by region and, inside each, by product. Chart ${b} as a sunburst with a title.`, hints: ['Groups inside groups, in rings.', 'Sunburst, under Hierarchy.'] }) }
      ]
    },

    reactions: {
      win: 'Marcus: "Every question got the right picture. The analysts are asking for more."',
      late: 'Marcus: "Great charts, but the review already started. Next time!"',
      fail: 'Marcus: "One chart is the wrong kind, or missing its title. Check the type and the numbers."'
    }
  });

  XQKit.tour('chartplus', {
    title: 'Which new chart?', cols: [['A', 130], ['B', 100]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Stage', B1: 'People', A2: 'Visited', B2: '900', A3: 'Signed up', B3: '540', A4: 'Trialled', B4: '270', A5: 'Paid', B5: '135' },
    say: [
      ['Some questions need more than columns. "Where did it go?" is a waterfall. "How is it spread?" is a histogram or box and whisker.', ['A1', 'B1']],
      ['"Who drops out?" is a funnel, like this list: each stage smaller than the last.', ['A2', 'B5']],
      ['"What share is each?" can be a treemap, or a sunburst when there are groups inside groups. Two measures at once? A combo.'],
      ['Find them on the Insert tab, behind the small icons. Select the headings and numbers first, then pick the chart.']
    ],
    tips: [
      ['Tip: a histogram needs only one column of numbers. Excel counts them into ranges for you.'],
      ['Tip: for a combo, set one series to a line, and tick Secondary Axis when its numbers are a different size. Good luck!']
    ]
  });
})();
