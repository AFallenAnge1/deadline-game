/* MISSION CONTENT: The data buttons. Custom number formats, rules for what may be typed, removing duplicates, grouping rows and filling a series. */
(function () {
  'use strict';

  const L = n => XQFormula.numToCol(n);
  const plain = v => ({ v, s: 'plain' });
  const REGIONS = ['North', 'South', 'East', 'West', 'Harbor', 'Hills'];
  const NAMES = ['Ava', 'Ben', 'Carla', 'Diego', 'Elena', 'Farid', 'Grace', 'Hugo'];

  const block = (top, heads, rows) => {
    const cells = {};
    [heads, ...rows].forEach((line, r) => line.forEach((v, c) => { if (v !== null) cells[L(c + 1) + (top + 1 + r)] = plain(v); }));
    return cells;
  };
  const withCommas = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  const job = (top, cells, look, fix, extra) => ({
    cells, targets: [{ cell: 'A' + top, look, fix }], place: look.range,
    text: extra.text, steps: extra.steps, hints: extra.hints
  });

  /* ---------- custom number formats ---------- */
  const thousands = ({ top, random }) => {
    const rows = random.shuffle(REGIONS).slice(0, 3).map(r => [r, random.int(120, 9800) * 1000 + random.int(1, 999)]);
    const range = `B${top + 2}:B${top + 4}`;
    return job(top, block(top, ['Region', 'People'], rows), { kind: 'custom', range, shows: rows.map(r => withCommas(r[1])) }, [[range, 'custom', '#,##0']], {
      text: `Show the numbers in ${range} with thousands separators, like 1,234,567. Do not retype them: use a custom number format.`,
      steps: [`Select ${range}.`, 'Press [[Ctrl]] + [[1]] and pick Custom.', 'Type  #,##0  as the format code.'],
      hints: ['A custom number format changes only how a number looks.', 'The comma in a format code adds thousands separators. # shows a digit if there is one, 0 always shows one.', 'The code is #,##0']
    });
  };
  const zeros = ({ top, random }) => {
    const rows = random.shuffle(['Mug', 'Lamp', 'Chair', 'Desk']).slice(0, 3).map(n => [n, random.pick([7, 42, 305, 18, 9])]);
    const range = `B${top + 2}:B${top + 4}`;
    return job(top, block(top, ['Item', 'Code'], rows), { kind: 'custom', range, shows: rows.map(r => String(r[1]).padStart(3, '0')) }, [[range, 'custom', '000']], {
      text: `The item codes in ${range} must always have 3 digits: 7 should read 007. Keep the numbers as numbers and use a custom format.`,
      steps: [`Select ${range}.`, 'Press [[Ctrl]] + [[1]] and pick Custom.', 'Type  000  as the format code. Each 0 is a digit that is always shown.'],
      hints: ['Each 0 in a format code is a digit that is always shown, even if it is a zero.', 'Three zeros give three digits.', 'The code is 000']
    });
  };
  const units = ({ top, random }) => {
    const rows = random.shuffle(['Box A', 'Box B', 'Box C', 'Box D']).slice(0, 3).map(n => [n, random.int(5, 120) / 10]);
    const range = `B${top + 2}:B${top + 4}`;
    return job(top, block(top, ['Parcel', 'Weight'], rows), { kind: 'custom', range, shows: rows.map(r => r[1].toFixed(1) + ' kg') }, [[range, 'custom', '0.0" kg"']], {
      text: `Show each weight in ${range} with one decimal and the unit kg after it, like 12.4 kg. The cell must still hold the number.`,
      hints: ['Text in a format code goes inside double quotes.', '0.0 gives one decimal. Then add the unit in quotes, with a space.', 'The code is 0.0" kg"']
    });
  };
  const hide = ({ top, random }) => {
    const rows = random.shuffle(REGIONS).slice(0, 3).map(r => [r, random.int(10, 99)]);
    const range = `B${top + 2}:B${top + 4}`;
    return job(top, block(top, ['Region', 'Score'], rows), { kind: 'custom', range, shows: ['', '', ''] }, [[range, 'custom', ';;;']], {
      text: `Hide the numbers in ${range}: the cells must look empty but still hold their numbers. (This is the trick for a heatmap: colors show, numbers do not.)`,
      hints: ['A format code has up to four sections separated by semicolons: positive; negative; zero; text.', 'Leave every section empty.', 'The code is ;;;']
    });
  };

  /* ---------- rules for what may be typed ---------- */
  const rule = (kind, a, b, head, labels, text, extraHints) => ({ top, random }) => {
    const rows = labels.map(l => [l, null]);
    const range = `B${top + 2}:B${top + 1 + labels.length}`;
    const cells = block(top, [head[0], head[1]], rows);
    return job(top, cells, { kind: 'validate', range, rule: { kind, a, b } }, [[range, 'validate', { kind, a, b }]], {
      text: text(range),
      steps: [`Select ${range}.`, 'Open Data > Data Validation.', `Under Allow pick ${{ whole: 'Whole number', decimal: 'Decimal', length: 'Text length', list: 'List' }[kind]}.`, kind === 'list' ? `Type ${a} in the Source box.` : `Set Data to between, Minimum ${a}, Maximum ${b}.`],
      hints: ['Select the cells first, then open Data Validation on the Data tab.', ...extraHints]
    });
  };
  const seats = rule('whole', 1, 10, ['Guest', 'Seats wanted'], ['Ava', 'Ben', 'Carla', 'Diego'], r => `Guests may ask for 1 to 10 seats. Set a rule on ${r} so only whole numbers from 1 to 10 can be typed.`, ['Allow: Whole number. Data: between.', 'Minimum 1, Maximum 10.']);
  const reply = rule('list', 'Yes,No,Maybe', 0, ['Guest', 'Reply'], ['Ava', 'Ben', 'Carla', 'Diego'], r => `The Reply cells ${r} must offer a drop-down with exactly three choices: Yes, No and Maybe.`, ['Allow: List.', 'Type the items in the Source box, separated by commas: Yes,No,Maybe']);
  const score = rule('decimal', 0, 100, ['Student', 'Score'], ['Ava', 'Ben', 'Carla', 'Diego'], r => `Scores in ${r} must be between 0 and 100, and may have decimals like 87.5. Set a rule so nothing else can be typed.`, ['Allow: Decimal, because 87.5 has a decimal.', 'Between 0 and 100.']);

  /* ---------- duplicates ---------- */
  const dedupe = count => ({ top, random }) => {
    const pairs = random.shuffle(NAMES).slice(0, count - 2).map(n => [n, random.pick(['Mon', 'Tue', 'Wed'])]);
    const list = random.shuffle([...pairs, pairs[0], pairs[1]]);
    const unique = [], seen = new Set();
    for (const row of list) { const key = row.join('|'); if (!seen.has(key)) { seen.add(key); unique.push(row); } }
    const range = `A${top + 2}:B${top + 1 + list.length}`;
    return job(top, block(top, ['Name', 'Day'], list), { kind: 'dedupe', range, keep: unique }, [[range, 'dedupe']], {
      text: `Some people signed up twice. Remove the repeated rows from ${range} so each name and day appears once. Select only the data, not the headings.`,
      steps: [`Select ${range}.`, 'Open Data > Remove Duplicates and click OK.'],
      hints: ['Remove Duplicates keeps the first of each repeated row and deletes the rest.', `Select ${range} (without the headings), then Data > Remove Duplicates.`]
    });
  };

  /* ---------- grouping ---------- */
  const group = ({ top, random }) => {
    const months = random.pick([['Jan', 'Feb', 'Mar'], ['Apr', 'May', 'Jun'], ['Jul', 'Aug', 'Sep']]);
    const rows = [...months.map(m => [m, random.int(10, 90) * 10]), ['Quarter total', null]];
    rows[3][1] = rows.slice(0, 3).reduce((s, r) => s + r[1], 0);
    const range = `A${top + 2}:B${top + 4}`;
    return job(top, block(top, ['Month', 'Sales'], rows), { kind: 'group', range, rows: [top + 2, top + 4], not: [[top + 5, top + 5]] }, [[range, 'group']], {
      text: `Group the three month rows in ${range} so they can be folded away, leaving the Quarter total visible on its own.`,
      steps: [`Select ${range}.`, 'Open Data > Group. If Excel asks, choose Rows, then OK.'],
      hints: ['Group the detail rows, not the total.', `Select the three month rows, ${range}, then Data > Group.`]
    });
  };

  /* ---------- filling a series ---------- */
  const series = ({ top, random }) => {
    const start = random.pick([100, 200, 50]), step = random.pick([50, 25]), count = 5;
    const stop = start + step * (count - 1);
    const rows = Array.from({ length: count + 2 }, (_, i) => [i === 0 ? start : null, 'Step ' + (i + 1)]);
    const range = `A${top + 2}:A${top + 1 + rows.length}`;
    const values = Array.from({ length: count }, (_, i) => start + step * i);
    return job(top, block(top, ['Target', 'Step'], rows), { kind: 'series', range, values }, [[range, 'series', { step: String(step), stop: String(stop) }]], {
      text: `${start} is the first target. Fill the targets downward in steps of ${step}, and stop at ${stop}. Select all of ${range} and use a Series, so Excel stops by itself at ${stop}.`,
      steps: [`Select ${range}, starting with the ${start}.`, `Open Home > Fill > Series.`, `Set the Step value to ${step} and the Stop value to ${stop}.`],
      hints: ['Select the whole column of cells, starting at the first number.', 'Home > Fill > Series. A series needs a Step and a Stop value.', `Step ${step}, Stop ${stop}.`]
    });
  };

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'datafeatures', topic: 'Data features', icon: 'format', title: 'The sheet needs rules',
    exams: ['MO-211'], objective: 'MO-211 · Number formats, data validation, duplicates, grouping and series',
    checker: 'data', fileName: 'Data-features',
    note: 'Use the Excel features, not formulas. Don\'t retype values to fake a look. Save (Ctrl+S), then upload in the game.',
    story: {
      from: 'Nia, Party planner',
      messages: ['My guest sheet is a free-for-all. People type "ten" in the seats box, and some sign up twice.', 'The numbers do not read well either: no commas, no units, codes missing their zeros.', 'Excel can enforce rules and change how things look without changing what is in them. Can you set that up?'],
      button: 'Show me the data buttons.'
    },
    lesson: [
      { title: 'Looks, not values', text: 'A custom number format changes how a number is shown while the number stays the same. Press Ctrl+1, pick Custom and type a code. 0 is a digit that always shows, # one that shows only if needed, a comma adds thousands separators, and text goes in quotes.', example: '#,##0   000   0.0" kg"   ;;;' },
      { title: 'Rules for typing', text: 'Data Validation stops bad entries before they happen. Allow a whole number between two limits, a decimal, a text length or a list that becomes a drop-down.' },
      { title: 'Remove duplicates', text: 'Data > Remove Duplicates keeps the first of each repeated row and deletes the others. Select the data, not the headings.' },
      { title: 'Group and fill', text: 'Data > Group folds detail rows away behind a small bar. Home > Fill > Series fills a pattern for you: set a Step value, and a Stop value to end it.' }
    ],
    guided: {
      sheetName: 'Warm-up', sheetTitle: 'Warm-up: four buttons, no clock', colWidths: [22, 14, 12],
      tasks: [{ id: 'g1', title: 'Thousands separators', build: thousands }, { id: 'g2', title: 'Codes with leading zeros', build: zeros }, { id: 'g3', title: 'Only 1 to 10 seats', build: seats }, { id: 'g4', title: 'Group the months', build: group }]
    },
    challenge: {
      timeLimit: 600, heading: 'Set up the guest sheet', sheetName: 'Guests', sheetTitle: 'Guest sheet', colWidths: [22, 14, 12],
      tasks: [
        { id: 'c1', title: 'Weights with units', build: units },
        { id: 'c2', title: 'A drop-down of replies', build: reply },
        { id: 'c3', title: 'Remove the repeats', build: dedupe(7) },
        { id: 'c4', title: 'Fill a series', build: series },
        { id: 'c5', title: 'Hide the numbers', build: hide },
        { id: 'c6', title: 'Scores from 0 to 100', build: score }
      ]
    },
    reactions: { win: 'Nia: "The sheet enforces the rules by itself now. Nobody can type "ten" again."', late: 'Nia: "All set, but the guests had arrived. Next time!"', fail: 'Nia: "A few rules are missing. The guests will find the gaps."' }
  });

  XQKit.tour('datafeatures', {
    title: 'Looks and rules', cols: [['A', 140], ['B', 110]], rows: [1, 2, 3, 4],
    cells: { A1: 'Item', B1: 'Code', A2: 'Mug', B2: '007', A3: 'Lamp', B3: '042' },
    say: [
      ['Sometimes you need a cell to look different, or to refuse certain entries, without changing the numbers. Excel has buttons for that.', ['B2', 'B3']],
      ['A custom number format changes how a number looks. The code 000 always shows three digits, so 7 reads 007 but is still 7.', ['B2']],
      ['Data Validation sets rules for what can be typed: a whole number between two limits, or a list that becomes a drop-down.'],
      ['Remove Duplicates, Group and Fill Series finish the toolbox: no repeats, foldable detail rows, and patterns filled for you.']
    ],
    tips: [
      ['Tip: in a number format, text goes in "quotes" and each part of a code is separated by semicolons: positive; negative; zero; text.'],
      ['Tip: in Remove Duplicates, tick My data has headers, so your headings are not treated as data.'],
      ['Tip: validation does not check numbers already in the cell, only new entries. Good luck!']
    ]
  });
})();
