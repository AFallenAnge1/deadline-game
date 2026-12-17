/* MISSION CONTENT: Charts. All words, numbers and tasks live here. */
(function () {
  'use strict';

  const KIND = { column: 'column chart', bar: 'bar chart', line: 'line chart', pie: 'pie chart' };

  // One small two-column list, and the chart it should become. o.want = { type, types?, title, dataLabels? }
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
      steps: o.steps && o.steps(block),
      hints: o.hints
    };
  };

  const spread = (lo, hi, count) => random => random.shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, count);
  // Months that mostly climb, with a believable wobble.
  const climbing = (start, step, count) => random => Array.from({ length: count }, (_, i) => start + i * step + random.int(-Math.floor(step / 2), step));
  // Four parts that add up to 100.
  const parts = random => random.shuffle([40, 30, 20, 10]);

  const steps = (button, title, labels) => block => [
    `Select ${block}, the headings too.`,
    `Insert > Charts > ${button}.`,
    `Click on "Chart Title" and type ${title}, then press [[Enter]].`,
    ...(labels ? ['Click the chart, then the [[+]] button beside it, and tick Data Labels.'] : [])
  ];

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'charts',
    topic: 'Charts',
    icon: 'dashboard',
    title: 'Show them, don\'t tell them',
    exams: ['MO-210'],
    objective: 'MO-210 · Create charts and add titles and data labels',
    checker: 'chart',
    fileName: 'Charts-Gym',
    note: 'Make each chart on this sheet from its own list. Give every chart a title. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Sam, Gym manager',
      messages: [
        'The owners are coming and they do not read tables. They squint at them.',
        'I need pictures: what is popular, what is growing, where the money goes.',
        'Pick the right picture for each question. That is the whole job.'
      ],
      button: 'Show me which chart is which.'
    },

    lesson: [
      { title: 'Compare things', text: 'Which is biggest? Use columns standing up, or bars lying sideways when the names are long.' },
      { title: 'Change over time', text: 'Months or years in order? A line chart shows which way things are heading.' },
      { title: 'Parts of a whole', text: 'Shares that add up to everything? A pie chart. Keep it to a few slices.' },
      { title: 'Make it readable', text: 'Select names and numbers together, use Insert > Charts, then give it a title. Data labels put the numbers on the picture.' }
    ],

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: three pictures, no clock',
      colWidths: [24, 14],
      tasks: [
        {
          id: 'g1', title: 'Which class is busiest?', demo: 'column',
          build: job(1, {
            heads: ['Class', 'Members'], names: ['Yoga', 'Spin', 'Boxing', 'Dance'], numbers: spread(8, 40, 4),
            want: { type: 'column', title: 'Members by Class' },
            text: block => `Make a COLUMN chart from ${block} and give it a title.`,
            steps: steps('Clustered Column', 'Members by Class'),
            hints: ['Select the names and the numbers together.', 'Insert tab, then the column chart button.']
          })
        },
        {
          id: 'g2', title: 'Are we growing?', demo: 'line',
          build: job(2, {
            heads: ['Month', 'Visits'], names: ['Jan', 'Feb', 'Mar', 'Apr', 'May'], numbers: climbing(200, 40, 5),
            want: { type: 'line', title: 'Visits by Month' },
            text: block => `Make a LINE chart from ${block} and give it a title.`,
            steps: steps('Line', 'Visits by Month'),
            hints: ['Months in order call for a line.', 'Insert tab, then the line chart button.']
          })
        },
        {
          id: 'g3', title: 'Where does the money go?', demo: 'pie',
          build: job(3, {
            heads: ['Cost', 'Percent'], names: ['Rent', 'Staff', 'Equipment', 'Cleaning'], numbers: parts,
            want: { type: 'pie', title: 'Where the Money Goes', dataLabels: true },
            text: block => `Make a PIE chart from ${block}, give it a title, and show the data labels.`,
            steps: steps('Pie', 'Where the Money Goes', true),
            hints: ['Parts of one whole call for a pie.', 'After the title: the + button beside the chart, then Data Labels.']
          })
        }
      ]
    },

    challenge: {
      timeLimit: 600,
      heading: 'Four pictures for the owners',
      sheetName: 'Owners',
      sheetTitle: 'Owners meeting: you pick the right chart',
      colWidths: [30, 14],
      tasks: [
        {
          id: 'c1', title: 'Followers over the year',
          build: job(1, {
            heads: ['Month', 'Followers'], names: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], numbers: climbing(500, 90, 6),
            want: { type: 'line', title: 'Followers by Month' },
            text: block => `The owners ask: how have our followers CHANGED month by month? Chart ${block} the best way, with a title.`,
            hints: ['The question is about change over time.', `Use a ${KIND.line}.`]
          })
        },
        {
          id: 'c2', title: 'Share of sales',
          build: job(2, {
            heads: ['Sold', 'Percent'], names: ['Passes', 'Classes', 'Drinks', 'Shirts'], numbers: parts,
            want: { type: 'pie', title: 'Share of Sales', dataLabels: true },
            text: block => `The owners ask: what SHARE of all sales is each thing? Chart ${block} with a title and data labels.`,
            hints: ['Shares of one whole.', `Use a ${KIND.pie}, then add Data Labels.`]
          })
        },
        {
          id: 'c3', title: 'Long names',
          build: job(3, {
            heads: ['Feedback', 'Votes'], names: ['Longer opening hours', 'More shower space', 'Cheaper smoothies', 'Newer weight machines'], numbers: spread(12, 90, 4),
            want: { type: 'bar', title: 'What Members Want', dataLabels: true },
            text: block => `Compare the votes in ${block}. The names are long, so use bars lying sideways, with a title and data labels.`,
            hints: ['Not the standing-up kind.', `Use a ${KIND.bar}, then add Data Labels.`]
          })
        },
        {
          id: 'c4', title: 'Which day is busiest?',
          build: job(4, {
            heads: ['Day', 'Visits'], names: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], numbers: spread(40, 160, 5),
            want: { type: 'column', types: ['column', 'bar'], title: 'Visits by Day' },
            text: block => `The owners ask: which day is BUSIEST? Chart ${block} so the days are easy to compare, with a title.`,
            hints: ['Comparing a few things side by side.', 'Columns (or bars) make the tallest one obvious.']
          })
        }
      ]
    },

    reactions: {
      win: 'Sam: "They pointed at the screen and nodded. Nobody squinted once."',
      late: 'Sam: "Gorgeous charts. I stretched the meeting with a gym tour."',
      fail: 'Sam: "Almost. One of these pictures is telling them the wrong story."'
    }
  });
})();
