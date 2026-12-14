/* MISSION CONTENT: Names, links and views. All words, data and tasks live here. */
(function () {
  'use strict';

  const ITEMS = ['Oat loaf', 'Rye loaf', 'Bagel', 'Croissant', 'Muffin', 'Scone', 'Focaccia', 'Pretzel', 'Brioche', 'Ciabatta'];
  const ROWS = 8;

  function generate(random) {
    return random.shuffle(ITEMS).slice(0, ROWS).map(item => {
      const cost = random.int(2, 12) / 4;
      return { item, cost, price: cost + random.int(2, 10) / 4 };
    });
  }

  const job = (top, prop, extra, op, text, hints, steps) => ({
    cells: { ['A' + (top + 1)]: { v: text, s: 'note' } },
    targets: [{ cell: 'A' + top, names: { prop, ...extra }, fix: [op] }],
    place: 'Prices sheet',
    text, hints, steps
  });

  const nameRange = (name, letter, header) => guided => ({ top }) => {
    const range = `${letter}2:${letter}${ROWS + 1}`;
    return job(top, 'name', { name, range }, [range, 'defname', name],
      `On the Prices sheet, give the ${header} numbers (${range}) the name ${name}.`,
      ['A block of cells can have a name of its own.', `Select ${range}, click the Name Box left of the formula bar, type ${name} and press Enter.`],
      guided ? [`Select ${range} on the Prices sheet.`, `Click the Name Box, type ${name}, press [[Enter]].`] : undefined);
  };

  const useName = (name, key) => guided => ({ top, rows }) => job(top, 'use', { name, cell: 'E2', value: Math.round(rows.reduce((s, r) => s + r[key], 0) * 100) / 100 }, ['E2', 'formula', `=SUM(${name})`],
    `In E2 of the Prices sheet, add up the range you named ${name}. Use the name, not the cell addresses.`,
    ['A name works anywhere a range does.', `In E2 type =SUM(${name}) and press Enter.`],
    guided ? ['Click E2.', `Type =SUM(${name}) and press [[Enter]].`] : undefined);

  const link = (cell, url) => guided => ({ top }) => job(top, 'link', { cell, url }, [cell, 'link', url],
    `Put a link in cell ${cell} of the Prices sheet that opens ${url}`,
    ['Excel can turn a cell into something you click.', `Click ${cell}, press Ctrl+K, type ${url} in Address, press OK.`],
    guided ? [`Click ${cell}.`, 'Press [[Ctrl]] + [[K]].', `Type ${url} in the Address box and press OK.`] : undefined);

  const unlink = guided => ({ top }) => job(top, 'unlink', { cell: 'A1' }, ['A1', 'unlink'],
    'The Item heading (A1) is a link that goes nowhere. Remove the link and keep the word.',
    ['Clicking a link follows it, so right-click instead.', 'Right-click A1 > Remove Hyperlink.'],
    guided ? ['Right-click A1.', 'Choose Remove Hyperlink.'] : undefined);

  const title = words => guided => ({ top }) => job(top, 'title', { value: words }, ['A1', 'title', words],
    `Set the workbook's Title property to "${words}".`,
    ['This is information about the file, not something typed in a cell.', 'File > Info > Properties: click Add a title and type it.'],
    guided ? ['Open File > Info.', `Click "Add a title" and type ${words}.`, 'Go back to the sheet and save.'] : undefined);

  const formulas = guided => ({ top }) => job(top, 'formulas', {}, ['A1', 'showformulas'],
    'Make the Prices sheet show its formulas instead of their answers.',
    ['It is a switch on the Formulas tab.', 'Formulas > Show Formulas, or Ctrl and the ` key.'],
    guided ? ['Stay on the Prices sheet.', 'Formulas > Show Formulas.'] : undefined);

  const layoutView = guided => ({ top }) => job(top, 'layoutview', {}, ['A1', 'layoutview'],
    'Switch the Prices sheet to Page Layout view.',
    ['Views change how you see the sheet, not what is in it.', 'View > Page Layout.'],
    guided ? ['Open the View tab.', 'Click Page Layout.'] : undefined);

  const gridlines = guided => ({ top }) => job(top, 'gridlines', {}, ['A1', 'gridlines'],
    'Hide the gridlines on the Prices sheet.',
    ['Gridlines are only a screen setting.', 'View > untick Gridlines.'],
    guided ? ['Open the View tab.', 'Untick Gridlines.'] : undefined);

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'names',
    topic: 'Names, links and views',
    icon: 'format',
    title: 'Where is anything?',
    exams: ['MO-210'],
    objective: 'MO-210 · Named ranges, hyperlinks, workbook properties, views and showing formulas',
    checker: 'names',
    fileName: 'Names-and-links',
    note: 'Do all the work on the Prices sheet. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'June, Bakery owner',
      messages: [
        'My price file is a maze. Nobody knows what =SUM(C2:C9) is adding, and the file has no title.',
        'There is a link that goes nowhere and I want one that goes somewhere.',
        'Make it easy to find your way around.'
      ],
      button: 'Show me how to label a workbook.'
    },

    lesson: [
      { title: 'Name a range', text: 'Select cells, type a name in the Name Box and press Enter. Formulas can then use the name.', formula: '=SUM(Prices)' },
      { title: 'Find your way', text: 'Pick a name in the Name Box to jump to it. Ctrl+F finds a word anywhere; F5 (Go To) jumps to a cell or name.' },
      { title: 'Links', text: 'Ctrl+K puts a link on a cell. Right-click and Remove Hyperlink takes it away.', formula: 'Ctrl + K' },
      { title: 'About the file', text: 'Title, author and tags live in File > Info. Save As can also make a PDF or a CSV copy.' },
      { title: 'Ways of looking', text: 'View switches between Normal and Page Layout and hides gridlines. Formulas > Show Formulas reveals the working.' }
    ],

    data: {
      sheetName: 'Prices',
      noFreeze: true,
      links: [{ cell: 'A1', location: "'Old list'!A1" }],
      columns: [
        { key: 'item', header: 'Item', width: 18 },
        { key: 'cost', header: 'Cost', width: 11, style: 'money' },
        { key: 'price', header: 'Price', width: 11, style: 'money' }
      ],
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: eight jobs on the Prices sheet, no clock',
      colWidths: [100],
      tasks: [
        { id: 'g1', title: 'Name the prices', demo: 'defname', build: nameRange('Prices', 'C', 'Price')(true) },
        { id: 'g2', title: 'Use the name', demo: 'use', build: useName('Prices', 'price')(true) },
        { id: 'g3', title: 'Add a link', demo: 'link', build: link('E4', 'https://www.example.com')(true) },
        { id: 'g4', title: 'Remove a link', demo: 'unlink', build: unlink(true) },
        { id: 'g5', title: 'Title the file', demo: 'title', build: title('Bakery Prices')(true) },
        { id: 'g6', title: 'Show the working', demo: 'formulas', build: formulas(true) },
        { id: 'g7', title: 'Page Layout view', demo: 'layoutview', build: layoutView(true) },
        { id: 'g8', title: 'No gridlines', demo: 'gridlines', build: gridlines(true) }
      ]
    },

    challenge: {
      timeLimit: 480,
      heading: 'Label the bakery file',
      sheetName: 'Labels',
      sheetTitle: 'Make the Prices sheet easy to use',
      colWidths: [100],
      tasks: [
        { id: 'c1', title: 'Name the costs', build: nameRange('Costs', 'B', 'Cost')(false) },
        { id: 'c2', title: 'Use the name', build: useName('Costs', 'cost')(false) },
        { id: 'c3', title: 'Remove a link', build: unlink(false) },
        { id: 'c4', title: 'Add a link', build: link('E5', 'https://www.example.org')(false) },
        { id: 'c5', title: 'Title the file', build: title('Autumn Menu')(false) },
        { id: 'c6', title: 'No gridlines', build: gridlines(false) },
        { id: 'c7', title: 'Page Layout view', build: layoutView(false) },
        { id: 'c8', title: 'Show the working', build: formulas(false) }
      ]
    },

    reactions: {
      win: 'June: "Named, linked and tidy. Even my cousin could find the prices."',
      late: 'June: "All correct. The bread waited."',
      fail: 'June: "Nearly. I still cannot find my way round this bit."'
    }
  });
})();
