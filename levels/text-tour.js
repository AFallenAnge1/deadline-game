/* CLEANING UP TEXT WALKTHROUGHS. The "file" lines are worded like the first day's, to share its recordings. */
(function () {
  'use strict';

  const at = ref => 'Warm-up!' + ref;
  const sheet = (rows, cells, yellow) => ({ cols: [['A', 170], ['B', 130], ['C', 130]], rows, cells, yellow });
  const enter = (cell, value) => ({ say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', range: null, values: { [at(cell)]: value } } });
  const names = sheet([5, 6, 7, 8], { A5: 'As typed', B5: 'Clean name', A6: '  mARIA   garcia ', A7: 'JAMES  walker  ', A8: ' priya   PATEL' }, ['B6', 'B7', 'B8']);
  const chapter = (id, title, data, steps) => ({ id, title, sheet: 'Warm-up', sheets: { 'Warm-up': data }, steps });

  const build = (cell, formula, values, words) => {
    const down = n => cell.replace(/\d+/, r => Number(r) + n);
    return [
      { say: `Click ${cell}.`, do: { click: 'cell:' + cell }, then: { active: at(cell), edit: at(cell) } },
      { say: words, point: 'cell:' + cell, do: { type: formula }, then: { formula } },
      enter(cell, values[0]),
      { say: 'Drag the tiny square down two rows.', show: { active: at(cell) }, do: { fill: down(2) }, then: { values: { [at(down(1))]: values[1], [at(down(2))]: values[2] } } }
    ];
  };

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.text = {
    tabs: ['Warm-up'],
    sheets: { 'Warm-up': names },

    chapters: [
      chapter('basics', 'Never retype', names, [
        { say: 'Pip here! Look at these names. Wild capitals and spare spaces.', point: 'cell:A6' },
        { say: 'Retyping them is slow, and you would make new mistakes.' },
        { say: 'Instead, write one formula that cleans a name, and copy it down the whole list.', point: 'cell:B6', happy: true }
      ]),

      chapter('proper', 'Task 1: messy names', names, [
        ...build('B6', '=PROPER(TRIM(A6))', ['Maria Garcia', 'James Walker', 'Priya Patel'], 'TRIM removes extra spaces, and PROPER fixes the capitals. Type:'),
        { say: 'Three clean names, one formula. Now you try Task 1.', point: 'cell:B8', happy: true }
      ]),

      chapter('upper', 'Task 2: all capitals', sheet([11, 12, 13, 14], { A11: 'As typed', B11: 'Product code', A12: ' ab-214 ', A13: 'qx-880  ', A14: '  mn-305' }, ['B12', 'B13', 'B14']), [
        ...build('B12', '=UPPER(TRIM(A12))', ['AB-214', 'QX-880', 'MN-305'], 'UPPER makes every letter a capital. LOWER does the opposite. Type:'),
        { say: 'Tidy codes. Now you try Task 2.', point: 'cell:B14', happy: true }
      ]),

      chapter('join', 'Task 3: join two cells', sheet([17, 18, 19, 20], { A17: 'First', B17: 'Last', C17: 'Full name', A18: 'Omar', B18: 'Haddad', A19: 'Nora', B19: 'Okafor', A20: 'Kenji', B20: 'Tanaka' }, ['C18', 'C19', 'C20']), [
        ...build('C18', '=A18&" "&B18', ['Omar Haddad', 'Nora Okafor', 'Kenji Tanaka'], 'The & sign glues text. The quotes hold one space, so the names do not touch. Type:'),
        { say: 'Two columns became one. Now you try Task 3.', point: 'cell:C20', happy: true }
      ]),

      chapter('left', 'Task 4: cut out a piece', sheet([23, 24, 25, 26], { A23: 'Phone', B23: 'Area code', A24: '212-555-0143', A25: '415-555-0188', A26: '305-555-0102' }, ['B24', 'B25', 'B26']), [
        ...build('B24', '=LEFT(A24,3)', ['212', '415', '305'], 'LEFT takes letters from the start. Here, three of them. Type:'),
        { say: 'RIGHT works the same way from the end. Now you try Task 4.', point: 'cell:B26', happy: true }
      ]),

      chapter('file', 'Using your real file', names, [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you fill the yellow cells, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', names, [
        { say: 'MID cuts from the middle: say where to start, and how many letters to take.' },
        { say: 'When the length changes from row to row, FIND tells you where to cut.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
