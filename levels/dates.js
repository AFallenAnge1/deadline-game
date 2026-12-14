/* MISSION CONTENT: Dates. Turn text into real dates, count working days and find due dates. */
(function () {
  'use strict';

  const START = 46023; // 1 January 2026, as Excel counts days
  const day = random => START + random.int(0, 330);
  const iso = n => new Date(Date.UTC(1899, 11, 30) + n * 86400000).toISOString().slice(0, 10);
  const D = 'inputDate';

  // Typed dates (text) to real dates.
  const toDate = count => XQKit.table({
    heads: ['Typed date', 'Real date'], reads: ['A'], lockInputs: false, format: 'date',
    rows: random => Array.from({ length: count }, () => [iso(day(random))]),
    formula: r => `DATEVALUE(A${r})`,
    parts: r => [[`DATEVALUE(A${r})`, 'Turns the typed text into a real date that Excel can count with.']],
    tries: r => [{ ['A' + r]: '2026-12-25' }],
    text: () => 'These dates were typed as plain text, so Excel cannot count with them. Turn each into a real date in column B.',
    hints: c => ['DATEVALUE reads a date typed as text.', `Point it at A${c.first}.`, `=DATEVALUE(A${c.first})`]
  });

  // Pull one piece out of a date.
  const piece = (what, fn) => XQKit.table({
    heads: ['Date', what], reads: ['A'], lockInputs: false, styles: [D], format: 'number',
    rows: random => Array.from({ length: 5 }, () => [day(random)]),
    formula: r => `${fn}(A${r})`,
    parts: r => [[`${fn}(A${r})`, `Gives the ${what.toLowerCase()} of the date.`]],
    tries: r => [{ ['A' + r]: 46380 }, { ['A' + r]: 46100 }],
    text: () => `Show the ${what.toLowerCase()} of each date in column B.`,
    hints: c => [`${fn} takes a date and gives one part of it.`, `Point at A${c.first}.`, `=${fn}(A${c.first})`]
  });

  // Weekday, with Monday as day 1.
  const weekday = XQKit.table({
    heads: ['Date', 'Weekday (Mon = 1)'], reads: ['A'], lockInputs: false, styles: [D], format: 'number',
    rows: random => Array.from({ length: 5 }, () => [day(random)]),
    formula: r => `WEEKDAY(A${r},2)`,
    parts: r => [[`WEEKDAY(A${r}`, 'Which day of the week the date is.'], [',2)', 'The 2 makes Monday day 1 and Sunday day 7. Without it, Sunday is day 1.']],
    tries: r => [{ ['A' + r]: 46025 }, { ['A' + r]: 46027 }],
    text: () => 'Show the weekday number of each date, where Monday is 1 and Sunday is 7.',
    hints: c => ['WEEKDAY(date, 2) counts Monday as 1.', `Point at A${c.first}.`, `=WEEKDAY(A${c.first},2)`]
  });

  const weekend = XQKit.table({
    heads: ['Date', 'Day type'], reads: ['A'], lockInputs: false, styles: [D],
    rows: random => Array.from({ length: 6 }, () => [day(random)]),
    formula: r => `IF(WEEKDAY(A${r},2)>5,"Weekend","Weekday")`,
    parts: r => [[`WEEKDAY(A${r},2)>5`, 'With Monday as 1, days 6 and 7 are Saturday and Sunday.'], ['"Weekend","Weekday"', 'The two answers.']],
    tries: r => [{ ['A' + r]: 46025 }, { ['A' + r]: 46026 }, { ['A' + r]: 46028 }],
    text: () => 'Show "Weekend" for dates that fall on a Saturday or Sunday, and "Weekday" for the rest.',
    hints: c => ['WEEKDAY with 2 gives 6 for Saturday and 7 for Sunday.', 'Test whether it is more than 5.', `=IF(WEEKDAY(A${c.first},2)>5,"Weekend","Weekday")`]
  });

  // Due date: skip weekends (and a holiday if there is one).
  const due = (withHoliday, count) => XQKit.table({
    inputs: [['Days to deliver', random => random.pick([5, 8, 10])], ...(withHoliday ? [['Holiday', () => 46115, D]] : [])],
    heads: ['Ordered', 'Due'], reads: ['A'], styles: [D], format: 'date',
    rows: random => Array.from({ length: count }, () => [day(random)]),
    formula: (r, c) => `WORKDAY(A${r},${c.inputs[0].fixed}${withHoliday ? ',' + c.inputs[1].fixed : ''})`,
    parts: (r, c) => [[`WORKDAY(A${r}`, 'WORKDAY counts forward from the order date and skips Saturdays and Sundays.'], [',' + c.inputs[0].fixed, 'How many working days to add. Pinned with $ so it stays put when copied.'], ...(withHoliday ? [[',' + c.inputs[1].fixed, 'A day off to skip as well.']] : [])],
    tries: (r, c) => [{ ['A' + r]: 46025 }, { ['A' + r]: 46112 }, { [c.inputs[0].ref]: c.inputs[0].v + 3 }],
    text: c => `Each order is delivered ${withHoliday ? 'after the number of WORKING days in ' + c.inputs[0].ref + ', skipping the holiday in ' + c.inputs[1].ref : 'after the number of WORKING days in ' + c.inputs[0].ref}. Show the due date.`,
    hints: c => ['WORKDAY(start, days) skips weekends.', withHoliday ? 'A third part lists days off. Point it at the holiday cell.' : 'Pin the number of days with $ (F4).', `=WORKDAY(A${c.first},${c.inputs[0].fixed}${withHoliday ? ',' + c.inputs[1].fixed : ''})`]
  });

  const between = (withHoliday, count) => XQKit.table({
    inputs: withHoliday ? [['Holiday', () => 46115, D]] : [],
    heads: ['Start', 'End', 'Working days'], reads: ['A', 'B'], styles: [D, D], format: 'number',
    rows: random => Array.from({ length: count }, () => { const a = day(random); return [a, a + random.int(8, 30)]; }),
    formula: (r, c) => `NETWORKDAYS(A${r},B${r}${withHoliday ? ',' + c.inputs[0].fixed : ''})`,
    parts: (r, c) => [[`NETWORKDAYS(A${r},B${r}`, 'Counts the working days from the start to the end, counting both of those days. Weekends are skipped.'], ...(withHoliday ? [[',' + c.inputs[0].fixed, 'A day off that is not counted either.']] : [])],
    tries: (r, c) => [{ ['B' + r]: 46300 }, { ['A' + r]: 46025 }],
    text: c => `How many working days (Monday to Friday${withHoliday ? ', and not the holiday in ' + c.inputs[0].ref : ''}) are there from the start date to the end date, counting both?`,
    hints: c => ['NETWORKDAYS(start, end) skips Saturdays and Sundays.', withHoliday ? 'The third part is a day off to skip.' : 'Point at both dates.', `=NETWORKDAYS(A${c.first},B${c.first}${withHoliday ? ',' + c.inputs[0].fixed : ''})`]
  });

  const daysLeft = XQKit.table({
    heads: ['Today', 'Deadline', 'Days left'], reads: ['A', 'B'], styles: [D, D], format: 'number', lockInputs: false,
    rows: random => Array.from({ length: 5 }, () => { const a = day(random); return [a, a + random.int(3, 40)]; }),
    formula: r => `B${r}-A${r}`,
    parts: r => [[`B${r}-A${r}`, 'Dates are just numbers of days, so subtracting two dates gives the days between them.']],
    tries: r => [{ ['B' + r]: 46500 }],
    text: () => 'How many days are left from the first date to the deadline? Dates are numbers, so you can subtract them.',
    hints: c => ['Subtract one date from the other.', 'Deadline minus the start date.', `=B${c.first}-A${c.first}`]
  });

  // Typed text, then a working-day count on the real date.
  const monthOfText = XQKit.table({
    heads: ['Typed date', 'Month number'], reads: ['A'], lockInputs: false, format: 'number',
    rows: random => Array.from({ length: 5 }, () => [iso(day(random))]),
    formula: r => `MONTH(DATEVALUE(A${r}))`,
    parts: r => [[`DATEVALUE(A${r})`, 'First turn the text into a real date.'], ['MONTH(...)', 'Then take the month out of it.']],
    tries: r => [{ ['A' + r]: '2026-12-25' }, { ['A' + r]: '2026-02-03' }],
    text: () => 'The dates are typed as text. Show the month number of each one. Combine two functions in one formula.',
    hints: c => ['Fix the text first with DATEVALUE.', 'Then wrap MONTH around it.', `=MONTH(DATEVALUE(A${c.first}))`]
  });

  XQKit.level({
    id: 'dates', topic: 'Dates', icon: 'table', title: 'Deliveries, due dates and days off',
    exams: ['MO-211'], objective: 'MO-211 · Dates: real dates, weekday, working days and due dates',
    fileName: 'Dates-Deliveries', heading: 'Plan the deliveries', sheet: 'Dates', sheetTitle: 'Deliveries: what falls when?',
    colWidths: [24, 20, 16],
    story: {
      from: 'Rosa, Warehouse supervisor',
      messages: ['Orders come in with typed dates, and I promise delivery in working days.', 'Nobody delivers on weekends, and the shop closes on bank holidays.', 'I need Excel to count days properly so my promises are honest.'],
      button: 'Show me how Excel counts days.'
    },
    lesson: [
      { title: 'A date is a number', text: 'Excel counts days from 1900. A real date is a number shown as a date, so you can add and subtract. Text that only looks like a date does nothing until DATEVALUE changes it.', formula: '=DATEVALUE(A6)' },
      { title: 'Take a date apart', text: 'YEAR, MONTH and DAY give one piece. WEEKDAY gives the day of the week: with 2 as its second part, Monday is 1 and Sunday is 7.', example: '=WEEKDAY(A6,2)' },
      { title: 'Working days', text: 'WORKDAY adds working days to a date and skips weekends. NETWORKDAYS counts working days between two dates. Both can skip a list of holidays too.', formula: '=WORKDAY(A6,10)' },
      { title: 'Now and today', text: 'TODAY gives the current date and NOW adds the time. They change every time you open the workbook, so use them for things like days left.', example: '=TODAY()' }
    ],
    guided: [['Real dates from text', toDate(5)], ['Day of the week', weekday], ['Due date in working days', due(false, 4)], ['Working days between', between(false, 4)]],
    challenge: [['Days left', daysLeft], ['Weekend or weekday', weekend], ['Due date, skipping a holiday', due(true, 5)], ['Working days, minus a holiday', between(true, 5)], ['Month of a typed date', monthOfText]],
    reactions: { win: 'Rosa: "Every promise is honest now. The drivers are on time and the customers are happy."', late: 'Rosa: "The dates are right, but the trucks left already. Next time, faster!"', fail: 'Rosa: "A due date is wrong. Check the weekends and the days off."' }
  });

  XQKit.tour('dates', {
    title: 'How Excel counts days', cols: [['A', 130], ['B', 110], ['C', 130]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Ordered', B1: 'Working days', C1: 'Due', A2: '2026-03-02', B2: '5', C2: '=WORKDAY(A2,B2)', A4: 'Today', B4: '=TODAY()' },
    say: [
      ['Dates in Excel are numbers of days. That means you can add them, subtract them and count with them. Text that only looks like a date cannot do any of that.', ['A2']],
      ['DATEVALUE turns typed text into a real date. WEEKDAY, MONTH and YEAR take a date apart.'],
      ['WORKDAY adds working days and skips weekends. Order on Monday March 2nd, deliver in 5 working days: Monday March 9th.', ['C2']],
      ['NETWORKDAYS counts working days between two dates. TODAY gives the date right now. It changes by itself every day.', ['B4']]
    ],
    practice: {
      cols: [['A', 100], ['B', 100], ['C', 100], ['D', 30], ['E', 230]], rows: [1, 2, 3, 4, 5, 6, 7, 8],
      cells: { A1: 'Typed', B1: 'Start', C1: 'End', E1: 'Answer', A2: '2026-03-02', B2: '2026-03-02', C2: '2026-03-13', A4: 'Days needed', B4: 5, A5: 'A Saturday', B5: '2026-03-07' }
    },
    build: [
      ['E2', '=DATEVALUE(A2)', 46083, 'A2 is only text. DATEVALUE turns it into a real date. Excel shows the day number until you format the cell as a date. Type:'],
      ['E3', '=WEEKDAY(B5,2)', 6, 'WEEKDAY with 2 makes Monday 1, so Saturday is 6. Type:'],
      ['E4', '=WORKDAY(B2,B4)', '2026-03-09', 'WORKDAY counts forward 5 working days and skips the weekend. Type:'],
      ['E5', '=NETWORKDAYS(B2,C2)', 10, 'NETWORKDAYS counts the working days between two dates, counting both ends. Type:'],
      ['E6', '=C2-B2', 11, 'Dates are numbers, so taking one from the other gives the days between. Type:'],
      ['E7', '=MONTH(B2)', 3, 'MONTH takes the month number out of a date. Type:'],
      ['E8', '=IF(WEEKDAY(B5,2)>5,"Weekend","Weekday")', 'Weekend', 'Days 6 and 7 are the weekend. Type:']
    ],
    tips: [
      ['Tip: if a date will not behave, check whether it is lined up on the LEFT of the cell. That usually means it is text.'],
      ['Tip: a holiday goes in its own cell, and the WORKDAY or NETWORKDAYS formula points at it. Do not type the date inside the formula.'],
      ['Tip: WEEKDAY(date,2) makes Monday 1. Without the 2, Sunday is 1. Good luck!']
    ]
  });
})();
