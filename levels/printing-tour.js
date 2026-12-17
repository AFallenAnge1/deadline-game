/* SET UP AND PRINT WALKTHROUGHS. The "file" lines are worded like the first day's, to share its recordings. */
(function () {
  'use strict';

  const orders = {
    cols: [['A', 70], ['B', 110], ['C', 80], ['D', 60], ['E', 80]],
    cells: {
      A1: 'Order', B1: 'Customer', C1: 'Item', D1: 'Units', E1: 'Amount',
      A2: 501, B2: 'Ash Cafe', C2: 'Paper', D2: 12, E2: 240, A3: 502, B3: 'Elm Bakery', C3: 'Toner', D3: 2, E3: 180,
      A4: 503, B4: 'Cedar Gym', C4: 'Pens', D4: 30, E4: 90, A5: 504, B5: 'Fern Clinic', C5: 'Boxes', D5: 8, E5: 120
    }
  };
  const chapter = (id, title, steps) => ({ id, title, sheet: 'Orders', steps });

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.printing = {
    tools: 'page',
    tabs: ['Orders'],
    sheets: { Orders: orders },

    chapters: [
      chapter('basics', 'Screen and paper', [
        { say: 'Pip here! A list that looks fine on screen can print as a mess.', point: 'cell:A1' },
        { say: 'Some settings change what you see. Others change what prints. They live on different tabs.' },
        { say: 'These buttons stand in for them here, and I will tell you where each one really is.', point: 'tool:freeze', happy: true }
      ]),

      chapter('freeze', 'Task 1: headings that stay', [
        { say: 'Scroll a long list and the headings slide away. Freeze Top Row stops that. In Excel it is on the View tab, under Freeze Panes.', do: { click: 'tool:freeze' }, then: { op: ['A1', 'freeze'] } },
        { say: 'The line under row one shows it is frozen. Now you try Task 1.', point: 'cell:A1', happy: true }
      ]),

      chapter('landscape', 'Task 2: turn the page', [
        { say: 'A wide list fits better sideways. In Excel: Page Layout, Orientation, Landscape.', do: { click: 'tool:landscape' }, then: { op: ['A1', 'landscape'] } },
        { say: 'The page is turned. Now you try Task 2.', point: 'cell:E1', happy: true }
      ]),

      chapter('fit', 'Task 3: one page wide', [
        { say: 'If one column spills onto page two, shrink to fit. In Excel: Page Layout, then set Width to 1 page.', do: { click: 'tool:fitpage' }, then: { op: ['A1', 'fitpage'] } },
        { say: 'Every column now shares one page. Now you try Task 3.', point: 'cell:E1', happy: true }
      ]),

      chapter('area', 'Task 4: print only part', [
        { say: 'To print only some cells, select them first. Drag from A1 to E3.', do: { drag: ['A1', 'E3'] }, then: { range: 'A1:E3' } },
        { say: 'Now Set Print Area. In Excel it is on the Page Layout tab, under Print Area.', do: { click: 'tool:printarea' }, then: { op: ['A1:E3', 'printarea'], range: null } },
        { say: 'Only the outlined block will print. Now you try Task 4.', point: 'cell:E3', happy: true }
      ]),

      chapter('titles', 'Task 5: headings on every page', [
        { say: 'Page two of a long list has no headings, unless you repeat them. In Excel: Page Layout, Print Titles, then choose row 1.', do: { click: 'tool:printtitles' }, then: { op: ['A1', 'printtitles'] } },
        { say: 'Row one will print at the top of every page. Now you try Task 5.', point: 'cell:A1', happy: true }
      ]),

      chapter('header', 'Task 6: a header', [
        { say: 'A header prints above the cells on every page. In Excel: Page Layout, Print Titles, the Header and Footer tab, then Custom Header.', do: { click: 'tool:header' }, then: { op: ['A1', 'header', 'Order List'] } },
        { say: 'I typed Order List. The bar above the sheet shows it. Now you try Task 6, with your own words.', point: 'cell:A1', happy: true }
      ]),

      chapter('pagenum', 'Task 7: page numbers', [
        { say: 'For page numbers, let Excel count. In the same box, click Custom Footer, then the page number button.', do: { click: 'tool:pagenum' }, then: { op: ['A1', 'pagenum'] } },
        { say: 'Each page gets its own number. Now you try Task 7.', point: 'cell:A1', happy: true }
      ]),

      chapter('file', 'Using your real file', [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', [
        { say: 'Do every setting on the Orders sheet, not the task sheet.' },
        { say: 'View is for your screen. Page Layout is for paper.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
