/* MISSION CONTENT: Associate mock round (MO-210). Timed, original tasks that mix the Associate topics. */
(function () {
  'use strict';

  const WORDS = ['Pens', 'Paper', 'Tape', 'Ink', 'Stamps', 'Folders'];
  const messy = ['  ava STONE', 'BEN  lopez ', 'carla   Khan', ' DIEGO moreau', 'elena PARK '];

  // A short list of numbers and one answer under it. o = { answer, formula(range, refs), parts, text, hints, format }
  const over = o => XQKit.calc({
    list: { labels: i => WORDS[i], values: random => Array.from({ length: 5 }, () => random.int(2, 40) * 5), style: 'input' },
    answer: o.answer, format: o.format,
    formula: c => o.formula(c.list.range, c.list.refs),
    parts: c => o.parts(c.list.range),
    tries: c => [{ [c.list.refs[0]]: c.list.vals[0] + 25 }, { [c.list.refs[4]]: c.list.vals[4] + 60 }],
    text: () => o.text,
    hints: c => o.hints(c.list.range),
    need: c => c.list.refs
  });

  const total = over({ answer: 'Total', formula: r => `SUM(${r})`, parts: r => [['SUM', 'Adds a list.'], [r, 'The numbers above.']], text: 'Add up the five numbers in the list.', hints: r => ['SUM adds a list.', `The list is ${r}.`, `=SUM(${r})`] });
  const average = over({ answer: 'Average', formula: r => `AVERAGE(${r})`, parts: r => [['AVERAGE', 'The typical value.'], [r, 'The numbers above.']], text: 'What is the average of the five numbers?', hints: r => ['Typical means average.', `The list is ${r}.`, `=AVERAGE(${r})`] });
  const gap = over({ answer: 'Biggest minus smallest', formula: r => `MAX(${r})-MIN(${r})`, parts: r => [[`MAX(${r})`, 'The biggest number.'], [`MIN(${r})`, 'The smallest.'], ['-', 'The gap between them.']], text: 'How far apart are the biggest and the smallest number? Subtract the smallest from the biggest.', hints: r => ['Two functions: one for biggest, one for smallest.', 'Subtract one from the other.', `=MAX(${r})-MIN(${r})`] });
  const big = over({ answer: 'How many are 100 or more', format: 'number', formula: r => `COUNTIF(${r},">=100")`, parts: r => [['COUNTIF', 'Counts the boxes that pass a test.'], ['">=100"', 'The test: 100 or more.']], text: 'How many of the five numbers are 100 or more?', hints: r => ['COUNTIF(where to look, the test).', 'The test goes in quote marks.', `=COUNTIF(${r},">=100")`] });

  const share = XQKit.table({
    heads: ['Cost', 'Amount', 'Share'], reads: ['B'], styles: ['input', 'inputMoney'], format: 'percent', lockInputs: false,
    rows: random => random.shuffle(['Rent', 'Wages', 'Supplies', 'Power']).map(n => [n, random.int(2, 30) * 50]),
    formula: (r, c) => `B${r}/SUM(${c.lock('B')})`,
    parts: (r, c) => [[`B${r}`, 'This cost.'], [`SUM(${c.lock('B')})`, 'The total of all costs. The $ locks the list so it does not slide when copied.']],
    tries: r => [{ ['B' + r]: 10 }],
    text: c => 'What share of the total is each cost? Divide each amount by the total. Format the answers as percents.',
    hints: c => ['This cost divided by the total of all of them.', 'Lock the total range with $ (F4).', `=B${c.first}/SUM($B$${c.first}:$B$${c.last})`]
  });

  const pass = XQKit.table({
    inputs: [['Pass mark', r => r.pick([60, 70])]],
    heads: ['Student', 'Score', 'Result'], reads: ['B'],
    rows: random => ['Ava', 'Ben', 'Carla', 'Diego', 'Elena'].map((n, i) => [n, [random.int(40, 59), random.int(60, 69), random.int(70, 100), 70, 60][i]]),
    formula: (r, c) => `IF(B${r}>=${c.inputs[0].fixed},"Pass","Retry")`,
    parts: (r, c) => [[`B${r}>=${c.inputs[0].fixed}`, 'At least the pass mark?'], ['"Pass","Retry"', 'The two answers.']],
    tries: (r, c) => [{ ['B' + r]: c.inputs[0].v }, { ['B' + r]: c.inputs[0].v - 1 }],
    text: c => `A score at or above the pass mark is "Pass"; anything lower is "Retry".`,
    hints: c => ['IF(question, yes answer, no answer).', 'Lock the pass mark with $.', `=IF(B${c.first}>=${c.inputs[0].fixed},"Pass","Retry")`]
  });

  const tidy = XQKit.table({
    heads: ['Name as typed', 'Clean name'], reads: ['A'], lockInputs: false,
    rows: random => random.shuffle(messy).map(n => [n]),
    formula: r => `PROPER(TRIM(A${r}))`,
    parts: r => [[`TRIM(A${r})`, 'Removes extra spaces.'], ['PROPER(...)', 'Capital first letters.']],
    tries: r => [{ ['A' + r]: '  zed  QUINN ' }],
    text: c => 'Clean the names: remove the extra spaces and give each name capital first letters.',
    hints: c => ['Two functions, one inside the other.', 'TRIM first, then PROPER.', `=PROPER(TRIM(A${c.first}))`]
  });

  const join = XQKit.table({
    heads: ['First', 'Last', 'Full name'], reads: ['A', 'B'], lockInputs: false,
    rows: random => random.shuffle(['Ava', 'Ben', 'Carla', 'Diego']).map((f, i) => [f, ['Stone', 'Lopez', 'Khan', 'Moreau'][i]]),
    formula: r => `A${r}&" "&B${r}`,
    parts: r => [[`A${r}`, 'The first name.'], ['&" "&', 'Glue, with a space in the middle.'], [`B${r}`, 'The last name.']],
    tries: r => [{ ['A' + r]: 'Zed' }],
    text: c => 'Join the first and last name into one, with a space between.',
    hints: c => ['The & sign glues text together.', 'Put a space between, in quote marks.', `=A${c.first}&" "&B${c.first}`]
  });

  XQKit.level({
    id: 'mock210', topic: 'Associate mock round', icon: 'exam', title: 'Practice exam: Associate',
    exams: ['MO-210'], objective: 'MO-210 · Mixed practice across the Associate topics, against the clock',
    fileName: 'Mock-210', heading: 'The practice exam', sheet: 'Exam', sheetTitle: 'MO-210 practice: original tasks, no help', timeLimit: 1200,
    colWidths: [26, 16, 16],
    story: {
      from: 'Dana, Exam coach',
      messages: ['This is a dress rehearsal. Original tasks, the kind of thing the Associate exam asks for.', 'Totals, averages, shares, decisions, tidy text. No walkthroughs in the timed part.', 'Do the easy ones first, and keep an eye on the clock.'],
      button: 'Show me how to sit it.'
    },
    lesson: [
      { title: 'Read the whole task', text: 'Most lost marks are a number typed instead of a cell pointed at, or a formula that works once and breaks when copied.' },
      { title: 'Point, do not type', text: 'Click the cells in a formula. Then changing a number changes the answer, which is exactly what a checker tries.' },
      { title: 'Lock what stays put', text: 'A total or a limit that every row uses needs $ so it does not slide when you copy down.', formula: '=B6/SUM($B$6:$B$9)' },
      { title: 'Save, then submit', text: 'Ctrl+S before you upload. An unsaved file shows blanks.' }
    ],
    guided: [['Add them up', total], ['Pass or retry', pass], ['Tidy the names', tidy]],
    challenge: [['Add them up', total], ['The average', average], ['Biggest minus smallest', gap], ['How many are big', big], ['Share of the costs', share], ['Pass or retry', pass], ['Tidy the names', tidy], ['Full names', join]],
    reactions: { win: 'Dana: "That is exam-ready work. Book the real one."', late: 'Dana: "Everything right, but the clock ran out. Practise being faster."', fail: 'Dana: "Not yet. Look at the ones that were wrong and try again."' }
  });

  XQKit.tour('mock210', {
    title: 'How to sit the round', cols: [['A', 150], ['B', 110]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Cost', B1: 'Amount', A2: 'Rent', B2: '800', A3: 'Power', B3: '200' },
    say: [
      ['This round mixes every Associate topic. The tasks are original, so there is nothing to memorise: read the task and use the right tool.'],
      ['Answer with formulas that point at cells, never typed numbers.', ['B2', 'B3']],
      ['Lock the cells that must stay put with $, then copy down and check the LAST row too.']
    ],
    tips: [
      ['Tip: do the quick ones first. A total or an average takes seconds.'],
      ['Tip: if a task asks for a percent, format the answer cell as a percent.'],
      ['Tip: save with Ctrl+S before you upload. Good luck!']
    ]
  });
})();
