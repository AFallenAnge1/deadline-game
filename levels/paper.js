/* MISSION CONTENT: Paper to spreadsheet. All words, numbers and tasks live here.
   The "paper" is a few lines of notes on the sheet. The player turns them into headings, rows and totals. */
(function () {
  'use strict';

  const ITEMS = ['Lamp', 'Bike helmet', 'Board game', 'Toaster', 'Books', 'Lawn chair', 'Fan', 'Mirror', 'Vase', 'Skateboard', 'Radio', 'Picnic basket'];
  const L = n => XQFormula.numToCol(n);
  const note = v => ({ v, s: 'note' });
  const label = v => ({ v, s: 'label' });
  const head = v => ({ v, s: 'header' });
  const input = (v, s = 'input') => ({ v, s });
  const price = random => random.int(2, 40) + random.pick([0, 0.25, 0.5, 0.75]);
  const cents = n => Math.round(n * 100) / 100;
  const dollars = n => '$' + n.toFixed(2);

  // The paper: a few lines of notes, then a blank row, then where the work goes.
  const paper = (top, lines) => {
    const cells = {};
    lines.forEach((line, i) => { cells['A' + (top + 1 + i)] = note(line); });
    return { cells, next: top + lines.length + 2 };
  };

  const picks = (random, count) => random.shuffle(ITEMS).slice(0, count).map(item => ({ item, qty: random.int(2, 12), price: price(random) }));

  // Headings typed across one row.
  const headings = (heads, lines) => ({ top }) => {
    const { cells, next } = paper(top, lines);
    const row = next;
    return {
      cells,
      targets: heads.map((h, i) => ({ cell: L(i + 1) + row, kind: 'text', value: h })),
      place: `yellow cells A${row}:${L(heads.length)}${row}`,
      text: `Turn the paper into column headings. Type ${heads.join(', ')} across row ${row}, one in each yellow box.`,
      steps: [`Click the yellow cell A${row}.`, `Type ${heads[0]}, then press [[Tab]] to move one box right.`, `Do the same for ${heads.slice(1).join(' and ')}.`, 'Press [[Enter]] after the last one.'],
      hints: ['One heading per box, side by side in one row.', 'Press Tab to move to the next box on the right.', `${heads.join(' | ')}`]
    };
  };

  // One row of facts for each thing on the paper.
  const rows = count => ({ top, random }) => {
    const list = picks(random, count);
    const { cells, next } = paper(top, list.map(r => `${r.item}: ${r.qty} sold, ${dollars(r.price)} each`));
    const h = next, first = h + 1;
    ['Item', 'How many', 'Price'].forEach((t, i) => { cells[L(i + 1) + h] = head(t); });
    const targets = list.flatMap((r, i) => [
      { cell: 'A' + (first + i), kind: 'text', value: r.item },
      { cell: 'B' + (first + i), kind: 'type', value: r.qty, format: 'number' },
      { cell: 'C' + (first + i), kind: 'type', value: r.price, format: 'number' }
    ]);
    return {
      cells, targets, place: `yellow cells A${first}:C${first + count - 1}`,
      text: `Put each line of the paper on its own row under the headings: the item, how many, and the price. One fact per box, and just the number for the numbers.`,
      steps: [`Click the yellow cell A${first}.`, `Type ${list[0].item}, press [[Tab]], type ${list[0].qty}, press [[Tab]], type ${list[0].price}.`, 'Press [[Enter]], then do the next line the same way.'],
      hints: ['"Lamp: 3 sold, $12.50 each" is three facts: Lamp, 3 and 12.50.', 'Type only the digits for how many and the price. No words after them.', `Row ${first} is ${list[0].item}, ${list[0].qty}, ${list[0].price}.`]
    };
  };

  // A finished list with the heads typed and every fact in place, ready to be added up.
  const filled = (top, random, count, withCost) => {
    const list = picks(random, count);
    const cells = {};
    ['Item', 'How many', 'Price', ...(withCost ? ['Cost'] : [])].forEach((t, i) => { cells[L(i + 1) + (top + 1)] = head(t); });
    const refs = { qty: [], price: [], cost: [] };
    list.forEach((r, i) => {
      const row = top + 2 + i;
      cells['A' + row] = input(r.item, 'plain');
      cells['B' + row] = input(r.qty);
      cells['C' + row] = input(r.price, 'inputMoney');
      if (withCost) cells['D' + row] = input(cents(r.qty * r.price), 'inputMoney');
      refs.qty.push('B' + row);
      refs.price.push('C' + row);
      refs.cost.push('D' + row);
    });
    return { cells, refs, first: top + 2, last: top + 1 + count };
  };

  // "How many" added up under the list.
  const totalSold = count => ({ top, random }) => {
    const { cells, refs, first, last } = filled(top, random, count, false);
    const row = last + 1, cell = 'B' + row, range = `B${first}:B${last}`;
    cells['A' + row] = label('Total sold');
    return {
      cells, targets: [{ cell, kind: 'sum', refs: refs.qty, range }], place: 'yellow cell ' + cell,
      text: `Rosa wants to know how many things sold in all. Let Excel add up the How many column in ${cell}. Don't type the total yourself.`,
      steps: [`Click the yellow cell ${cell}.`, 'Type =SUM(', `Drag from B${first} down to B${last}.`, 'Type ) and press [[Enter]].'],
      hints: ['A total you type goes stale. A formula keeps up.', `The list runs from B${first} to B${last}.`, `=SUM(${range})`]
    };
  };

  // Price times how many, one formula per row.
  const lineCosts = count => ({ top, random }) => {
    const { cells, refs, first, last } = filled(top, random, count, false);
    cells['D' + (top + 1)] = head('Cost');
    const targets = refs.qty.map((q, i) => ({ cell: 'D' + (first + i), kind: 'multiply', refs: [q, refs.price[i]] }));
    return {
      cells, targets, place: `yellow cells D${first}:D${last}`,
      text: `Work out what each line brought in: how many times the price. Write ONE formula in D${first}, then copy it down to D${last}.`,
      steps: [`Click the yellow cell D${first}.`, `Type = then click B${first}.`, `Type [[*]] then click C${first}.`, 'Press [[Enter]].', `Click D${first} again. Hold the tiny square in its corner and drag down to D${last}.`],
      hints: ['In Excel, "times" is the star: *', `In D${first}: the how-many cell, then *, then the price cell.`, `D${first} should be =B${first}*C${first}. Then drag it down.`]
    };
  };

  // The money brought in, added up.
  const grandTotal = count => ({ top, random }) => {
    const { cells, refs, first, last } = filled(top, random, count, true);
    const row = last + 1, cell = 'D' + row, range = `D${first}:D${last}`;
    cells['A' + row] = label('All the money');
    return {
      cells, targets: [{ cell, kind: 'sum', refs: refs.cost, range }], place: 'yellow cell ' + cell,
      text: `How much money did the garage sale make? Add up the Cost column in ${cell}.`,
      hints: ['One function adds a whole list.', `The list is ${range}.`, `=SUM(${range})`]
    };
  };

  // A typical price.
  const typicalPrice = count => ({ top, random }) => {
    const { cells, refs, first, last } = filled(top, random, count, true);
    const row = last + 1, cell = 'C' + row, range = `C${first}:C${last}`;
    cells['A' + row] = label('Typical price');
    return {
      cells, targets: [{ cell, kind: 'average', refs: refs.price, range }], place: 'yellow cell ' + cell,
      text: `Rosa wants to price next year's sale. What is the typical price of one thing? Put the average of the Price column in ${cell}.`,
      hints: ['Typical means average. There is a function with that name.', `The prices are ${range}.`, `=AVERAGE(${range})`]
    };
  };

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'paper',
    topic: 'Paper to spreadsheet',
    icon: 'sheet',
    title: 'The garage sale is on a napkin',
    exams: ['MO-210'],
    objective: 'MO-210 · Enter data in a clean layout (headings, one record per row) and add formulas for totals',
    checker: 'basics',
    fileName: 'Paper-to-spreadsheet',
    note: 'Fill the yellow cells. Type just the numbers, and use formulas for totals. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Rosa, Garage-sale organizer',
      messages: [
        'We sold a lot this weekend, and I wrote it all down on a napkin.',
        'I want a real sheet: headings on top, one row for each thing, and the totals worked out.',
        'Excel is not magic. It just likes things tidy: one fact in each box.'
      ],
      button: 'Show me how to tidy a napkin.'
    },

    lesson: [
      { title: 'Paper to grid', text: 'Paper lets you write anywhere. A spreadsheet wants a grid: headings across the top, then one row for each thing.', example: 'Item | How many | Price' },
      { title: 'One fact, one box', text: '"Lamp: 3 sold, $12.50 each" is three facts. Give each its own box. Type numbers with no words after them, so Excel can do math with them.', example: 'Lamp | 3 | 12.50' },
      { title: 'Never type a total', text: 'A total you type goes stale the moment something changes. A formula keeps up by itself.', formula: '=SUM(B2:B6)        =B2*C2' },
      { title: 'Keep it tidy', text: 'Headings in the first row. No blank rows or columns in the middle. The same kind of thing in every column. Tidy sheets are easy to sort, filter and chart later.' }
    ],

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: four jobs, no clock',
      colWidths: [34, 14, 14, 14],
      tasks: [
        {
          id: 'g1', title: 'Headings first', demo: 'heads',
          build: headings(['Item', 'How many', 'Price'], ['Rosa\'s napkin: what I want to track', 'for every thing sold: its name, how many sold, and the price'])
        },
        { id: 'g2', title: 'One row for each thing', demo: 'rows', build: rows(3) },
        { id: 'g3', title: 'Add it up', demo: 'total', build: totalSold(4) },
        { id: 'g4', title: 'What each line made', demo: 'lines', build: lineCosts(3) }
      ]
    },

    challenge: {
      timeLimit: 600,
      heading: 'Turn the napkin into a sheet',
      sheetName: 'Garage Sale',
      sheetTitle: 'Garage sale: the napkin, tidied',
      colWidths: [34, 14, 14, 14],
      tasks: [
        { id: 'c1', title: 'The headings', build: headings(['Item', 'How many', 'Price', 'Cost'], ['Rosa\'s napkin: the columns I need', 'the thing, how many sold, the price of one,', 'and what that line brought in']) },
        { id: 'c2', title: 'Every line of the napkin', build: rows(5) },
        { id: 'c3', title: 'What each line made', build: lineCosts(5) },
        { id: 'c4', title: 'All the money', build: grandTotal(5) },
        { id: 'c5', title: 'A typical price', build: typicalPrice(5) }
      ]
    },

    reactions: {
      win: 'Rosa: "My napkin is a real sheet now. I can even read it. I am framing that napkin."',
      late: 'Rosa: "It is perfect. The buyers left already, but next year I will be ready."',
      fail: 'Rosa: "Nearly! A few boxes still do not match my napkin."'
    }
  });
})();
