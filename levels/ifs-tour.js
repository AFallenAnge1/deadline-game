/* IF DECISIONS WALKTHROUGHS. The "file" lines are worded like the first day's, to share its recordings. */
(function () {
  'use strict';

  const sheet = (rows, cells, yellow, wide) => ({ cols: [['A', 130], ['B', 90], ['C', 100]].concat(wide ? [['D', 90]] : []), rows, cells, yellow });
  const at = ref => 'Warm-up!' + ref;
  const enter = (cell, value) => ({ say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', range: null, values: { [at(cell)]: value } } });
  const scores = sheet([4, 5, 6, 7, 8, 9], { A5: 'Pass mark', B5: '70', A6: 'Name', B6: 'Score', C6: 'Result', A7: 'Ava', B7: '82', A8: 'Ben', B8: '70', A9: 'Carla', B9: '55' }, ['C7', 'C8', 'C9']);
  const chapter = (id, title, data, steps) => ({ id, title, sheet: 'Warm-up', sheets: { 'Warm-up': data }, steps });

  // One IF chapter: type it, press Enter, copy it down.
  const build = (first, formula, values, words) => [
    { say: `Click ${first}.`, do: { click: 'cell:' + first }, then: { active: at(first), edit: at(first) } },
    { say: words, point: 'cell:' + first, do: { type: formula }, then: { formula } },
    enter(first, values[0]),
    { say: 'Drag the tiny square down two rows.', show: { active: at(first) }, do: { fill: first.replace(/\d+/, n => Number(n) + 2) }, then: { values: { [at(first.replace(/\d+/, n => Number(n) + 1))]: values[1], [at(first.replace(/\d+/, n => Number(n) + 2))]: values[2] } } }
  ];

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.ifs = {
    tabs: ['Warm-up'],
    sheets: { 'Warm-up': scores },

    chapters: [
      chapter('basics', 'How a cell decides', scores, [
        { say: 'Pip here! IF lets a cell ask a yes or no question, then pick an answer.' },
        { say: 'First part: the question. Is Ava\'s score at least the pass mark?', show: { active: at('C7'), formula: '=IF(B7>=$B$5,"Pass","Retry")', mark: [4, 13], glow: [at('B7'), at('B5')] } },
        { say: 'Second part: what to show if yes.', show: { mark: [14, 20], glow: [] } },
        { say: 'Third part: what to show if no. Commas keep the three parts apart.', show: { mark: [21, 28] }, happy: true }
      ]),

      chapter('pass', 'Task 1: pass or retry', scores, [
        ...build('C7', '=IF(B7>=$B$5,"Pass","Retry")', ['Pass', 'Pass', 'Retry'], 'Is the score this much or more? Type it all:'),
        { say: 'Ben scored exactly 70 and passed, because we used greater than or equal. Now you try Task 1.', point: 'cell:C8', happy: true }
      ]),

      chapter('over', 'Task 2: over budget', sheet([11, 12, 13, 14, 15, 16], { A12: 'Budget each', B12: '$100', A13: 'Item', B13: 'Spent', C13: 'Status', A14: 'Milk', B14: '$130', A15: 'Cups', B15: '$100', A16: 'Tea', B16: '$60' }, ['C14', 'C15', 'C16']), [
        ...build('C14', '=IF(B14>$B$12,"Over","OK")', ['Over', 'OK', 'OK'], 'This time, spending exactly the budget is fine, so use only the greater than sign. Type:'),
        { say: 'Always ask what should happen when the two are equal. Now you try Task 2.', point: 'cell:C15', happy: true }
      ]),

      chapter('bonus', 'Task 3: numbers as answers', sheet([18, 19, 20, 21, 22, 23], { A18: 'Bonus amount', B18: '$50', A19: 'Sales goal', B19: '30', A20: 'Name', B20: 'Sales', C20: 'Bonus', A21: 'Diego', B21: '44', A22: 'Elena', B22: '12', A23: 'Farid', B23: '30' }, ['C21', 'C22', 'C23']), [
        ...build('C21', '=IF(B21>=$B$19,$B$18,0)', ['$50', '$0', '$50'], 'The answers can be numbers. The bonus has its own cell, B18, so point at it and lock it. Type:'),
        { say: 'Words get quotes, numbers do not. Now you try Task 3.', point: 'cell:C23', happy: true }
      ]),

      chapter('and', 'Task 4: both must be true', sheet([25, 26, 27, 28, 29, 30], { A26: 'Hours needed', B26: '10', A27: 'Name', B27: 'Hours', C27: 'Safety test', D27: 'Cleared', A28: 'Grace', B28: '14', C28: 'Yes', A29: 'Hugo', B29: '8', C29: 'Yes', A30: 'Ava', B30: '12', C30: 'No' }, ['D28', 'D29', 'D30'], true), [
        ...build('D28', '=IF(AND(B28>=$B$26,C28="Yes"),"Go","Wait")', ['Go', 'Wait', 'Wait'], 'AND is true only when every test inside it is true. Type:'),
        { say: 'Hugo lacks hours, and Ava failed the test. Now you try Task 4.', point: 'cell:D29', happy: true }
      ]),

      chapter('file', 'Using your real file', scores, [
        { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true }, do: { click: 'bar' }, then: { bar: false } },
        { say: 'After you fill the yellow cells, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
        { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
      ]),

      chapter('tricks', 'Before the challenge', scores, [
        { say: 'OR is the cousin of AND: just one test has to be true.' },
        { say: 'For three answers, put a second IF where the no answer goes, and ask the hardest question first.' },
        { say: 'The clock only starts when you press Download. Good luck!', happy: true }
      ])
    ]
  };
})();
