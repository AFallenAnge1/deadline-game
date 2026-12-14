/* MISSION CONTENT: Make it look right. All words, numbers and tasks live here. */
(function () {
  'use strict';

  const ITEMS = ['Candles', 'Soap', 'Honey', 'Jam', 'Bread', 'Flowers'];
  const NAMES = ['Ava', 'Ben', 'Carla', 'Diego', 'Elena', 'Farid'];
  const MAILS = ['alexandra.montgomery', 'bartholomew.ellison', 'christina.vanderberg', 'dominique.fairchild', 'evangeline.whitaker'];

  const plain = v => ({ v, s: 'plain' });
  const L = n => XQFormula.numToCol(n);
  const distinct = (random, count, lo, hi) => random.shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, count);

  // A small block: one row of headings, then rows of values.
  const block = (top, heads, rows) => {
    const cells = {};
    [heads, ...rows].forEach((line, r) => line.forEach((v, c) => { if (v !== null) cells[L(c + 1) + (top + 1 + r)] = plain(v); }));
    return cells;
  };

  const job = (top, cells, kind, range, extra) => ({
    cells,
    targets: [{ cell: 'A' + top, look: { kind, range, ...extra.look }, fix: extra.fix || [[range, kind]] }],
    place: range,
    text: extra.text,
    steps: extra.steps,
    hints: extra.hints
  });

  const headings = guided => ({ top, random }) => {
    const row = top + 1, range = `A${row}:C${row}`;
    const rows = random.shuffle(ITEMS).slice(0, 3).map(item => [item, random.int(3, 12), random.int(2, 30)]);
    return job(top, block(top, ['Item', 'Price', 'Sold'], rows), 'heading', range, {
      fix: [[range, 'bold'], [range, 'fill']],
      text: `Make the headings in ${range} stand out: bold, with a fill color.`,
      steps: guided ? [`Select ${range}.`, 'Press [[Ctrl]] + [[B]] to make them bold.', 'On the Home tab, click the paint bucket and pick a color.'] : undefined,
      hints: ['Select all the headings together first.', 'Bold is Ctrl+B. The paint bucket is the Fill Color button on the Home tab.']
    });
  };

  const money = (heads, names) => ({ top, random }) => {
    const rows = random.shuffle(names).slice(0, 3).map(n => [n, ...heads.slice(1).map(() => random.int(300, 9000) / 4)]);
    const range = `B${top + 2}:${L(heads.length)}${top + 4}`;
    return job(top, block(top, heads, rows), 'currency', range, {
      text: `The numbers in ${range} are money. Show them with a dollar sign, in the Accounting format.`,
      hints: ['Select only the numbers, not the headings.', 'Home tab, Number group: the $ button. It applies the Accounting format.']
    });
  };

  const percent = ({ top, random }) => {
    const rows = random.shuffle(NAMES).slice(0, 3).map(n => [n, random.int(35, 98) / 100]);
    const range = `B${top + 2}:B${top + 4}`;
    return job(top, block(top, ['Name', 'Quiz score'], rows), 'percent', range, {
      text: `The scores in ${range} are shares of 1. Show them as percents.`,
      steps: [`Select ${range}.`, 'On the Home tab, click the [[%]] button.'],
      hints: ['0.5 should read 50%.', 'Home tab, Number group: the % button.']
    });
  };

  const width = ({ top, random }) => {
    const mails = random.shuffle(MAILS).slice(0, 3).map(m => m + '@mail.com');
    const rows = mails.map((m, i) => [NAMES[i], null, null, m]);
    const range = `D${top + 2}:D${top + 4}`;
    return job(top, block(top, ['Name', null, null, 'Email'], rows), 'width', range, {
      look: { min: Math.floor(Math.max(...mails.map(m => m.length)) * 0.8) },
      fix: [[range, 'widen']],
      text: 'The email addresses in column D are cut off. Widen the column until they fit.',
      steps: ['Move the mouse to the line between the letters D and E at the very top.', 'Double-click that line. Column D fits itself to the longest address.'],
      hints: ['The column letters at the top have edges you can grab.', 'Double-click the line between D and E.']
    });
  };

  const title = ({ top, random }) => {
    const row = top + 1, range = `A${row}:C${row}`;
    const words = random.pick(['Saturday Market', 'Bake Sale', 'Craft Fair']) + ' Report';
    return job(top, { ['A' + row]: plain(words) }, 'merge', range, {
      text: `Center the title "${words}" across ${range}.`,
      hints: ['Select the title cell AND the empty cells beside it.', `Select ${range}, then Home > Merge & Center.`]
    });
  };

  const dates = ({ top, random, excelDate }) => {
    const rows = distinct(random, 3, 1, 27).map((day, i) => [NAMES[i], excelDate(2026, random.int(1, 12), day)]);
    const range = `B${top + 2}:B${top + 4}`;
    return job(top, block(top, ['Order for', 'Pick-up date'], rows), 'date', range, {
      text: `The dates in ${range} show as strange numbers. Excel counts days; make them look like dates.`,
      hints: ['The number is right, only its format is wrong.', 'Home tab, the Number box that says General: pick Short Date.']
    });
  };

  const borders = ({ top, random }) => {
    const rows = random.shuffle(ITEMS).slice(0, 3).map(item => [item, random.int(1, 40), random.int(1, 40)]);
    const range = `A${top + 1}:C${top + 4}`;
    return job(top, block(top, ['Stock', 'Table 1', 'Table 2'], rows), 'border', range, {
      fix: [[range, 'border']],
      text: `Draw borders around every cell of the list in ${range}.`,
      hints: ['Select the whole list, headings too.', 'Home > the Borders button > All Borders.']
    });
  };

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'cells',
    topic: 'Make it look right',
    icon: 'format',
    title: 'Nobody can read this sheet',
    exams: ['MO-210'],
    objective: 'MO-210 · Format cells: number formats, fonts, fills, borders, alignment and column width',
    checker: 'format',
    fileName: 'Make-it-look-right',
    note: 'Change only how things look. Don\'t retype any values. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Mo, Market organizer',
      messages: [
        'The vendors meet in 15 minutes and my sheet looks like a phone bill.',
        'Money shows as bare numbers, dates are nonsense, and half an email is missing.',
        'The numbers are right. Please make them readable.'
      ],
      button: 'Show me how to tidy it.'
    },

    lesson: [
      { title: 'Looks, not values', text: 'Formatting changes how a cell is shown. The value underneath stays the same, so never retype a number to make it look nicer.' },
      { title: 'Number formats', text: 'The Number group on the Home tab decides how a number reads. Money has two formats: the $ button gives Accounting, which lines the $ up at the left of the cell. Currency, picked from the box above it, keeps the $ against the number. The exam asks for them by name.', formula: '$ Accounting · % percent · Short Date', example: '0.45 shows as 45%' },
      { title: 'Make headings stand out', text: 'Bold (Ctrl+B) and a fill color tell the eye where a list starts.' },
      { title: 'Room to breathe', text: 'Double-click the line between two column letters to fit a column. Borders and Merge & Center finish the page.' }
    ],

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: four quick fixes, no clock',
      colWidths: [22, 12, 12, 9],
      tasks: [
        { id: 'g1', title: 'Headings that stand out', demo: 'heading', build: headings(true) },
        {
          id: 'g2', title: 'Money as money', demo: 'money',
          build: o => ({ ...money(['Cost', 'Amount'], ['Tables', 'Signs', 'Music', 'Permit'])(o), steps: [`Select B${o.top + 2} to B${o.top + 4}.`, 'On the Home tab, click the [[$]] button.'] })
        },
        { id: 'g3', title: 'Percents', demo: 'percent', build: percent },
        { id: 'g4', title: 'Cut-off words', demo: 'width', build: width }
      ]
    },

    challenge: {
      timeLimit: 420,
      heading: 'Tidy the market sheet',
      sheetName: 'Market',
      sheetTitle: 'Market day',
      colWidths: [22, 12, 12],
      tasks: [
        { id: 'c1', title: 'A real title', build: title },
        { id: 'c2', title: 'The headings', build: headings(false) },
        { id: 'c3', title: 'The takings', build: money(['Stall', 'Friday', 'Saturday'], ITEMS) },
        { id: 'c4', title: 'Pick-up dates', build: dates },
        { id: 'c5', title: 'Box it in', build: borders }
      ]
    },

    reactions: {
      win: 'Mo: "I can read it from the back of the room. You are hired for every market."',
      late: 'Mo: "It looks lovely. We started without it, but they loved it."',
      fail: 'Mo: "Better! These bits still trip me up."'
    }
  });
})();
