/* MOVE AND FILL walkthroughs. The "file" lines are worded like the first day's, to share its recordings. */
(function () {
  'use strict';

  const stock = {
    cols: [['A', 90], ['B', 60], ['C', 60], ['D', 40], ['E', 80], ['F', 60], ['G', 60], ['H', 60], ['I', 60], ['J', 60], ['K', 40], ['L', 60], ['M', 60]],
    cells: {
      A1: { v: 'Item', s: 'header' }, B1: 'Units', C1: 'Price', A2: 'Mugs', B2: 8, C2: 6, A3: 'Trays', B3: 12, C3: 9,
      E1: 'Jan', E3: 'North', F3: 'South', G3: 'East', E4: 10, F4: 20, G4: 30, H6: 'Day', I6: 'Shift', J6: 'Staff', E10: 'Weekly rota', A11: 'Signed off by:',
      L1: 'Codes', L2: 'K-1', L3: 'K-2', L4: 'K-4', L5: 'K-5', M1: 'Tags', M2: 'T-1', M3: 'T-2', M4: 'T-2', M5: 'T-3', M6: 'T-4'
    }
  };
  const chapter = (id, title, steps) => ({ id, title, sheet: 'Stock', steps });
  const drag = (id, title, ask, from, to, press, tool, value, after) => chapter(id, title, [
    { say: ask, do: { drag: [from, to] }, then: { range: `${from}:${to}` } },
    { say: press, do: { click: 'tool:' + tool }, then: { op: value === undefined ? [`${from}:${to}`, tool] : [`${from}:${to}`, tool, value], range: null } },
    { say: after, point: `cell:${from}`, happy: true }
  ]);
  const click = (id, title, ask, cell, press, tool, value, after) => chapter(id, title, [
    { say: ask, do: { click: 'cell:' + cell }, then: { active: 'Stock!' + cell } },
    { say: press, do: { click: 'tool:' + tool }, then: { op: value === undefined ? [cell, tool] : [cell, tool, value], active: null } },
    { say: after, point: `cell:${cell}`, happy: true }
  ]);

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.moving = {
    tools: 'moving',
    tabs: ['Stock'],
    sheets: { Stock: stock },

    chapters: [
      chapter('basics', 'Moving without retyping', [
        { say: 'Pip here! Good workers move things. They do not type them again.', point: 'cell:A1' },
        { say: 'The buttons above the sheet stand in for Excel\'s. I will say where each one really lives.', point: 'tool:transpose', happy: true }
      ]),

      click('transpose', 'Task 1: turn a block', 'We copied E3 to G4. Click E6, where the turned block should start.', 'E6', 'Paste Transposed. In Excel: Home, Paste, Transpose.', 'transpose', 'E3:G4', 'Rows became columns. Now you try Task 1.'),

      drag('autofill', 'Task 2: fill the months', 'Drag from E1 across to J1.', 'E1', 'J1', 'Auto Fill. In Excel you drag the small square at the corner of E1.', 'autofill', undefined, 'Excel knew what comes after Jan. Now you try Task 2.'),

      drag('insertrows', 'Task 3: two rows at once', 'Drag down from A11 to A12, two rows.', 'A11', 'A12', 'Insert Sheet Rows. In Excel: right-click the two row numbers, then Insert.', 'insertrows', undefined, 'Two selected, two inserted. Now you try Task 3.'),

      chapter('insertcells', 'Task 4: a missing code', [
        { say: 'K-3 is missing. Click L4, where it belongs.', do: { click: 'cell:L4' }, then: { active: 'Stock!L4' } },
        { say: 'Insert Cells. In Excel: right-click, Insert, choose Shift cells down, then OK.', do: { click: 'tool:insertcells' }, then: { op: ['L4', 'insertcells'] } },
        { say: 'Now type K-3 into the gap.', do: { click: 'tool:typevalue' }, then: { op: ['L4', 'typevalue', 'K-3'], active: null } },
        { say: 'Only column L moved. Now you try Task 4.', point: 'cell:L4', happy: true }
      ]),

      click('deletecells', 'Task 5: a double tag', 'T-2 is there twice. Click M4.', 'M4', 'Delete Cells. In Excel: right-click, Delete, choose Shift cells up, then OK.', 'deletecells', undefined, 'The tags below moved up. Now you try Task 5.'),

      drag('painter', 'Task 6: copy a look', 'Drag across H6 to J6. These want the look of A1.', 'H6', 'J6', 'Format Painter. In Excel: click A1, Home, Format Painter, then drag here.', 'painter', 'A1', 'Same look, no picking colors. Now you try Task 6.'),

      click('unmerge', 'Task 7: unmerge', 'Click the merged title in E10.', 'E10', 'Unmerge. In Excel: press Merge and Center again.', 'unmerge', undefined, 'Three separate cells again. Now you try Task 7.'),

      click('width', 'Task 8: a wider column', 'Click A1.', 'A1', 'Column Width. In Excel: right-click the letter A.', 'colwidth', '20', 'Room to breathe. Now you try Task 8.'),

      chapter('group', 'Task 9: two sheets at once', [
        { say: 'In Excel, click the North tab, then Shift and click South. They are now grouped.' },
        { say: 'Then make A1 bold once, and both change. This button does it here.', do: { click: 'tool:groupbold' }, then: { op: ['A1', 'groupbold'] } },
        { say: 'Always click another tab to ungroup. Now you try Task 9.', point: 'cell:A1', happy: true }
      ]),

      chapter('file', 'Using your real file', [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', [
        { say: 'Insert or delete cells only where you are told. A whole row would move everything.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
