/* MISSION CONTENT: Tables, part two. All words, data and tasks live here. */
(function () {
  'use strict';

  const ITEMS = ['Ropes', 'Tents', 'Stoves', 'Lamps', 'Maps', 'Flasks', 'Boots', 'Packs'];
  const HEADERS = ['Order', 'Item', 'Units', 'Price'];
  const ROWS = 6;

  function generate(random) {
    return random.shuffle(ITEMS).slice(0, ROWS).map((item, i) => ({ order: 901 + i, item, units: random.int(2, 20), price: random.int(3, 40) }));
  }

  // A small second Table off to the side, waiting to be turned back into plain cells.
  const side = { H1: 'Old code', I1: 'Qty', H2: 'K-11', I2: 4, H3: 'K-12', I3: 9, H4: 'K-13', I4: 2 };

  const job = (top, prop, extra, fix, text, hints, steps) => ({
    cells: { ['A' + (top + 1)]: { v: text, s: 'note' } },
    targets: [{ cell: 'A' + top, tables2: { prop, ...extra }, fix }],
    place: 'Orders sheet',
    text, hints, steps
  });

  const style = name => guided => ({ top }) => job(top, 'style', { value: 'TableStyleMedium' + name }, [['A1', 'tablestyle', 'Medium ' + name]],
    `Give the Orders table the style Medium ${name}.`,
    ['Click inside the table so the Table Design tab appears.', `Table Design > Table Styles, pick Medium ${name}. Hover to read the names.`],
    guided ? ['Click any cell in the Orders table.', 'Open Table Design.', `In Table Styles choose Medium ${name}.`] : undefined);

  const option = (prop, tool, label) => guided => ({ top }) => job(top, prop, {}, [['A1', tool]],
    `Turn on ${label} for the Orders table.`,
    ['The tick boxes are on the Table Design tab.', `Table Design > tick ${label}.`],
    guided ? ['Click in the Orders table.', `Table Design > tick ${label}.`] : undefined);

  const addRow = guided => ({ top, random }) => {
    const order = 901 + ROWS, item = random.pick(['Compass', 'Gloves', 'Whistle']), units = random.int(2, 9), price = random.int(3, 30);
    return job(top, 'addrow', { row: [order, item, units, price] }, [['A1', 'addrow', `${order}, ${item}, ${units}, ${price}`]],
      `A late order came in: ${order}, ${item}, ${units} units at ${price}. Add it as a new row of the table.`,
      ['Type straight under the table and Excel stretches it for you.', `Type ${order}, ${item}, ${units} and ${price} in the first empty row under the table.`],
      guided ? ['Click the first empty cell under Order.', `Type ${order}, press [[Tab]], then ${item}, ${units} and ${price}.`] : undefined);
  };

  const delRow = guided => ({ top, rows, random }) => {
    const gone = random.pick(rows).order;
    return job(top, 'delrow', { order: gone }, [['=' + gone, 'delrow']],
      `Order ${gone} was cancelled. Delete its row from the table.`,
      ['Clearing the cells leaves a hole. Remove the row.', `Right-click a cell in order ${gone} > Delete > Table Rows.`],
      guided ? [`Right-click order ${gone}.`, 'Delete > Table Rows.'] : undefined);
  };

  const addColumn = guided => ({ top }) => job(top, 'addcol', { value: 'Total' }, [['A1', 'addcol', 'Total']],
    'Add a column to the table headed Total.',
    ['A heading typed right beside the table joins it.', 'Click E1, type Total and press Enter.'],
    guided ? ['Click E1, just right of Price.', 'Type Total and press [[Enter]].'] : undefined);

  const structured = guided => ({ top }) => job(top, 'structured', {}, [['A1', 'addcol', 'Total'], ['A1', 'structured', '=[@Units]*[@Price]']],
    'Fill the Total column with units times price, using the column names instead of cell addresses.',
    ['When you click a cell of the table while typing a formula, Excel writes its column name.', 'In E2 type =[@Units]*[@Price] and press Enter. The table fills the column.'],
    guided ? ['Click E2.', 'Type =, click the Units cell, type *, click the Price cell.', 'Press [[Enter]] and the column fills.'] : undefined);

  const convert = guided => ({ top }) => job(top, 'convert', {}, [['H1', 'convert']],
    'Turn the small table in columns H and I back into an ordinary range.',
    ['The words and numbers stay. Only the table goes.', 'Click in it, then Table Design > Convert to Range > Yes.'],
    guided ? ['Click any cell in the small table at H1.', 'Table Design > Convert to Range.', 'Answer Yes.'] : undefined);

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'tables2',
    topic: 'Tables, part two',
    icon: 'table',
    title: 'The order book keeps changing',
    exams: ['MO-210'],
    objective: 'MO-210 · Table styles and options, rows and columns, structured references, convert to range',
    checker: 'tables2',
    fileName: 'Tables-part-two',
    note: 'Do all the work on the Orders sheet. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Theo, Outdoor shop',
      messages: [
        'One order came in late, one got cancelled, and I need a total for each.',
        'Make the table easier on the eyes while you are there.',
        'And that little table on the side? I just want it as plain cells.'
      ],
      button: 'Show me how to change a table.'
    },

    lesson: [
      { title: 'Grow and shrink', text: 'Type right under or beside a table and it stretches. Right-click a cell > Delete > Table Rows removes one.' },
      { title: 'Its looks', text: 'Table Design holds the styles and the tick boxes: banded rows, banded columns, first and last column.', formula: 'Table Design tab' },
      { title: 'Column names in formulas', text: '[@Units] means "the Units cell on this row". One formula fills the whole column.', formula: '=[@Units]*[@Price]' },
      { title: 'Back to plain cells', text: 'Convert to Range removes the table and keeps everything typed in it.' }
    ],

    data: {
      sheetName: 'Orders',
      noFreeze: true,
      columns: [
        { key: 'order', header: HEADERS[0], width: 11 },
        { key: 'item', header: HEADERS[1], width: 14 },
        { key: 'units', header: HEADERS[2], width: 10 },
        { key: 'price', header: HEADERS[3], width: 10 }
      ],
      extraCells: side,
      tables: [{ name: 'Orders', ref: `A1:D${ROWS + 1}`, columns: HEADERS }, { name: 'OldCodes', ref: 'H1:I4', columns: ['Old code', 'Qty'] }],
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: eight jobs on the Orders sheet, no clock',
      colWidths: [100],
      tasks: [
        { id: 'g1', title: 'A new style', demo: 'style', build: style(4)(true) },
        { id: 'g2', title: 'Banded columns', demo: 'bandcols', build: option('bandcols', 'bandcols', 'Banded Columns')(true) },
        { id: 'g3', title: 'First column', demo: 'firstcol', build: option('firstcol', 'firstcol', 'First Column')(true) },
        { id: 'g4', title: 'A late order', demo: 'addrow', build: addRow(true) },
        { id: 'g5', title: 'A cancelled order', demo: 'delrow', build: delRow(true) },
        { id: 'g6', title: 'A new column', demo: 'addcol', build: addColumn(true) },
        { id: 'g7', title: 'Formulas with names', demo: 'structured', build: structured(true) },
        { id: 'g8', title: 'Back to a range', demo: 'convert', build: convert(true) }
      ]
    },

    challenge: {
      timeLimit: 540,
      heading: 'Close the order book',
      sheetName: 'Close',
      sheetTitle: 'Finish the Orders sheet',
      colWidths: [100],
      tasks: [
        { id: 'c1', title: 'A cancelled order', build: delRow(false) },
        { id: 'c2', title: 'A late order', build: addRow(false) },
        { id: 'c3', title: 'A new column', build: addColumn(false) },
        { id: 'c4', title: 'Formulas with names', build: structured(false) },
        { id: 'c5', title: 'A new style', build: style(7)(false) },
        { id: 'c6', title: 'Banded columns', build: option('bandcols', 'bandcols', 'Banded Columns')(false) },
        { id: 'c7', title: 'First column', build: option('firstcol', 'firstcol', 'First Column')(false) },
        { id: 'c8', title: 'Back to a range', build: convert(false) }
      ]
    },

    reactions: {
      win: 'Theo: "Late order in, cancelled one out, totals done. Closing the book."',
      late: 'Theo: "Right in every box. I had already locked up."',
      fail: 'Theo: "Close. This part of the book is still off."'
    }
  });
})();
