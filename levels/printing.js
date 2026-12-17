/* MISSION CONTENT: Set up and print. All words, data and tasks live here. */
(function () {
  'use strict';

  const CUSTOMERS = ['Ash Cafe', 'Birch Books', 'Cedar Gym', 'Dune Florist', 'Elm Bakery', 'Fern Clinic', 'Grove Hotel', 'Hazel School'];
  const ITEMS = ['Paper', 'Toner', 'Folders', 'Pens', 'Labels', 'Boxes'];
  const HEADERS = ['Spring Orders', 'Delivery List', 'Weekly Orders', 'Branch Report', 'Stock Orders'];
  const COUNT = 40;

  function generate(random) {
    return Array.from({ length: COUNT }, (_, i) => ({
      order: 501 + i, customer: random.pick(CUSTOMERS), item: random.pick(ITEMS), units: random.int(1, 30), amount: random.int(8, 120) * 5
    }));
  }

  // One print setting on the Orders sheet. `op` is the button Pip presses: [range, tool, argument?].
  const job = (top, page, op, text, hints, steps) => ({
    cells: { ['A' + (top + 1)]: { v: text, s: 'note' } },
    targets: [{ cell: 'A' + top, page, fix: [op] }],
    place: 'Orders sheet',
    text, hints, steps
  });

  const freeze = guided => ({ top }) => job(top, { prop: 'freeze' }, ['A1', 'freeze'],
    'Keep the heading row of the Orders sheet on screen while you scroll down.',
    ['This is about the screen, not the printer. Look on the View tab.', 'View > Freeze Panes > Freeze Top Row.'],
    guided ? ['Open the Orders sheet at the bottom.', 'Open the View tab.', 'Click Freeze Panes, then Freeze Top Row.'] : undefined);

  const landscape = guided => ({ top }) => job(top, { prop: 'landscape' }, ['A1', 'landscape'],
    'Set the Orders sheet to print sideways (landscape).',
    ['The printing settings live on the Page Layout tab.', 'Page Layout > Orientation > Landscape.'],
    guided ? ['On the Orders sheet, open the Page Layout tab.', 'Click Orientation, then Landscape.'] : undefined);

  const fit = guided => ({ top }) => job(top, { prop: 'fit' }, ['A1', 'fitpage'],
    'Make the Orders sheet print one page wide, so no column lands on a second page.',
    ['Page Layout, the Scale to Fit group.', 'Page Layout > Width: choose 1 page.'],
    guided ? ['Open the Page Layout tab.', 'In Scale to Fit, set Width to 1 page.'] : undefined);

  const area = guided => ({ top, random }) => {
    const n = random.int(10, 25), range = `A1:E${n + 1}`;
    return job(top, { prop: 'area', value: range }, [range, 'printarea'],
      `Set the print area of the Orders sheet so only the headings and the first ${n} orders print (${range}).`,
      ['Select the block first, then tell Excel to print only that.', `Select ${range}, then Page Layout > Print Area > Set Print Area.`],
      guided ? [`Select ${range} on the Orders sheet.`, 'Page Layout > Print Area > Set Print Area.'] : undefined);
  };

  const titles = guided => ({ top }) => job(top, { prop: 'titles' }, ['A1', 'printtitles'],
    'Make the heading row of the Orders sheet repeat at the top of every printed page.',
    ['Freezing only helps on screen. Printing has its own setting.', 'Page Layout > Print Titles > Rows to repeat at top: click row 1.'],
    guided ? ['Page Layout > Print Titles.', 'Click in "Rows to repeat at top", then click row number 1.', 'Press OK.'] : undefined);

  const header = guided => ({ top, random }) => {
    const words = random.pick(HEADERS);
    return job(top, { prop: 'header', value: words }, ['A1', 'header', words],
      `Put "${words}" in the header of the Orders sheet, so it prints at the top of the page.`,
      ['A header is separate from the cells. Do not type it into A1.', 'Page Layout > Print Titles opens Page Setup. Use its Header/Footer tab, then Custom Header.'],
      guided ? ['Page Layout > Print Titles, then click the Header/Footer tab.', 'Click Custom Header.', `Click the Center section, type ${words}, then OK and OK.`] : undefined);
  };

  const pageNumber = guided => ({ top }) => job(top, { prop: 'pagenum' }, ['A1', 'pagenum'],
    'Put the page number in the footer of the Orders sheet.',
    ['Excel fills the number in by itself. Do not type a 1.', 'Page Layout > Print Titles > Header/Footer tab > Custom Footer > the page number button.'],
    guided ? ['Page Layout > Print Titles, then the Header/Footer tab.', 'Click Custom Footer, then the Center section.', 'Click the Insert Page Number button (a page with #), then OK and OK.'] : undefined);

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'printing',
    topic: 'Set up and print',
    icon: 'format',
    title: 'Page two is just one column',
    exams: ['MO-210'],
    objective: 'MO-210 · Page setup, print settings, print area, headers and footers, freeze panes',
    checker: 'page',
    fileName: 'Set-up-and-print',
    note: 'Do all the work on the Orders sheet. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Priya, Front office',
      messages: [
        'I printed the order list. Page two is one lonely column and nobody can tell what page three is.',
        'The auditor picks up a paper copy this afternoon.',
        'Set the sheet up so it prints like someone cared.'
      ],
      button: 'Show me how printing works.'
    },

    lesson: [
      { title: 'Screen and paper differ', text: 'View settings change what you see. Page Layout settings change what prints.' },
      { title: 'Freeze the headings', text: 'Freeze Top Row keeps the headings in sight while you scroll. It changes nothing on paper.', formula: 'View > Freeze Panes' },
      { title: 'Fit the paper', text: 'Landscape turns the page sideways. Width: 1 page squeezes every column onto it.', formula: 'Page Layout > Orientation, Width' },
      { title: 'Choose what prints', text: 'A print area prints only the cells you picked. Print Titles repeats the heading row on every page.', formula: 'Page Layout > Print Area, Print Titles' },
      { title: 'Header and footer', text: 'They print at the top and bottom of every page, outside the cells. Set them in Page Layout > Print Titles > Header/Footer. Insert > Header & Footer works too, but it switches to Page Layout view and unfreezes your headings: go back with View > Normal and freeze again.', formula: 'Page Layout > Print Titles > Header/Footer' }
    ],

    data: {
      sheetName: 'Orders',
      noFreeze: true,
      columns: [
        { key: 'order', header: 'Order', width: 11 },
        { key: 'customer', header: 'Customer', width: 18 },
        { key: 'item', header: 'Item', width: 12 },
        { key: 'units', header: 'Units', width: 10 },
        { key: 'amount', header: 'Amount', width: 13, style: 'money' }
      ],
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: seven print settings for the Orders sheet, no clock',
      colWidths: [100],
      tasks: [
        { id: 'g1', title: 'Headings that stay', demo: 'freeze', build: freeze(true) },
        { id: 'g2', title: 'Turn the page', demo: 'landscape', build: landscape(true) },
        { id: 'g3', title: 'One page wide', demo: 'fit', build: fit(true) },
        { id: 'g4', title: 'Print only part', demo: 'area', build: area(true) },
        { id: 'g5', title: 'Headings on every page', demo: 'titles', build: titles(true) },
        { id: 'g6', title: 'A header', demo: 'header', build: header(true) },
        { id: 'g7', title: 'Page numbers', demo: 'pagenum', build: pageNumber(true) }
      ]
    },

    challenge: {
      timeLimit: 480,
      heading: 'Ready for the auditor',
      sheetName: 'Auditor',
      sheetTitle: 'Get the Orders sheet ready to print',
      colWidths: [100],
      tasks: [
        { id: 'c1', title: 'Sideways and one wide', build: landscape(false) },
        { id: 'c2', title: 'No second page of columns', build: fit(false) },
        { id: 'c3', title: 'Only the first orders', build: area(false) },
        { id: 'c4', title: 'Headings on every page', build: titles(false) },
        { id: 'c5', title: 'Name the report', build: header(false) },
        { id: 'c6', title: 'Number the pages', build: pageNumber(false) },
        { id: 'c7', title: 'Headings that stay', build: freeze(false) }
      ]
    },

    reactions: {
      win: 'Priya: "One page wide, named and numbered. The auditor said it was the tidiest thing all week."',
      late: 'Priya: "Perfect pages. The auditor had to wait in reception."',
      fail: 'Priya: "Closer! This part still prints wrong."'
    }
  });
})();
