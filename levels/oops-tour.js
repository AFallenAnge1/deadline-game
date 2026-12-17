/* OOPS walkthroughs. The "file" lines are worded like the first day's, to share its recordings. */
(function () {
  'use strict';

  const stock = {
    cols: [['A', 70], ['B', 50], ['C', 50], ['D', 20], ['E', 90], ['F', 20], ['G', 90], ['H', 20], ['I', 60], ['J', 20], ['K', 70], ['L', 20], ['M', 70]],
    cells: {
      A1: { v: 'Item', s: 'header' }, B1: 'Units', C1: 'Price', A2: 'Mugs', B2: 8, C2: 6, A3: 'Trays', B3: 12, C3: 9,
      E1: 'Adress', E5: 'Contact', E6: 'Dana', G1: 'Notes', G2: 'TEST ENTRY', I1: 'Draft', I2: 'old 1', I3: 'old 2', I4: 'old 3',
      K1: 'Sizes', K2: 'Small', K3: 'Medium', K4: 'Large'
    }
  };
  const chapter = (id, title, steps) => ({ id, title, sheet: 'Stock', steps });

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.oops = {
    tools: 'oops',
    tabs: ['Stock'],
    sheets: { Stock: stock },

    chapters: [
      chapter('basics', 'Mistakes are normal', [
        { say: 'Pip here! Everyone types things wrong. Good workers know how to fix them.', point: 'cell:E1' },
        { say: 'First, the safety net. [[Ctrl]] and [[Z]] takes back your last step. Press it again to go further back.' },
        { say: 'You will use the same keys here as in real Excel.', point: 'cell:E1', happy: true }
      ]),

      chapter('fixword', 'Task 1: fix a spelling', [
        { say: 'E1 is spelled wrong. Click it.', do: { click: 'cell:E1' }, then: { active: 'Stock!E1' } },
        { say: 'Press [[F2]] to edit inside the cell. Double-clicking does the same.', point: 'cell:E1', do: { key: 'F2' }, then: {} },
        { say: 'Now you would type the missing d. Then press [[Enter]] to keep it.', point: 'cell:E1', do: { key: 'Enter' }, then: { op: ['E1', 'retype', 'Address'], active: null } },
        { say: 'Fixed. Now you try Task 1.', point: 'cell:E1', happy: true }
      ]),

      chapter('eraseone', 'Task 2: clear a mistake', [
        { say: 'G2 should not be there. Click it.', do: { click: 'cell:G2' }, then: { active: 'Stock!G2' } },
        { say: 'Press the [[Delete]] key. The cell stays, and only what was in it goes.', point: 'cell:G2', do: { key: 'Delete' }, then: { op: ['G2', 'erase'], active: null } },
        { say: 'Empty. Now you try Task 2.', point: 'cell:G2', happy: true }
      ]),

      chapter('erasemany', 'Task 3: clear several', [
        { say: 'You can empty many cells at once. Drag from I2 down to I4.', do: { drag: ['I2', 'I4'] }, then: { range: 'I2:I4' } },
        { say: 'One press of [[Delete]] empties them all.', point: 'cell:I2', do: { key: 'Delete' }, then: { op: ['I2:I4', 'erase'], range: null } },
        { say: 'All gone at once. Now you try Task 3.', point: 'cell:I2', happy: true }
      ]),

      chapter('copyblock', 'Task 4: copy a list', [
        { say: 'To copy a list, first drag from K1 down to K4.', do: { drag: ['K1', 'K4'] }, then: { range: 'K1:K4' } },
        { say: 'Hold [[Ctrl]] and tap [[C]] to copy.', point: 'cell:K1', do: { key: 'Ctrl+C' }, then: {} },
        { say: 'Click M1, where the copy goes.', do: { click: 'cell:M1' }, then: { range: null, active: 'Stock!M1' } },
        { say: 'Hold [[Ctrl]] and tap [[V]] to paste.', point: 'cell:M1', do: { key: 'Ctrl+V' }, then: { op: ['M1', 'copyfrom', 'K1:K4'], active: null } },
        { say: 'Two lists now, and the first one stayed. Now you try Task 4.', point: 'cell:M1', happy: true }
      ]),

      chapter('moveblock', 'Task 5: move the contact', [
        { say: 'To move something, first drag from E5 down to E6.', do: { drag: ['E5', 'E6'] }, then: { range: 'E5:E6' } },
        { say: 'Hold [[Ctrl]] and tap [[X]] to cut.', point: 'cell:E5', do: { key: 'Ctrl+X' }, then: {} },
        { say: 'Click E8, where it goes.', do: { click: 'cell:E8' }, then: { range: null, active: 'Stock!E8' } },
        { say: 'Paste with [[Ctrl]] and [[V]]. The old cells empty out.', point: 'cell:E8', do: { key: 'Ctrl+V' }, then: { op: ['E8', 'movefrom', 'E5:E6'], active: null } },
        { say: 'Cut moves, copy duplicates. Now you try Task 5.', point: 'cell:E8', happy: true }
      ]),

      chapter('file', 'Using your real file', [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you finish, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', [
        { say: 'Delete empties a cell. It does not remove the row or move anything.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
