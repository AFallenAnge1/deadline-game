/* LEVEL 1 CONTENT. All words, data and tasks live here; the game code never needs editing. */
(function () {
  'use strict';

  const DEPTS = ['Marketing', 'Sales', 'IT', 'Operations', 'HR'];
  const CATS = ['Travel', 'Software', 'Supplies', 'Events'];
  const VENDORS = {
    Travel: ['SkyHop Air', 'Metro Cabs', 'Harbor Hotel'],
    Software: ['Cloudnine', 'PixelSuite', 'LogicLeaf'],
    Supplies: ['PaperTrail', 'Desk Depot', 'InkWorks'],
    Events: ['BrightHall', 'Snackwave', 'Banner Bros']
  };

  // Records for the Expenses sheet. Every department/category pair appears at least once.
  function generate(random, { excelDate }) {
    const combos = [];
    DEPTS.forEach(d => CATS.forEach(c => combos.push([d, c])));
    while (combos.length < 60) combos.push([random.pick(DEPTS), random.pick(CATS)]);
    return random.shuffle(combos).map(([dept, category], i) => ({
      date: excelDate(2026, 10, 1) + random.int(0, 91),
      dept,
      category,
      vendor: random.pick(VENDORS[category]),
      // Every third record is approved, so approved totals are rarely zero.
      status: i % 3 === 0 ? 'Approved' : random.pick(['Approved', 'Approved', 'Pending', 'Rejected']),
      amount: random.int(40, 1900) + random.pick([0, 0.25, 0.5, 0.75])
    }));
  }

  const label = v => ({ v, s: 'label' });
  const input = (v, s = 'input') => ({ v, s });

  // "Approved total for each department": one formula copied down.
  const statusList = ({ top }) => {
    const cells = {
      ['A' + (top + 1)]: label('Department'),
      ['B' + (top + 1)]: label('Total'),
      ['D' + (top + 1)]: label('Status to count'),
      ['D' + (top + 2)]: input('Approved')
    };
    const targets = DEPTS.map((d, i) => {
      const r = top + 2 + i;
      cells['A' + r] = input(d);
      return { cell: 'B' + r, sum: 'amount', criteria: [{ column: 'dept', op: '=', cell: 'A' + r }, { column: 'status', op: '=', cell: 'D' + (top + 2) }] };
    });
    return { cells, targets, place: `yellow cells B${top + 2}:B${top + 6}` };
  };

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'sumifs',
    topic: 'SUMIFS',
    icon: 'sum',
    title: 'The budget is due in 10 minutes',
    exams: ['MO-211'],
    objective: 'MO-211 · Create advanced formulas and macros · logical operations with SUMIFS()',
    checker: 'sumifs',
    fileName: 'Mission1-Budget',

    story: {
      from: 'Morgan, Finance Director',
      messages: [
        'Bad news. The board moved the budget meeting up.',
        'I need spending totals from 60 expense records, and I need them in 10 minutes.',
        'Please don\'t add them up by hand. Last person who did that still hasn\'t come out of the spreadsheet.'
      ],
      button: 'On it. Show me the trick.'
    },

    lesson: [
      {
        title: 'Add only what passes the test',
        text: 'SUMIFS adds numbers from the rows that pass EVERY condition. Try it: change the filters and watch which rows count.',
        playground: true
      },
      {
        title: 'The shape: numbers first',
        formula: '=SUMIFS( what_to_add , where_to_look , what_to_match , … )',
        text: 'The column you add comes first. After it come pairs: a column to check, then the value it must match. Add as many pairs as you like.',
        example: '=SUMIFS(Expenses!F2:F61, Expenses!B2:B61, B5)'
      },
      {
        title: 'Lock it before you copy it',
        text: 'Copying a formula moves its references. Press F4 while editing to add $ signs. Data ranges stay locked; the cell you match usually moves.',
        formula: '$B$2:$B$61  stays put     A6  moves     $A6 / B$6  moves one way',
        example: '=SUMIFS(Expenses!$F$2:$F$61, Expenses!$B$2:$B$61, A6)'
      },
      {
        title: '"At least" and "between"',
        text: 'For comparisons, put the operator in quotes and glue the cell on with &. For a date window, use the date column twice.',
        formula: '">="&B20        "<="&B21',
        example: '=SUMIFS(Expenses!F:F, Expenses!A:A, ">="&B26, Expenses!A:A, "<="&B27)'
      }
    ],

    // Records used by the lesson's playground.
    playground: [
      ['Sales', 'Travel', 420], ['IT', 'Software', 900], ['Sales', 'Events', 300], ['HR', 'Travel', 150],
      ['IT', 'Travel', 275], ['Sales', 'Travel', 180], ['HR', 'Events', 520]
    ],

    data: {
      sheetName: 'Expenses',
      columns: [
        { key: 'date', header: 'Date', width: 13, style: 'date' },
        { key: 'dept', header: 'Department', width: 14 },
        { key: 'category', header: 'Category', width: 12 },
        { key: 'vendor', header: 'Vendor', width: 16 },
        { key: 'status', header: 'Status', width: 11 },
        { key: 'amount', header: 'Amount', width: 13, style: 'money' }
      ],
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: three totals, no clock',
      colWidths: [26, 16, 4, 18],
      tasks: [
        {
          id: 'g1',
          title: 'One department',
          demo: 'first',
          text: 'Total everything one department spent.',
          steps: ['Click the yellow cell B6.', 'Type =SUMIFS(', 'Click the Expenses tab. Click F2, press [[Ctrl]]+[[Shift]]+[[↓]], press [[F4]], type a comma.', 'Click B2, press [[Ctrl]]+[[Shift]]+[[↓]], press [[F4]], type a comma.', 'Type B5) and press [[Enter]].'],
          hints: ['Amount is column F. Department is column B.', '=SUMIFS(amounts, departments, B5)', '=SUMIFS(Expenses!$F$2:$F$61, Expenses!$B$2:$B$61, B5)'],
          build: ({ top, random }) => ({
            cells: { ['A' + (top + 1)]: label('Department'), ['B' + (top + 1)]: input(random.pick(DEPTS)), ['A' + (top + 2)]: label('Total spent') },
            targets: [{ cell: 'B' + (top + 2), sum: 'amount', criteria: [{ column: 'dept', op: '=', cell: 'B' + (top + 1) }] }],
            place: 'yellow cell B' + (top + 2)
          })
        },
        {
          id: 'g2',
          title: 'Two conditions',
          demo: 'two',
          text: 'Total what one department spent in one category.',
          steps: ['Click the yellow cell B11.', 'Type =SUMIFS(', 'Click the Expenses tab. Click F2, press [[Ctrl]]+[[Shift]]+[[↓]], press [[F4]], type a comma.', 'Click B2, press [[Ctrl]]+[[Shift]]+[[↓]], press [[F4]], then type ,B9,', 'Click C2, press [[Ctrl]]+[[Shift]]+[[↓]], press [[F4]].', 'Type ,B10) and press [[Enter]].'],
          hints: ['Each condition is a pair: a column, then the cell to match.', 'The second pair is Expenses!$C$2:$C$61 and the category cell.', '=SUMIFS(Expenses!$F$2:$F$61, Expenses!$B$2:$B$61, B9, Expenses!$C$2:$C$61, B10)'],
          build: ({ top, random }) => ({
            cells: {
              ['A' + (top + 1)]: label('Department'), ['B' + (top + 1)]: input(random.pick(DEPTS)),
              ['A' + (top + 2)]: label('Category'), ['B' + (top + 2)]: input(random.pick(CATS)),
              ['A' + (top + 3)]: label('Total spent')
            },
            targets: [{ cell: 'B' + (top + 3), sum: 'amount', criteria: [{ column: 'dept', op: '=', cell: 'B' + (top + 1) }, { column: 'category', op: '=', cell: 'B' + (top + 2) }] }],
            place: 'yellow cell B' + (top + 3)
          })
        },
        {
          id: 'g3',
          title: 'Write once, copy down',
          demo: 'copy',
          text: 'For every department, total only the Approved spending.',
          steps: ['Click the yellow cell B15.', 'Type =SUMIFS(', 'Click the Expenses tab. Click F2, press [[Ctrl]]+[[Shift]]+[[↓]], press [[F4]], type a comma.', 'Click B2, press [[Ctrl]]+[[Shift]]+[[↓]], press [[F4]], then type ,A15,', 'Click E2, press [[Ctrl]]+[[Shift]]+[[↓]], press [[F4]].', 'Type ,$D$15) and press [[Enter]].', 'Click B15 again. Hold the tiny square in its corner and drag down to B19.'],
          hints: ['The status word is in D15. Every row needs that same cell.', 'Use $D$15 for the status and plain A15 for the department.', '=SUMIFS(Expenses!$F$2:$F$61, Expenses!$B$2:$B$61, A15, Expenses!$E$2:$E$61, $D$15)'],
          build: statusList
        }
      ]
    },

    challenge: {
      timeLimit: 600,
      heading: 'Get the report out',
      sheetName: 'Board Report',
      sheetTitle: 'Board Report: due NOW',
      colWidths: [26, 16, 16, 18],
      tasks: [
        {
          id: 'c1',
          title: 'Approved spending by department',
          text: 'For each department, show the total of expenses whose status matches the one given. Write one formula and copy it down.',
          hints: ['Two things must be true for a record to count: its department and its status.', 'Lock the data ranges and the status cell with $. Let the department cell move.', 'Pattern: =SUMIFS($amounts$, $departments$, A6, $statuses$, $D$6)'],
          build: statusList
        },
        {
          id: 'c2',
          title: 'Department by category grid',
          text: 'Fill the whole grid with spending for each department in each category, using ONE formula copied across and down.',
          hints: ['The department is always in column A. The category is always in the grid\'s top row.', 'You need mixed references: lock the column of one and the row of the other.', 'For the first grid cell, match $A and the department row number, then the column letter and $ on the header row (like $A14 and B$13).'],
          build: ({ top, random }) => {
            const depts = random.shuffle(DEPTS).slice(0, 3);
            const cats = random.shuffle(CATS).slice(0, 3);
            const cols = ['B', 'C', 'D'];
            const cells = { ['A' + (top + 1)]: label('Department \\ Category') };
            cats.forEach((c, i) => { cells[cols[i] + (top + 1)] = input(c); });
            const targets = [];
            depts.forEach((d, j) => {
              const r = top + 2 + j;
              cells['A' + r] = input(d);
              cats.forEach((_, i) => targets.push({ cell: cols[i] + r, sum: 'amount', criteria: [{ column: 'dept', op: '=', cell: 'A' + r }, { column: 'category', op: '=', cell: cols[i] + (top + 1) }] }));
            });
            return { cells, targets, place: `grid B${top + 2}:D${top + 4}` };
          }
        },
        {
          id: 'c3',
          title: 'The big-ticket items',
          text: 'Total one department\'s expenses that are at least the minimum amount. Morgan will change the minimum, so the formula must follow the cell.',
          hints: ['"At least" includes the minimum itself.', 'An operator goes in quotes and joins to a cell with &.', 'The second condition is: the amount column, then ">="&(minimum cell).'],
          build: ({ top, rows, random }) => {
            const dept = random.pick(DEPTS);
            // The minimum is a real amount from this department, so ">" and ">=" give different answers.
            const amounts = rows.filter(r => r.dept === dept).map(r => r.amount).sort((a, b) => a - b);
            return {
              cells: {
                ['A' + (top + 1)]: label('Department'), ['B' + (top + 1)]: input(dept),
                ['A' + (top + 2)]: label('Minimum amount'), ['B' + (top + 2)]: input(amounts[Math.floor(amounts.length / 2)], 'inputMoney'),
                ['A' + (top + 3)]: label('Total')
              },
              targets: [{ cell: 'B' + (top + 3), sum: 'amount', criteria: [{ column: 'dept', op: '=', cell: 'B' + (top + 1) }, { column: 'amount', op: '>=', cell: 'B' + (top + 2) }] }],
              place: 'yellow cell B' + (top + 3)
            };
          }
        },
        {
          id: 'c4',
          title: 'The date window',
          text: 'Total all expenses dated from the start date through the end date, including both days.',
          hints: ['One column can be checked twice.', 'You need one condition for "on or after" and one for "on or before".', 'Use the date column with ">="&start, then the date column again with "<="&end.'],
          build: ({ top, rows }) => {
            const dates = rows.map(r => r.date).sort((a, b) => a - b);
            return {
              cells: {
                ['A' + (top + 1)]: label('Start date'), ['B' + (top + 1)]: input(dates[12], 'inputDate'),
                ['A' + (top + 2)]: label('End date'), ['B' + (top + 2)]: input(dates[40], 'inputDate'),
                ['A' + (top + 3)]: label('Total')
              },
              targets: [{ cell: 'B' + (top + 3), sum: 'amount', criteria: [{ column: 'date', op: '>=', cell: 'B' + (top + 1) }, { column: 'date', op: '<=', cell: 'B' + (top + 2) }] }],
              place: 'yellow cell B' + (top + 3)
            };
          }
        }
      ]
    },

    reactions: {
      win: 'Morgan: "The board is applauding. I have never seen a board applaud."',
      late: 'Morgan: "Correct, but the meeting started without us. Faster next time."',
      fail: 'Morgan: "Close! Fix these and send it again."'
    }
  });
})();
