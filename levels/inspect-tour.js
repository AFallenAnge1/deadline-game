/* CHECK BEFORE YOU SEND walkthroughs. */
(function () {
  'use strict';

  const cols = [['A', 110], ['B', 60], ['C', 60], ['D', 60], ['E', 100]];
  const cells = { A1: 'Item', B1: 'Jan', C1: 'Feb', D1: 'Mar', E1: 'Trend', A2: 'Gadgit case', B2: 12, C2: 30, D2: 22, A3: 'Cable', B3: 40, C3: 25, D3: 51, A4: 'Gadgit strap', B4: 9, C4: 14, D4: 33 };
  const log = { cols, cells };
  const chapter = (id, title, steps) => ({ id, title, sheet: 'Log', steps });
  const one = (id, title, ask, tool, value, after) => chapter(id, title, [
    { say: ask, do: { click: 'tool:' + tool }, then: { op: value === undefined ? ['A1', tool] : ['A1', tool, value] } },
    { say: after, point: 'cell:A1', happy: true }
  ]);

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.inspect = {
    tools: 'inspect',
    tabs: ['Log'],
    sheets: { Log: log },

    chapters: [
      chapter('basics', 'Before it goes out', [
        { say: 'Pip here! A file should be checked before anyone else sees it.', point: 'cell:A1' },
        { say: 'Today you fix spelling, add trend lines, bring in a list and clean out private things.' },
        { say: 'The buttons above the sheet stand in for Excel\'s. I will say where each one lives.', point: 'tool:replace', happy: true }
      ]),

      one('replace', 'Task 1: fix the spelling', 'Replace all. In Excel: Control and H.', 'replace', 'Gadgit, Gadget', 'Every one fixed at once. Now you try Task 1.'),

      chapter('sparkline', 'Task 2: trend lines', [
        { say: 'Drag from E2 to E4, under Trend.', do: { drag: ['E2', 'E4'] }, then: { range: 'E2:E4' } },
        { say: 'Sparklines. In Excel: Insert, Sparklines, Line, then give it the months.', do: { click: 'tool:sparkline' }, then: { op: ['E2:E4', 'sparkline', 'B2:D4'], range: null } },
        { say: 'A tiny chart in every row. Now you try Task 2.', point: 'cell:E2', happy: true }
      ]),

      one('split', 'Task 3: split the window', 'Split, on the View tab.', 'split', undefined, 'Two parts that scroll on their own. Now you try Task 3.'),
      one('zoom', 'Task 4: zoom in', 'Zoom to 150 percent, on the View tab.', 'zoom', '150', 'Bigger to look at, same sheet. Now you try Task 4.'),
      one('import', 'Task 5: bring in a list', 'Import the text file. In Excel: Data, From Text slash CSV, then Load.', 'importcsv', undefined, 'The list lands on a new sheet. Now you try Task 5.'),
      one('inspect', 'Task 6: nothing private', 'Inspect Document, under File, Info, Check for Issues.', 'inspect', undefined, 'Comments and names are gone. Now you try Task 6.'),
      one('goto', 'Task 7: jump to a cell', 'Go To. In Excel: press F5 and type the cell.', 'goto', 'H40', 'You landed far away in one move. Now you try Task 7.'),

      chapter('file', 'Using your real file', [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', [
        { say: 'Download both files: the workbook and the supplier list.' },
        { say: 'Jump to the cell last, then save without clicking anywhere else.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
