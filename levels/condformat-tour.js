/* CONDITIONAL FORMATTING WALKTHROUGHS. */
(function () {
  'use strict';

  const warmup = (rows, cells) => ({ cols: [['A', 150], ['B', 120], ['C', 120]], rows, cells });
  const rule = (range, type, extra) => ({ ranges: [range], type, formulas: [], ...extra });

  const stock = warmup([5, 6, 7, 8, 9], { A5: 'Reorder below', B5: 20, A6: 'Item', B6: 'In stock', A7: 'Gloves', B7: 12, A8: 'Tape', B8: 45, A9: 'Boxes', B9: 7 });
  const sold = warmup([4, 5, 6, 7], { A4: 'Item', B4: 'Units sold', A5: 'Labels', B5: 320, A6: 'Wrap', B6: 90, A7: 'Crates', B7: 200 });
  const orders = warmup([4, 5, 6, 7], { A4: 'Order', B4: 'Customer', C4: 'Status', A5: 1204, B5: 'Acme', C5: 'Late', A6: 1377, B6: 'Birch', C6: 'Sent', A7: 1490, B7: 'Elm', C7: 'Late' });

  const low = rule('B7:B9', 'cellIs', { operator: 'lessThan', formulas: ['$B$5'] });
  const bars = rule('B5:B7', 'dataBar');
  const late = rule('A5:C7', 'expression', { formulas: ['$C5="Late"'] });

  window.XQ_TOURS = window.XQ_TOURS || {};
  window.XQ_TOURS.condformat = {
    cf: true,
    tabs: ['Warm-up'],
    sheets: { 'Warm-up': stock },

    chapters: [
      {
        id: 'basics',
        title: 'What is a rule?',
        sheet: 'Warm-up',
        steps: [
          { say: 'Which items are running out? Right now you have to read every number and compare it with the limit.', point: 'cell:B5' },
          { say: 'A rule does that for you. It colours a cell only while its test is true.', point: 'cell:B7', show: { rules: [low] } },
          { say: 'If the number changes, the colour changes with it. Painting cells by hand cannot do that.', point: 'cell:B8', happy: true }
        ]
      },

      {
        id: 'less',
        title: 'Task 1: flag low stock',
        sheet: 'Warm-up',
        steps: [
          { say: 'First, select the numbers to test. Hold the mouse on B7 and drag down to B9.', do: { drag: ['B7', 'B9'] }, then: { range: 'B7:B9' } },
          { say: 'Now open Conditional Formatting, on the Home tab.', do: { click: 'cf' }, then: { menu: 'root' } },
          { say: 'We are comparing numbers, so pick Highlight Cells Rules.', do: { click: 'cf:highlight' }, then: { menu: 'highlight' } },
          { say: 'We want the small ones. Click Less Than.', do: { click: 'cf:less' }, then: { menu: null, dialog: { kind: 'less', value: '' } } },
          { say: 'Less than what? Do not type a number. Click the limit, B5.', do: { click: 'cell:B5' }, then: { dialog: { kind: 'less', value: '=$B$5' } } },
          { say: 'Press OK.', do: { click: 'dlg:ok' }, then: { dialog: null, range: null, rules: [low] } },
          { say: 'The low ones lit up on their own. Now you try Task 1.', point: 'cell:B9', happy: true }
        ]
      },

      {
        id: 'bars',
        title: 'Task 2: show size with bars',
        sheet: 'Warm-up',
        sheets: { 'Warm-up': sold },
        steps: [
          { say: 'Bars let your eyes compare sizes. Drag from B5 down to B7.', do: { drag: ['B5', 'B7'] }, then: { range: 'B5:B7' } },
          { say: 'Open Conditional Formatting.', do: { click: 'cf' }, then: { menu: 'root' } },
          { say: 'Pick Data Bars.', do: { click: 'cf:bars' }, then: { menu: 'bars' } },
          { say: 'Choose the blue bar.', do: { click: 'cf:bar' }, then: { menu: null, range: null, rules: [bars] } },
          { say: 'The biggest number gets the longest bar. Now you try Task 2.', point: 'cell:B5', happy: true }
        ]
      },

      {
        id: 'row',
        title: 'Task 3: light up whole rows',
        sheet: 'Warm-up',
        sheets: { 'Warm-up': orders },
        steps: [
          { say: 'This time the whole row should light up. So select all of it: drag from A5 to C7.', do: { drag: ['A5', 'C7'] }, then: { range: 'A5:C7' } },
          { say: 'Open Conditional Formatting.', do: { click: 'cf' }, then: { menu: 'root' } },
          { say: 'The quick rules only colour the cell they test. Click New Rule.', do: { click: 'cf:new' }, then: { menu: null, dialog: { kind: 'new', value: '' } } },
          { say: 'Write a test for the TOP row. The $ keeps every cell looking at column C. The 5 has no $, so each row checks itself. Type this:', point: 'dlg:input', do: { type: '=$C5="Late"' }, then: { dialog: { kind: 'new', value: '=$C5="Late"' } } },
          { say: 'Press OK.', do: { click: 'dlg:ok' }, then: { dialog: null, range: null, rules: [late] } },
          { say: 'Every late order, the whole row. Now you try Task 3.', point: 'cell:C7', happy: true }
        ]
      },

      {
        id: 'file',
        title: 'Using your real file',
        sheet: 'Warm-up',
        steps: [
          { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true, active: null }, do: { click: 'bar' }, then: { bar: false } },
          { say: 'In real Excel, Conditional Formatting is near the middle of the Home tab. Add your rules there.', point: 'cf' },
          { say: 'One difference for New Rule: real Excel first asks the rule type. Pick Use a formula. Then click Format and choose a fill colour, or you will not see anything.', point: 'cf' },
          { say: 'After you add your rules, ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
          { say: 'Then come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
        ]
      },

      {
        id: 'tricks',
        title: 'Two tricks for the challenge',
        sheet: 'Warm-up',
        steps: [
          { say: 'Trick 1: for the biggest numbers, use Top/Bottom Rules, then Top 10 Items. You can change the 10.', show: { menu: 'topmenu' }, point: 'cf:top' },
          { say: 'Trick 2: Highlight Cells Rules has Duplicate Values, which finds anything that appears twice.', show: { menu: 'highlight' }, point: 'cf:dup' },
          { say: 'That is everything. The clock only starts when you press Download. Good luck!', show: { menu: null }, happy: true }
        ]
      }
    ]
  };
})();
