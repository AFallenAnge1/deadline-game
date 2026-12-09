/* MISSION CONTENT: Cleaning up text. All words, data and tasks live here. */
(function () {
  'use strict';

  const FIRST = ['maria', 'james', 'priya', 'omar', 'lucia', 'kenji', 'nora', 'david'];
  const LAST = ['garcia', 'walker', 'patel', 'haddad', 'romano', 'tanaka', 'okafor', 'nguyen'];
  const label = v => ({ v, s: 'label' });
  const input = v => ({ v, s: 'input' });
  const cap = s => s[0].toUpperCase() + s.slice(1);

  // Typed in a hurry: random capitals and stray spaces.
  const messy = (random, words) => {
    const scrambled = words.map(w => random.pick([w.toUpperCase(), w, w[0] + w.slice(1).toUpperCase()]));
    return random.pick(['  ', ' ', '']) + scrambled.join(random.pick(['   ', '  '])) + random.pick(['  ', ' ']);
  };
  const people = (random, n) => random.shuffle(FIRST).slice(0, n).map((f, i) => [f, random.shuffle(LAST)[i]]);

  // A list with one or two source columns, and one answer column filled by a copied formula.
  // o = { heads, count, row(random) -> list of rows, formula(r), parts(r), other: [source rows to try], text, hints, steps }
  const tidy = o => ({ top, random }) => {
    const head = top + 1;
    const letter = String.fromCharCode(64 + o.heads.length);
    const cells = {};
    o.heads.forEach((h, i) => { cells[String.fromCharCode(65 + i) + head] = label(h); });
    const rows = o.rows(random);
    const targets = rows.map((row, i) => {
      const r = head + 1 + i;
      row.forEach((v, c) => { cells[String.fromCharCode(65 + c) + r] = input(v); });
      const sources = row.map((_, c) => String.fromCharCode(65 + c) + r);
      return {
        cell: letter + r, kind: 'logic', format: 'number',
        formula: o.formula(r),
        refs: sources,
        parts: o.parts(r),
        tries: o.other.map(values => Object.fromEntries(sources.map((ref, c) => [ref, values[c]])))
      };
    });
    const first = head + 1, last = head + rows.length;
    return {
      cells, targets, place: `yellow cells ${letter}${first}:${letter}${last}`,
      text: `${o.text} Write one formula in ${letter}${first} and copy it down to ${letter}${last}.`,
      hints: o.hints(first),
      steps: o.steps && o.steps(letter + first, letter + last, first)
    };
  };

  const names = count => tidy({
    heads: ['As typed', 'Clean name'],
    rows: r => people(r, count).map(p => [messy(r, p)]),
    formula: r => `PROPER(TRIM(A${r}))`,
    parts: r => [[`TRIM(A${r})`, 'Inside first: TRIM sweeps away the extra spaces.'], ['PROPER(', 'Then PROPER gives every word one capital letter.']],
    other: [['   sAM   LEE  '], ['ana  DIAZ']],
    text: 'These names were typed in a hurry. Clean them: no extra spaces, one capital per word.',
    hints: first => ['One function removes spaces, another fixes capitals. Put one inside the other.', `=PROPER(TRIM(A${first}))`],
    steps: (from, to, first) => [`In ${from} type =PROPER(TRIM(`, `Click A${first}.`, 'Type )) and press [[Enter]].', `Copy it down to ${to}.`]
  });

  const codes = tidy({
    heads: ['As typed', 'Product code'],
    rows: r => r.shuffle(['ab', 'qx', 'mn', 'tk', 'zr']).slice(0, 3).map(p => [r.pick([' ', '  ']) + p + '-' + r.int(100, 999) + r.pick([' ', '  '])]),
    formula: r => `UPPER(TRIM(A${r}))`,
    parts: r => [[`TRIM(A${r})`, 'TRIM removes the spaces at the ends.'], ['UPPER(', 'UPPER turns every letter into a capital.']],
    other: [['  cd-555 '], ['ef-101']],
    text: 'Product codes must be all capitals with no spaces around them.',
    hints: first => ['The opposite of lower case, plus a space cleaner.', `=UPPER(TRIM(A${first}))`],
    steps: (from, to, first) => [`In ${from} type =UPPER(TRIM(`, `Click A${first}.`, 'Type )) and press [[Enter]].', `Copy it down to ${to}.`]
  });

  const join = tidy({
    heads: ['First', 'Last', 'Full name'],
    rows: r => people(r, 3).map(p => p.map(cap)),
    formula: r => `A${r}&" "&B${r}`,
    parts: r => [[`A${r}`, 'Start with the first name.'], ['&" "&', 'The & sign glues pieces together. The space in quotes keeps the names apart.'], [`B${r}`, 'Then the last name.']],
    other: [['Sam', 'Lee'], ['Ana', 'Diaz']],
    text: 'Join the first and last names into one cell, with a space between.',
    hints: first => ['The & sign glues text. A space is " ".', `=A${first}&" "&B${first}`],
    steps: (from, to, first) => [`In ${from} type =`, `Click A${first}, type [[&]]" "[[&]], click B${first}.`, 'Press [[Enter]].', `Copy it down to ${to}.`]
  });

  const area = tidy({
    heads: ['Phone', 'Area code'],
    rows: r => r.shuffle([212, 312, 415, 617, 305]).slice(0, 3).map(a => [`${a}-555-0${r.int(100, 199)}`]),
    formula: r => `LEFT(A${r},3)`,
    parts: r => [['LEFT(', 'LEFT takes letters from the start.'], [`A${r}`, 'From this phone number.'], ['3', 'This many of them.']],
    other: [['702-555-0111'], ['919-555-0122']],
    text: 'Pull out the area code: the first 3 characters of each phone number.',
    hints: first => ['LEFT(text, how many).', `=LEFT(A${first},3)`],
    steps: (from, to, first) => [`In ${from} type =LEFT(`, `Click A${first}.`, 'Type ,3) and press [[Enter]].', `Copy it down to ${to}.`]
  });

  const years = tidy({
    heads: ['Invoice', 'Year'],
    rows: r => r.shuffle([2021, 2022, 2023, 2024, 2025]).slice(0, 4).map(y => [`INV-${y}-0${r.int(100, 999)}`]),
    formula: r => `MID(A${r},5,4)`,
    parts: r => [['MID(', 'MID takes letters from the middle.'], [`A${r}`, 'From this invoice number.'], ['5', 'Start at the 5th character.'], ['4', 'Take 4 characters.']],
    other: [['INV-2019-0001'], ['INV-2030-0999']],
    text: 'Pull the year out of the middle of each invoice number.',
    hints: first => ['MID(text, where to start, how many). Count the characters, dashes too.', `=MID(A${first},5,4)`]
  });

  const emails = tidy({
    heads: ['First', 'Last', 'Email'],
    rows: r => people(r, 4).map(p => p.map(cap)),
    formula: r => `LOWER(A${r}&"."&B${r}&"@shop.com")`,
    parts: r => [[`A${r}&"."&B${r}`, 'Glue the first name, a dot and the last name.'], ['&"@shop.com"', 'Add the ending, in quotes.'], ['LOWER(', 'LOWER makes it all small letters.']],
    other: [['Sam', 'Lee'], ['Ana', 'Diaz']],
    text: 'Build each work email: first.last@shop.com, all in small letters.',
    hints: first => ['Glue with &, then wrap the whole thing in LOWER.', `=LOWER(A${first}&"."&B${first}&"@shop.com")`]
  });

  const user = tidy({
    heads: ['Email', 'User name'],
    rows: r => people(r, 4).map(([f, l], i) => [`${i % 2 ? f : f[0] + l}@mail.com`]),
    formula: r => `LEFT(A${r},FIND("@",A${r})-1)`,
    parts: r => [[`FIND("@",A${r})`, 'FIND says where the @ sits.'], ['-1', 'We want everything before it, so take one off.'], ['LEFT(', 'LEFT then takes that many letters. New Excel can also do this with TEXTBEFORE.']],
    other: [['al@mail.com'], ['samantha.lee@shop.com']],
    text: 'Pull out the part before the @. The lengths differ, so a fixed number will not work.',
    hints: first => ['Find where the @ is, or look up TEXTBEFORE.', `=LEFT(A${first},FIND("@",A${first})-1) or =TEXTBEFORE(A${first},"@")`]
  });

  const lastFour = tidy({
    heads: ['Account', 'Last 4'],
    rows: r => [0, 1, 2, 3].map(() => [`AC-${r.int(10000, 99999)}-${r.int(1000, 9999)}`]),
    formula: r => `RIGHT(A${r},4)`,
    parts: r => [['RIGHT(', 'RIGHT takes letters from the end.'], [`A${r}`, 'From this account number.'], ['4', 'Four of them.']],
    other: [['AC-1-2468'], ['AC-99999999-1357']],
    text: 'Show only the last 4 characters of each account number.',
    hints: first => ['Like LEFT, from the other end.', `=RIGHT(A${first},4)`]
  });

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'text',
    topic: 'Cleaning up text',
    icon: 'text',
    title: 'The mailing goes out at five',
    exams: ['MO-210'],
    objective: 'MO-210 · Format text with UPPER, LOWER, PROPER, TRIM, LEFT, MID, RIGHT and joining',
    checker: 'logic',
    fileName: 'Text-Cleanup',
    note: 'Fill the yellow cells with formulas that read the cells beside them. Don\'t retype the names. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Theo, Front desk',
      messages: [
        'The sign-up list looks like it was typed during an earthquake.',
        'CAPITALS everywhere, extra spaces, and I need emails made from the names.',
        'There are hundreds more. Please do not retype them.'
      ],
      button: 'Show me how to clean it.'
    },

    lesson: [
      { title: 'Fix capitals and spaces', text: 'Each of these takes messy text and gives back a tidy copy.', formula: 'TRIM · PROPER · UPPER · LOWER', example: '=PROPER(TRIM(A6))' },
      { title: 'Glue text together', text: 'The & sign joins pieces. Spaces and dots go inside quote marks.', example: '=A6&" "&B6' },
      { title: 'Cut out a piece', text: 'LEFT takes from the start, RIGHT from the end, MID from the middle.', formula: '=MID(text, start, how many)' },
      { title: 'Find the cut point', text: 'FIND tells you where a character is, so the cut can fit each row.', example: '=LEFT(A6,FIND("@",A6)-1)' }
    ],

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: four small clean-ups, no clock',
      colWidths: [28, 22, 22],
      tasks: [
        { id: 'g1', title: 'Messy names', demo: 'proper', build: names(3) },
        { id: 'g2', title: 'Shouting codes', demo: 'upper', build: codes },
        { id: 'g3', title: 'Join two cells', demo: 'join', build: join },
        { id: 'g4', title: 'Cut out a piece', demo: 'left', build: area }
      ]
    },

    challenge: {
      timeLimit: 720,
      heading: 'Clean the list',
      sheetName: 'Signups',
      sheetTitle: 'Sign-up list: five clean-ups',
      colWidths: [28, 22, 28],
      tasks: [
        { id: 'c1', title: 'Fix the names', build: names(4) },
        { id: 'c2', title: 'Which year?', build: years },
        { id: 'c3', title: 'Make the emails', build: emails },
        { id: 'c4', title: 'User names', build: user },
        { id: 'c5', title: 'Hide the account', build: lastFour }
      ]
    },

    reactions: {
      win: 'Theo: "Every name is spotless and nobody retyped a thing. Send it!"',
      late: 'Theo: "Perfect list. The mail went out a little after five."',
      fail: 'Theo: "Close. Somebody would get a very strange letter."'
    }
  });
})();
