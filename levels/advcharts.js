/* MISSION CONTENT: Advanced charts. The question decides the chart, and the finishing touches (title, data labels) make it ready to show. */
(function () {
  'use strict';

  const KIND = { column: 'column chart', bar: 'bar chart', line: 'line chart', pie: 'pie chart' };

  // One small list and the chart it should become. o.want = { type, types?, title, dataLabels? }
  const job = (index, o) => ({ top, random }) => {
    const head = top + 1, first = top + 2, last = head + o.names.length;
    const cells = { ['A' + head]: { v: o.heads[0], s: 'label' }, ['B' + head]: { v: o.heads[1], s: 'label' } };
    const numbers = o.numbers(random);
    o.names.forEach((name, i) => {
      cells['A' + (first + i)] = { v: name, s: 'plain' };
      cells['B' + (first + i)] = { v: numbers[i], s: 'plain' };
    });
    const block = `A${head}:B${last}`;
    return {
      cells,
      targets: [{ cell: 'A' + top, chart: { labels: `A${first}:A${last}`, values: `B${first}:B${last}`, ...o.want } }],
      place: 'Task ' + index,
      text: o.text(block),
      steps: [`Select ${block}, the headings too.`, `Insert > Charts > ${o.button}.`, `Click on "Chart Title" and type ${o.want.title}.`, ...(o.want.dataLabels ? ['Click the chart, then the [[+]] button beside it, and tick Data Labels.'] : [])],
      hints: o.hints
    };
  };

  const spread = (lo, hi, count) => random => random.shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, count);
  const climbing = (start, step, count) => random => Array.from({ length: count }, (_, i) => start + i * step + random.int(-Math.floor(step / 2), step));
  const shares = random => random.shuffle([45, 25, 20, 10]);

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'advcharts',
    topic: 'Advanced charts',
    icon: 'forecast',
    title: 'The board wants pictures, polished',
    exams: ['MO-211'],
    objective: 'MO-211 · Choose the chart that answers the question, then finish it: title and data labels',
    checker: 'chart',
    fileName: 'Advanced-charts-Board',
    note: 'Make each chart on this sheet from its own list. Give every chart a title, and data labels when asked. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Priya, Operations lead',
      messages: ['The board reads one slide per question, and they decide in thirty seconds.', 'A chart that answers the wrong question loses the room.', 'Read each question, pick the chart that answers it, and finish it so it can stand alone.'],
      button: 'Show me how to choose.'
    },

    lesson: [
      { title: 'Start from the question', text: 'How big is each one? Columns or bars. How is it changing? A line. What share is each part? A pie. The question picks the chart.' },
      { title: 'Finish it', text: 'A chart for a board stands alone. It needs a title that says what it shows, and data labels when the exact numbers matter.' },
      { title: 'Select the right cells', text: 'Select the names and the numbers together, headings included, so Excel names each piece for you. Selecting extra cells puts extra pieces in the chart.' },
      { title: 'Change your mind later', text: 'Chose wrong? Right-click the chart and choose Change Chart Type. The numbers stay.' }
    ],

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: three slides, no clock',
      colWidths: [24, 14],
      tasks: [
        { id: 'g1', title: 'Which region sells most?', build: job(1, { heads: ['Region', 'Sales'], names: ['North', 'South', 'East', 'West'], numbers: spread(40, 200, 4), want: { type: 'column', types: ['column', 'bar'], title: 'Sales by Region', dataLabels: true }, button: 'Clustered Column', text: b => `Which region sells the most? Chart ${b} so they are easy to compare, with a title and data labels.`, hints: ['Comparing a few things side by side.', `A ${KIND.column} (or bar) works, then add a title and Data Labels.`] }) },
        { id: 'g2', title: 'Where are we heading?', build: job(2, { heads: ['Month', 'Orders'], names: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], numbers: climbing(300, 50, 6), want: { type: 'line', title: 'Orders by Month' }, button: 'Line', text: b => `The board asks: which way are orders heading? Chart ${b} with a title.`, hints: ['Change over time in order.', `Use a ${KIND.line}.`] }) },
        { id: 'g3', title: 'Who gets the budget?', build: job(3, { heads: ['Team', 'Share'], names: ['Sales', 'Support', 'Product', 'Admin'], numbers: shares, want: { type: 'pie', title: 'Budget Share', dataLabels: true }, button: 'Pie', text: b => `What share of the budget does each team get? Chart ${b} with a title and data labels.`, hints: ['Parts of one whole.', `A ${KIND.pie}, with Data Labels.`] }) }
      ]
    },

    challenge: {
      timeLimit: 720,
      heading: 'Four slides for the board',
      sheetName: 'Board',
      sheetTitle: 'Board meeting: pick and polish',
      colWidths: [34, 14],
      tasks: [
        { id: 'c1', title: 'Customers over the year', build: job(1, { heads: ['Quarter', 'Customers'], names: ['Q1', 'Q2', 'Q3', 'Q4'], numbers: climbing(900, 120, 4), want: { type: 'line', title: 'Customers by Quarter', dataLabels: true }, button: 'Line', text: b => `Is the customer base growing? Chart ${b} the best way, with a title and data labels so they can read the exact numbers.`, hints: ['The question is about change over time.', `A ${KIND.line}, then Data Labels.`] }) },
        { id: 'c2', title: 'Where the money comes from', build: job(2, { heads: ['Source', 'Percent'], names: ['Subscriptions', 'One-off sales', 'Training', 'Other'], numbers: shares, want: { type: 'pie', title: 'Where Revenue Comes From', dataLabels: true }, button: 'Pie', text: b => `What share of revenue does each source bring? Chart ${b} with a title and data labels.`, hints: ['Shares of one whole.', `A ${KIND.pie}, with Data Labels.`] }) },
        { id: 'c3', title: 'Long complaints', build: job(3, { heads: ['Complaint', 'Count'], names: ['Slow delivery times', 'Confusing invoices', 'Hard to reach support', 'Packaging damaged'], numbers: spread(10, 90, 4), want: { type: 'bar', title: 'Top Complaints', dataLabels: true }, button: 'Clustered Bar', text: b => `Rank the complaints in ${b}. The names are long, so use bars lying sideways, with a title and data labels.`, hints: ['Long names fit on bars lying sideways.', `A ${KIND.bar}, then Data Labels.`] }) },
        { id: 'c4', title: 'Best day of the week', build: job(4, { heads: ['Day', 'Calls'], names: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], numbers: spread(40, 160, 5), want: { type: 'column', types: ['column', 'bar'], title: 'Calls by Day' }, button: 'Clustered Column', text: b => `Which day is the busiest? Chart ${b} so the days are easy to compare, with a title.`, hints: ['Comparing a few things side by side.', 'Columns make the tallest one obvious.'] }) }
      ]
    },

    reactions: {
      win: 'Priya: "The board decided in twenty seconds. A record."',
      late: 'Priya: "Great slides, but the board already voted. Next quarter!"',
      fail: 'Priya: "One slide answers the wrong question. Check the chart types and finishing touches."'
    }
  });

  XQKit.tour('advcharts', {
    title: 'Pick, then polish', cols: [['A', 130], ['B', 100]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Region', B1: 'Sales', A2: 'North', B2: '120', A3: 'South', B3: '90', A4: 'East', B4: '160', A5: 'West', B5: '70' },
    say: [
      ['A chart answers one question, so read the question first. "Which is biggest?" wants columns or bars.', ['A1', 'B1', 'A2', 'B2']],
      ['"Which way is it heading?" wants a line. "What share is each?" wants a pie.'],
      ['Then finish it. Select the names and the numbers together, headings included, then Insert > Charts.', ['A1', 'B5']],
      ['Give it a title that says what it shows. Add data labels (the + button beside the chart) when exact numbers matter.']
    ],
    tips: [
      ['Tip: a pie only works for parts of one whole. Four or five slices is plenty.'],
      ['Tip: long names fit better on bars lying sideways than under columns.'],
      ['Tip: if you picked the wrong type, right-click the chart and choose Change Chart Type. Good luck!']
    ]
  });
})();
