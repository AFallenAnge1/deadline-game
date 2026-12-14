/* MISSION CONTENT: Counting, joining and list formulas the Associate exam names.
   COUNT, COUNTA, COUNTBLANK, UPPER, LEN, CONCAT, TEXTJOIN, SORT, UNIQUE, SEQUENCE and RANDBETWEEN. */
(function () {
  'use strict';

  const NAMES = ['Ava', 'Ben', 'Carla', 'Dev', 'Elena', 'Farid', 'Grace', 'Hana'];
  const WORDS = ['pen', 'stapler', 'tape', 'notebook', 'clip', 'marker', 'envelope', 'ruler'];
  const use = (fn, more) => () => ({ uses: [fn], ...more });

  // Six answers to a sign-up: some numbers, some words, some left empty.
  const sheet = random => random.shuffle([random.int(1, 9), random.int(10, 20), random.int(21, 40), 'away', '', '']);
  const counting = (fn, answer, text, hint) => XQKit.calc({
    list: { labels: i => NAMES[i], values: sheet, style: 'input' },
    answer, format: 'number',
    formula: c => `${fn}(${c.list.range})`,
    parts: c => [[fn, hint], [c.list.range, 'The whole column of replies.']],
    tries: c => [{ [c.list.refs[0]]: '', [c.list.refs[1]]: '' }, { [c.list.refs[0]]: 5, [c.list.refs[5]]: 7 }],
    text: () => text,
    hints: c => [hint, `=${fn}(${c.list.range})`],
    need: c => c.list.refs,
    extra: use(fn)
  });
  const countNumbers = counting('COUNT', 'Numbers sent in', 'How many replies are numbers? Use COUNT.', 'COUNT counts only the boxes that hold numbers.');
  const countAll = counting('COUNTA', 'Replies of any kind', 'How many boxes have anything in them? Use COUNTA.', 'COUNTA counts every box that is not empty.');
  const countEmpty = counting('COUNTBLANK', 'No reply', 'How many boxes are still empty? Use COUNTBLANK.', 'COUNTBLANK counts the empty boxes.');

  const capitals = XQKit.table({
    heads: ['Code as typed', 'In capitals'], reads: ['A'], lockInputs: false,
    rows: random => random.shuffle(['ab-12x', 'kd-40q', 'mn-07z', 'tr-33b', 'qp-19h']).slice(0, 4).map(c => [c]),
    formula: r => `UPPER(A${r})`,
    parts: r => [['UPPER', 'Every letter becomes a capital.'], [`A${r}`, 'The code as typed.']],
    tries: r => [{ ['A' + r]: 'zz-99a' }],
    text: () => 'Stock codes must be in capital letters. Use UPPER.',
    hints: c => ['One function makes capitals.', `=UPPER(A${c.first})`],
    extra: use('UPPER')
  });

  const length = XQKit.table({
    heads: ['Product word', 'Letters'], reads: ['A'], lockInputs: false, format: 'number',
    rows: random => random.shuffle(WORDS).slice(0, 4).map(w => [w]),
    formula: r => `LEN(A${r})`,
    parts: r => [['LEN', 'Counts the characters in one box.'], [`A${r}`, 'The word.']],
    tries: r => [{ ['A' + r]: 'sharpener-long' }],
    text: () => 'The label printer has little room. Show how many characters each word has, using LEN.',
    hints: c => ['LEN is short for length.', `=LEN(A${c.first})`],
    extra: use('LEN')
  });

  const label = XQKit.table({
    heads: ['Aisle', 'Shelf', 'Label'], reads: ['A', 'B'], lockInputs: false,
    rows: random => random.shuffle(['A', 'B', 'C', 'D']).map(a => [a, random.int(1, 9)]),
    formula: r => `CONCAT(A${r},"-",B${r})`,
    parts: r => [['CONCAT', 'Glues pieces together in order.'], [`A${r}`, 'The aisle.'], ['"-"', 'A dash between them.'], [`B${r}`, 'The shelf.']],
    tries: r => [{ ['A' + r]: 'Z' }, { ['B' + r]: 12 }],
    text: () => 'Make shelf labels: the aisle, a dash, then the shelf. Use CONCAT.',
    hints: c => ['CONCAT(first, second, third). The dash goes in quote marks.', `=CONCAT(A${c.first},"-",B${c.first})`],
    extra: use('CONCAT')
  });

  const roster = XQKit.calc({
    list: { labels: i => 'Slot ' + (i + 1), values: random => { const names = random.shuffle(NAMES).slice(0, 6); names[random.int(1, 4)] = ''; return names; }, style: 'input' },
    answer: 'Everyone coming',
    formula: c => `TEXTJOIN(", ",TRUE,${c.list.range})`,
    parts: c => [['TEXTJOIN', 'Joins a whole range with the mark you choose.'], ['", "', 'Put a comma and a space between names.'], ['TRUE', 'TRUE means skip the empty boxes.'], [c.list.range, 'The names.']],
    tries: c => [{ [c.list.refs[0]]: 'Zed' }, { [c.list.refs[5]]: '' }],
    text: () => 'Put everyone coming into one box, with a comma and a space between names. Skip the empty slots. Use TEXTJOIN.',
    hints: c => ['TEXTJOIN(mark, skip empty?, range).', `=TEXTJOIN(", ",TRUE,${c.list.range})`],
    need: c => c.list.refs,
    extra: use('TEXTJOIN')
  });

  const amounts = random => random.shuffle([12, 18, 24, 31, 37, 45, 52, 61]).slice(0, 6);
  const sorted = XQKit.calc({
    list: { labels: i => NAMES[i], values: amounts, style: 'input' },
    answer: 'Biggest first', format: 'number',
    formula: c => `SORT(${c.list.range},1,-1)`,
    parts: c => [['SORT', 'Gives a sorted copy. The list itself does not move.'], [c.list.range, 'The scores.'], ['1', 'Sort by the first column.'], ['-1', '-1 means biggest first.']],
    tries: c => [{ [c.list.refs[0]]: 900 }, { [c.list.refs[5]]: 1 }],
    text: () => 'Show the scores from biggest to smallest, using SORT. Write one formula: Excel fills the cells under it by itself.',
    hints: c => ['SORT(list, column, order). -1 is biggest first.', `=SORT(${c.list.range},1,-1)`],
    need: c => [c.list.refs[0], c.list.refs[5]],
    extra: use('SORT', { spill: [6, 1] })
  });

  const once = XQKit.calc({
    list: { labels: i => NAMES[i], values: random => random.shuffle(['North', 'North', 'South', 'South', 'East', random.pick(['West', 'East'])]), style: 'input' },
    answer: 'Each region once', format: 'number',
    formula: c => `UNIQUE(${c.list.range})`,
    parts: c => [['UNIQUE', 'Gives every value one time.'], [c.list.range, 'The regions, with repeats.']],
    tries: c => [{ [c.list.refs[0]]: 'Central' }, { [c.list.refs[5]]: 'Central' }],
    text: () => 'List each region one time, using UNIQUE. Write one formula: Excel fills the cells under it by itself.',
    hints: c => ['UNIQUE takes one list and removes the repeats.', `=UNIQUE(${c.list.range})`],
    need: c => [c.list.refs[0], c.list.refs[5]],
    extra: use('UNIQUE', { spill: [6, 1] })
  });

  const tickets = XQKit.calc({
    inputs: [['How many tickets', r => r.int(4, 6), 'input'], ['First number', r => r.int(10, 40) * 10, 'input']],
    answer: 'Ticket numbers', format: 'number',
    formula: c => `SEQUENCE(${c.ref(0)},1,${c.ref(1)})`,
    parts: c => [['SEQUENCE', 'Makes a run of numbers.'], [c.ref(0), 'How many rows.'], ['1', 'One column.'], [c.ref(1), 'Where to start.']],
    tries: c => [{ [c.ref(0)]: 3 }, { [c.ref(1)]: 7 }],
    text: () => 'Number the tickets with SEQUENCE: as many rows as tickets, 1 column, starting at the first number. Write one formula: Excel fills the cells under it.',
    hints: c => ['SEQUENCE(rows, columns, start).', `=SEQUENCE(${c.ref(0)},1,${c.ref(1)})`],
    extra: use('SEQUENCE', { spill: [8, 1] })
  });

  const prize = XQKit.calc({
    inputs: [['Lowest number', r => r.int(10, 20), 'input'], ['Highest number', r => r.int(50, 90), 'input']],
    answer: 'Winning number', format: 'number',
    formula: c => `RANDBETWEEN(${c.ref(0)},${c.ref(1)})`,
    parts: c => [['RANDBETWEEN', 'Picks a random whole number.'], [c.ref(0), 'The smallest allowed.'], [c.ref(1), 'The biggest allowed.']],
    text: () => 'Draw a random whole number between the lowest and the highest, using RANDBETWEEN.',
    hints: c => ['RANDBETWEEN(smallest, biggest).', `=RANDBETWEEN(${c.ref(0)},${c.ref(1)})`],
    extra: c => ({ uses: ['RANDBETWEEN'], spill: [1, 1], random: { min: c.v(0), max: c.v(1) } })
  });

  const list = [
    ['Numbers sent in', countNumbers], ['Replies of any kind', countAll], ['Still empty', countEmpty], ['Codes in capitals', capitals], ['How long is it?', length],
    ['Shelf labels', label], ['One line of names', roster], ['Scores in order', sorted], ['Regions once', once], ['Ticket numbers', tickets], ['A prize draw', prize]
  ];

  XQKit.level({
    id: 'lists', topic: 'Count, join and list', icon: 'table', title: 'The sign-up sheet',
    exams: ['MO-210'], objective: 'MO-210 · COUNT, COUNTA, COUNTBLANK, UPPER, LEN, CONCAT, TEXTJOIN, SORT, UNIQUE, SEQUENCE, RANDBETWEEN',
    fileName: 'Sign-up-sheet', heading: 'Sort out the sign-ups', sheet: 'Signups', sheetTitle: 'The sign-up sheet',
    colWidths: [24, 16, 16], timeLimit: 780,
    warmTitle: 'Warm-up: eleven formulas, no clock',
    story: {
      from: 'Priya, Events desk',
      messages: ['The sign-up sheet is a mess of blanks, lower case and repeats.', 'I need counts, neat labels and clean lists before the raffle.'],
      button: 'Show me the list formulas.'
    },
    lesson: [
      { title: 'Three ways to count', text: 'COUNT counts numbers. COUNTA counts anything that is not empty. COUNTBLANK counts the empty boxes.', formula: '=COUNTA(B2:B9)' },
      { title: 'Tidy text', text: 'UPPER makes capitals. LEN counts characters.', formula: '=UPPER(A2)' },
      { title: 'Join text', text: 'CONCAT glues pieces in order. TEXTJOIN puts your mark between them and can skip empty boxes.', formula: '=TEXTJOIN(", ",TRUE,B2:B9)' },
      { title: 'Whole lists', text: 'SORT, UNIQUE and SEQUENCE answer with a list. Write one formula and Excel fills the cells under it. These three need Microsoft 365 or Excel 2021 or newer.', formula: '=SORT(B2:B9,1,-1)' },
      { title: 'A random number', text: 'RANDBETWEEN picks a whole number between two others, and picks again every time Excel recalculates.', formula: '=RANDBETWEEN(1,100)' }
    ],
    guided: list,
    challenge: list,
    reactions: {
      win: 'Priya: "Counts, labels, lists and a winner. The raffle is on!"',
      late: 'Priya: "All right, but the raffle started late."',
      fail: 'Priya: "One answer is off. Check which function you used."'
    }
  });

  XQKit.tour('lists', {
    title: 'Counting and joining', cols: [['A', 110], ['B', 100], ['C', 160]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Name', B1: 'Reply', C1: 'Answer', A2: 'Ben', B2: 4, A3: 'Ava', A4: 'Carla', B4: 'away', C2: '=COUNT(B2:B4)', C3: '=COUNTA(B2:B4)', C4: '=COUNTBLANK(B2:B4)' },
    say: [
      ['C2 uses COUNT. Only one reply is a number.', ['C2']],
      ['C3 uses COUNTA: two boxes have something in them.', ['C3']],
      ['C4 uses COUNTBLANK: one box is still empty.', ['C4']],
      ['UPPER, LEN, CONCAT and TEXTJOIN work on words. SORT, UNIQUE and SEQUENCE fill a whole list.']
    ],
    practice: {
      cols: [['A', 70], ['B', 60], ['C', 70], ['D', 190], ['E', 80], ['F', 60]], rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
      cells: { A1: 'Name', B1: 'Reply', C1: 'Region', D1: 'Answer', E1: 'Text', F1: 'Score', A2: 'Ben', B2: 4, C2: 'North', E2: 'stapler', F2: 31, A3: 'Ava', C3: 'South', E3: 'ab-12x', F3: 52, A4: 'Carla', B4: 'away', C4: 'North', F4: 12, A5: 'Dev', B5: 9, C5: 'East' }
    },
    build: [
      ['D2', '=COUNT(B2:B5)', 2, 'COUNT counts numbers only. Use it when words like "away" must not count. Type:'],
      ['D3', '=COUNTA(B2:B5)', 3, 'COUNTA counts anything that is not empty: who answered at all. Type:'],
      ['D4', '=COUNTBLANK(B2:B5)', 1, 'COUNTBLANK counts the gaps: who still has to answer. Type:'],
      ['D5', '=UPPER(E3)', 'AB-12X', 'UPPER makes every letter a capital. Type:'],
      ['D6', '=LEN(E2)', 7, 'LEN counts the characters. Handy when a label or a code has a fixed length. Type:'],
      ['D7', '=CONCAT(A2,"-",B2)', 'Ben-4', 'CONCAT glues pieces in order. The dash goes in quote marks. Type:'],
      ['D8', '=TEXTJOIN(", ",TRUE,A2:A5)', 'Ben, Ava, Carla, Dev', 'TEXTJOIN joins a whole range. First the mark, then TRUE to skip empty cells, then the range. Type:'],
      ['D9', '=SORT(F2:F4,1,-1)', { D9: 52, D10: 31, D11: 12 }, 'SORT gives a sorted copy and leaves the list alone. 1 is the column, -1 is biggest first. Type:'],
      ['D12', '=UNIQUE(C2:C5)', { D12: 'North', D13: 'South', D14: 'East' }, 'UNIQUE lists each value once. Type:'],
      ['D15', '=SEQUENCE(3,1,100)', { D15: 100, D16: 101, D17: 102 }, 'SEQUENCE makes a run of numbers: 3 rows, 1 column, starting at 100. Type:'],
      ['D18', '=RANDBETWEEN(1,100)', 42, 'RANDBETWEEN picks a random whole number. Yours will differ, and it changes when Excel recalculates. Type:']
    ],
    tips: [
      ['Tip: for a list formula, write it in the top cell only and leave the cells below empty.'],
      ['Tip: text that you type yourself, like a dash or a comma, goes inside quote marks. Good luck!']
    ]
  });
})();
