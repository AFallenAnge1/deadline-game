/* MISSION CONTENT: Lookups. Find a price, a name or a rate in a table: VLOOKUP, HLOOKUP, INDEX and MATCH. */
(function () {
  'use strict';

  const L = XQFormula.numToCol, label = XQKit.label, input = XQKit.input;

  const PRODUCTS = [['P-10', 'Notebook', 4], ['P-11', 'Pen set', 6], ['P-12', 'Stapler', 9], ['P-13', 'Folder', 3], ['P-14', 'Lamp', 22], ['P-15', 'Chair', 45], ['P-16', 'Mug', 5], ['P-17', 'Poster', 8]];
  const six = random => random.shuffle(PRODUCTS).slice(0, 6);

  /* A table to look things up in, then a list of questions with one yellow answer each.
     o = { heads, rows(random) => [[...]], styles, horizontal?, queryHead, answerHead, queries(random, rows) => [values], queryStyle, format,
           formula(r, c), parts(r, c), tries(r, c), text(c), hints(c) }
     c = { tbl, col(letter), row(i), first, last, n, r, q } */
  const lookup = o => ({ top, random }) => {
    const cells = {}, rows = o.rows(random), styles = o.styles || [];
    let first, last, tbl, corner;
    if (o.horizontal) {
      // Each row is a heading in A and its values across.
      rows.forEach((row, i) => row.forEach((v, c) => { cells[L(c + 1) + (top + 1 + i)] = c === 0 ? label(v) : input(v, styles[i] || 'input'); }));
      first = top + 1; last = top + rows.length;
      const endCol = L(rows[0].length);
      tbl = `$B$${first}:$${endCol}$${last}`; corner = `${endCol}${last}`;
    } else {
      o.heads.forEach((h, i) => { cells[L(i + 1) + (top + 1)] = label(h); });
      rows.forEach((row, i) => row.forEach((v, c) => { cells[L(c + 1) + (top + 2 + i)] = input(v, styles[c] || 'input'); }));
      first = top + 2; last = top + 1 + rows.length;
      const endCol = L(o.heads.length);
      tbl = `$A$${first}:$${endCol}$${last}`; corner = `${endCol}${last}`;
    }
    const base = o.horizontal ? last + 2 : last + 2;
    cells['A' + base] = label(o.queryHead); cells['B' + base] = label(o.answerHead);
    const queries = o.queries(random, rows);
    const qFirst = base + 1;
    queries.forEach((q, i) => { cells['A' + (qFirst + i)] = input(q, o.queryStyle || 'input'); });
    const ctx = r => ({
      tbl, first, last, n: rows.length, r, q: 'A' + r, rows,
      col: l => `$${l}$${first}:$${l}$${last}`,
      row: i => `$B$${first + i - 1}:$${L(rows[0].length)}$${first + i - 1}`
    });
    const targets = queries.map((_, i) => {
      const r = qFirst + i, c = ctx(r);
      const key = rows[(i + 2) % rows.length][0];
      return {
        cell: 'B' + r, kind: 'logic', format: o.format,
        formula: o.formula(r, c), refs: ['A' + r, ...(o.reads ? o.reads.flatMap(l => [l + first, l + last]) : [o.horizontal ? 'B' + first : 'A' + first, corner])],
        lock: [], parts: o.parts(r, c), tries: o.tries ? o.tries(r, c) : [{ ['A' + r]: key }]
      };
    });
    const c0 = ctx(qFirst), last0 = qFirst + queries.length - 1;
    return {
      cells, targets, place: `yellow cells B${qFirst}:B${last0}`,
      text: o.text(c0) + ` Write one formula in B${qFirst} and copy it down to B${last0}.`,
      hints: o.hints(c0)
    };
  };

  const queryCodes = (extra) => (random, rows) => { const keys = random.shuffle(rows.map(r => r[0])).slice(0, 4); return extra ? [...keys.slice(0, 3), extra] : keys; };

  const name = lookup({
    heads: ['Code', 'Product', 'Price'], styles: ['input', 'input', 'inputMoney'], rows: six,
    queryHead: 'Code ordered', answerHead: 'Product', queries: queryCodes(),
    formula: (r, c) => `VLOOKUP(A${r},${c.tbl},2,FALSE)`,
    parts: (r, c) => [[`VLOOKUP(A${r}`, 'The code to look for.'], [`,${c.tbl}`, 'The whole price list. Pinned with $ so it stays put when copied.'], [',2', 'Give back what is in the 2nd column of the list.'], [',FALSE)', 'FALSE means: find this exact code, no near matches.']],
    text: c => `Find each ordered code in the price list and show its product name. VLOOKUP looks in the first column of the list.`,
    hints: c => ['VLOOKUP(what to find, the list, which column to give back, FALSE).', `The list is ${c.tbl}. The product name is in column 2.`, `=VLOOKUP(code,${c.tbl},2,FALSE)`]
  });
  const price = lookup({
    heads: ['Code', 'Product', 'Price'], styles: ['input', 'input', 'inputMoney'], rows: six,
    queryHead: 'Code ordered', answerHead: 'Price', queries: queryCodes(),
    formula: (r, c) => `VLOOKUP(A${r},${c.tbl},3,FALSE)`,
    parts: (r, c) => [[`VLOOKUP(A${r}`, 'The code to look for.'], [`,${c.tbl}`, 'The whole price list, pinned with $.'], [',3', 'The price is in the 3rd column, counting from the code.'], [',FALSE)', 'Exact match only.']],
    text: () => 'Find each ordered code in the price list and show its price. Count the columns from the code: the price is the third one.',
    hints: c => ['Same VLOOKUP, but a different column number.', `Product is column 2, price is column 3.`, `=VLOOKUP(code,${c.tbl},3,FALSE)`]
  });
  const safe = lookup({
    heads: ['Code', 'Product', 'Price'], styles: ['input', 'input', 'inputMoney'], rows: six,
    queryHead: 'Code ordered', answerHead: 'Price or note', queries: queryCodes('P-99'),
    formula: (r, c) => `IFERROR(VLOOKUP(A${r},${c.tbl},3,FALSE),"Not found")`,
    parts: (r, c) => [[`VLOOKUP(A${r},${c.tbl},3,FALSE)`, 'Look the price up as before.'], ['IFERROR(...,"Not found")', 'When the code is not in the list, VLOOKUP gives #N/A. IFERROR swaps that error for a friendly note.']],
    tries: r => [{ ['A' + r]: 'P-99' }],
    text: () => 'One of the ordered codes is not in the price list at all. Show its price, or "Not found" when the code is missing.',
    hints: c => ['Wrap the lookup in IFERROR.', 'IFERROR(the lookup, what to show if it fails).', `=IFERROR(VLOOKUP(code,${c.tbl},3,FALSE),"Not found")`]
  });

  // The same lookup laid out sideways.
  const sideways = lookup({
    horizontal: true, styles: [undefined, undefined, 'inputMoney'],
    rows: random => { const p = six(random).slice(0, 5); return [['Code', ...p.map(x => x[0])], ['Product', ...p.map(x => x[1])], ['Price', ...p.map(x => x[2])]]; },
    queryHead: 'Code ordered', answerHead: 'Product', queries: (random, rows) => random.shuffle(rows[0].slice(1)).slice(0, 3),
    formula: (r, c) => `HLOOKUP(A${r},${c.tbl},2,FALSE)`,
    parts: (r, c) => [[`HLOOKUP(A${r}`, 'The code to look for.'], [`,${c.tbl}`, 'The table, laid out sideways. The codes are in its top row.'], [',2', 'Give back the 2nd ROW of the table.'], [',FALSE)', 'Exact match only.']],
    tries: (r, c) => [{ ['A' + r]: c.rows[0][2] }],
    text: () => 'This price list runs sideways, with the codes along the top. HLOOKUP is VLOOKUP turned on its side: it looks along the top row and gives back a row. Find each code and show its product.',
    hints: c => ['HLOOKUP(what to find, the table, which ROW to give back, FALSE).', 'The product names are the 2nd row of the table.', `=HLOOKUP(code,${c.tbl},2,FALSE)`]
  });

  // Rates that change at thresholds: approximate match.
  const tiers = (title, rows, queries, ansHead, fmt, styles, unit) => lookup({
    heads: unit, styles, rows: () => rows,
    queryHead: title, answerHead: ansHead, queryStyle: 'inputMoney', format: fmt,
    queries: () => queries,
    formula: (r, c) => `VLOOKUP(A${r},${c.tbl},2,TRUE)`,
    parts: (r, c) => [[`VLOOKUP(A${r}`, 'The amount to look up.'], [`,${c.tbl}`, 'The table of steps, pinned with $. It must be sorted from smallest to largest.'], [',2', 'Give back the 2nd column.'], [',TRUE)', 'TRUE means: no exact match needed. Excel finds the biggest step that is not above the amount.']],
    tries: r => [{ ['A' + r]: 0 }, { ['A' + r]: 1000 }, { ['A' + r]: 999 }, { ['A' + r]: 7000 }],
    text: () => `The table shows ${ansHead.toLowerCase()} steps. Each amount earns the step it has reached. Look up each amount with an APPROXIMATE match: the amount does not have to appear in the table.`,
    hints: c => ['Approximate match: use TRUE (or leave the last part out).', 'The table must be sorted small to large.', `=VLOOKUP(amount,${c.tbl},2,TRUE)`]
  });
  const commission = tiers('Sales', [[0, 0.02], [1000, 0.04], [2500, 0.06], [5000, 0.08]], [450, 1800, 2500, 6200], 'Commission', 'percent', ['inputMoney', 'inputPct'], ['Sales from', 'Commission']);
  const grades = tiers('Score', [[0, 'F'], [60, 'D'], [70, 'C'], [80, 'B'], [90, 'A']], [55, 83, 90, 68], 'Grade', undefined, ['input', 'input'], ['Score from', 'Grade']);

  // MATCH and INDEX on their own and together.
  const matchPos = lookup({
    heads: ['Code', 'Product', 'Price'], styles: ['input', 'input', 'inputMoney'], rows: six,
    reads: ['A'], queryHead: 'Code', answerHead: 'Row in the list', format: 'number', queries: queryCodes(),
    formula: (r, c) => `MATCH(A${r},${c.col('A')},0)`,
    parts: (r, c) => [[`MATCH(A${r}`, 'The code to find.'], [`,${c.col('A')}`, 'The column of codes, pinned with $.'], [',0)', '0 means an exact match. MATCH says what position the code is in: 1 for the first one in the list, 2 for the second.']],
    text: () => 'Which row of the list is each code on? MATCH gives the position of a value in a list, as a number.',
    hints: c => ['MATCH(what to find, the list, 0).', `The codes are ${c.col('A')}.`, `=MATCH(code,${c.col('A')},0)`]
  });
  const byPosition = lookup({
    heads: ['Code', 'Product', 'Price'], styles: ['input', 'input', 'inputMoney'], rows: six,
    reads: ['B'], queryHead: 'Position', answerHead: 'Product', queries: random => random.shuffle([1, 2, 3, 4, 5, 6]).slice(0, 4),
    tries: (r) => [{ ['A' + r]: 2 }, { ['A' + r]: 5 }],
    formula: (r, c) => `INDEX(${c.col('B')},A${r})`,
    parts: (r, c) => [[`INDEX(${c.col('B')}`, 'The column of products, pinned with $.'], [`,A${r})`, 'Which position to take. INDEX gives back whatever sits at that position in the list.']],
    text: () => 'Each number is a position in the list. Show the product that sits at that position. INDEX gives back the item at a position.',
    hints: c => ['INDEX(the list, position).', `The products are ${c.col('B')}.`, `=INDEX(${c.col('B')},position)`]
  });
  // Looking LEFT, which VLOOKUP cannot do: the code sits to the right of the name.
  const toTheLeft = lookup({
    heads: ['Product', 'Price', 'Code'], styles: ['input', 'inputMoney', 'input'],
    rows: random => six(random).map(p => [p[1], p[2], p[0]]),
    reads: ['A', 'C'], queryHead: 'Code', answerHead: 'Product', queries: (random, rows) => random.shuffle(rows.map(r => r[2])).slice(0, 4),
    tries: (r, c) => [{ ['A' + r]: c.rows[1][2] }],
    formula: (r, c) => `INDEX(${c.col('A')},MATCH(A${r},${c.col('C')},0))`,
    parts: (r, c) => [[`MATCH(A${r},${c.col('C')},0)`, 'Find which row the code is on.'], [`INDEX(${c.col('A')},...)`, 'Then take the product from that same row. The code is to the RIGHT of the product, which VLOOKUP cannot do, but INDEX and MATCH can.']],
    text: () => 'Here the code is in the last column, to the right of the product name. VLOOKUP cannot look left, so combine two functions: MATCH finds the row, then INDEX takes the product from that row.',
    hints: c => ['INDEX(the answers column, MATCH(what to find, the lookup column, 0)).', `Products are ${c.col('A')}, codes are ${c.col('C')}.`, `=INDEX(${c.col('A')},MATCH(code,${c.col('C')},0))`]
  });

  XQKit.level({
    id: 'lookups', topic: 'Lookups', icon: 'lookup', title: 'The price list lives in a table',
    exams: ['MO-211'], objective: 'MO-211 · Lookups: VLOOKUP, HLOOKUP, approximate match, INDEX and MATCH',
    fileName: 'Lookups-PriceList', heading: 'Answer the price questions', sheet: 'Lookups', sheetTitle: 'Price list and orders',
    colWidths: [24, 20, 16, 14, 14, 14],
    story: {
      from: 'Vik, Shop clerk',
      messages: ['Every order says only a product code, and I look the price up by hand.', 'There is a price list in a table, and commissions that change with sales.', 'Can Excel find things in a table for me?'],
      button: 'Show me how to look things up.'
    },
    lesson: [
      { title: 'Look it up in a table', text: 'VLOOKUP finds a value in the FIRST column of a table and gives back something from the same row. You say which column by counting. FALSE at the end means: find exactly this.', formula: '=VLOOKUP(A12,$A$6:$C$11,3,FALSE)' },
      { title: 'Sideways tables', text: 'HLOOKUP is the same idea for a table laid out sideways: it looks along the top ROW and gives back a row.', example: '=HLOOKUP(A12,$B$6:$F$8,2,FALSE)' },
      { title: 'Near matches', text: 'With TRUE at the end, the value does not have to be in the table. Excel takes the biggest step that is not above it. Perfect for tax bands, commissions and grades. The table must be sorted from small to large.', example: '=VLOOKUP(A12,$A$6:$B$9,2,TRUE)' },
      { title: 'INDEX and MATCH', text: 'MATCH finds the position of something in a list. INDEX gives back what sits at a position. Together they look anywhere, even to the left, which VLOOKUP cannot do.', formula: '=INDEX($A$6:$A$11,MATCH(A12,$C$6:$C$11,0))' },
      { title: 'Which one should you use?', text: 'With Microsoft 365 or Excel 2021 or newer, XLOOKUP is the better habit: it looks in any direction and does not break when someone inserts a column. You still need VLOOKUP and INDEX with MATCH for older files and for the exam.' },
      { title: 'IFERROR hides every mistake', text: 'IFERROR swaps any error for your message, including a misspelled function or a broken reference. Get the formula working first, then wrap it. IFNA catches only the not-found error.', example: '=IFNA(VLOOKUP(A12,$A$6:$C$11,3,FALSE),"Not found")' }
    ],
    guided: [['Find the product', name], ['Find the price', price], ['Look sideways', sideways], ['Commission by sales', commission]],
    challenge: [['Price, or "Not found"', safe], ['Where is it in the list?', matchPos], ['The item at a position', byPosition], ['Look to the left', toTheLeft], ['Grade from a score', grades]],
    reactions: { win: 'Vik: "Every order is priced in seconds. I may never open the paper list again."', late: 'Vik: "All correct, but the shop has closed. Next time, a little quicker!"', fail: 'Vik: "A price is wrong. Check the column number and the TRUE or FALSE."' }
  });

  XQKit.tour('lookups', {
    title: 'Finding things in a table', cols: [['A', 90], ['B', 110], ['C', 90]], rows: [1, 2, 3, 4, 5, 6],
    cells: { A1: 'Code', B1: 'Product', C1: 'Price', A2: 'P-10', B2: 'Notebook', C2: '$4', A3: 'P-11', B3: 'Pen set', C3: '$6', A5: 'P-11', B5: '=VLOOKUP(A5,A2:C3,3,FALSE)' },
    say: [
      ['You have a price list and an order with only a code. Looking it up by eye is slow and risky. A lookup function does it for you.', ['A2', 'A3']],
      ['VLOOKUP takes the code to find, the table, and which column to give back. Count from the left of the table: Code is 1, Product is 2, Price is 3.', ['B5']],
      ['The last part matters. FALSE means find exactly this code. TRUE means take the nearest step down, great for commission bands.'],
      ['INDEX and MATCH split the job in two. MATCH finds the row. INDEX takes a value from that row in any column, even to the left.']
    ],
    practice: {
      cols: [['A', 90], ['B', 90], ['C', 70], ['D', 30], ['E', 230]], rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
      cells: { A1: 'Code', B1: 'Product', C1: 'Price', E1: 'Answer', A2: 'P-10', B2: 'Notebook', C2: 4, A3: 'P-11', B3: 'Pen set', C3: 6, A4: 'P-12', B4: 'Stapler', C4: 9, A6: 'Order code', B6: 'P-11', A7: 'Bad code', B7: 'P-99', A8: 'Sales', B8: 640, A10: 'From', B10: 'Rate %', A11: 0, B11: 5, A12: 500, B12: 8, A13: 1000, B13: 10, A15: 'Code', B15: 'P-10', C15: 'P-11', A16: 'Product', B16: 'Notebook', C16: 'Pen set' }
    },
    build: [
      ['E2', '=VLOOKUP(B6,A2:C4,2,FALSE)', 'Pen set', 'VLOOKUP takes the code, the table, which column to give back, and FALSE for an exact match. Type:'],
      ['E3', '=VLOOKUP(B6,$A$2:$C$4,3,FALSE)', 6, 'Column 3 is the price. The $ signs pin the table, ready to copy down. Type:'],
      ['E4', '=MATCH(B6,A2:A4,0)', 2, 'MATCH gives the position of the code in the list. 0 means exact. Type:'],
      ['E5', '=INDEX(C2:C4,MATCH(B6,A2:A4,0))', 6, 'INDEX takes the item at that position. Together they can look in any direction. Type:'],
      ['E6', '=IFERROR(VLOOKUP(B7,A2:C4,3,FALSE),"Not found")', 'Not found', 'P-99 is not in the list. IFERROR shows your own words instead of an error. Type:'],
      ['E7', '=VLOOKUP(B8,A11:B13,2,TRUE)', 8, 'TRUE takes the biggest step not above 640, which is 500. The steps must run from small to large. Type:'],
      ['E8', '=HLOOKUP(B6,B15:C16,2,FALSE)', 'Pen set', 'HLOOKUP is for a table laid sideways: it looks along the top row, then gives back row 2. Type:']
    ],
    tips: [
      ['Tip: pin the table with $ so it stays put when you copy the formula down: $A$2:$C$11.'],
      ['Tip: for exact lookups ALWAYS write FALSE. Leaving it out turns on the near-match mode and gives odd answers.'],
      ['Tip: a #N/A means the thing was not found. Check spaces and spelling. IFERROR can show a friendlier note. Good luck!']
    ]
  });
})();
