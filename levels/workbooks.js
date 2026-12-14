/* MISSION CONTENT: Sheets and workbooks. A report sheet pulls figures from another sheet in the same workbook. */
(function () {
  'use strict';

  const NAMES = ['Ava', 'Ben', 'Carla', 'Diego'];
  const MONTHS = ['Jan', 'Feb', 'Mar'];
  const generate = random => MONTHS.flatMap(month => NAMES.map(member => ({ member, month, paid: random.pick([10, 15, 20, 25, 30, 35, 40]) })));
  const D = (col, a = 2, b = 13) => `Dues!${col}${a}:${col}${b}`;

  // One answer on the report sheet that reaches into the Dues sheet. o = { name, formula, parts, text, hints, steps, format }
  const ask = o => ({ top }) => ({
    cells: { ['A' + (top + 1)]: XQKit.label(o.name) },
    targets: [{ cell: 'B' + (top + 1), kind: 'logic', format: o.format, formula: o.formula, refs: [], lock: [], parts: o.parts, tries: [] }],
    place: 'yellow cell B' + (top + 1),
    text: o.text,
    hints: o.hints,
    steps: o.steps || [`Click the yellow cell B${top + 1}.`, 'Type the formula. To reach the other sheet, click its tab (Dues) and drag over the cells.', 'Press [[Enter]]. Excel brings you back to this sheet.']
  });

  const total = ask({ name: 'Total paid', formula: `SUM(${D('C')})`, parts: [['SUM', 'Adds a list of numbers.'], [D('C'), 'The sheet name, an exclamation mark, then the cells. That is how a formula reaches another sheet.']], text: 'The club sheet is called Dues. Show everything that was paid, added up from its Paid column.', hints: ['Write the sheet name, then !, then the cells.', `The money is in ${D('C')}.`, `=SUM(${D('C')})`] });
  const count = ask({ name: 'Payments made', format: 'number', formula: `COUNTA(${D('A')})`, parts: [['COUNTA', 'Counts the boxes that are not empty. The names column has one name per payment.'], [D('A'), 'The names on the Dues sheet.']], text: 'How many payments are on the Dues sheet? Count the names in its Member column.', hints: ['COUNTA counts boxes with anything in them.', `The names are in ${D('A')}.`, `=COUNTA(${D('A')})`] });
  const biggest = ask({ name: 'Biggest payment', formula: `MAX(${D('C')})`, parts: [['MAX', 'Finds the biggest number in a list.'], [D('C'), 'The Paid column on the Dues sheet.']], text: 'What is the biggest single payment on the Dues sheet?', hints: ['There is a function for the biggest number.', `Look in ${D('C')}.`, `=MAX(${D('C')})`] });
  const first = ask({ name: 'First payment', formula: 'Dues!A2&" paid "&Dues!C2', parts: [['Dues!A2', 'The first member, on the Dues sheet.'], ['&', 'Glues text together.'], ['" paid "', 'Words go inside quote marks.'], ['Dues!C2', 'How much they paid.']], text: 'Write a sentence like "Ava paid 25" using the first member and the first payment on the Dues sheet. Glue the pieces together with &.', hints: ['The & sign glues pieces together.', 'The pieces are Dues!A2, the words " paid ", and Dues!C2.', '=Dues!A2&" paid "&Dues!C2'] });
  const average = ask({ name: 'Average payment', formula: `AVERAGE(${D('C')})`, parts: [['AVERAGE', 'Adds the list and divides by how many there are.'], [D('C'), 'The Paid column.']], text: 'What is the average payment on the Dues sheet?', hints: ['Typical means average.', `The numbers are in ${D('C')}.`, `=AVERAGE(${D('C')})`] });
  const bigOnes = ask({ name: 'Payments over $30', format: 'number', formula: `COUNTIF(${D('C')},">30")`, parts: [['COUNTIF', 'Counts only the boxes that pass a test.'], [D('C'), 'Where to look.'], ['">30"', 'The test, in quote marks: more than 30.']], text: 'How many payments were more than $30? Use COUNTIF on the Paid column of the Dues sheet.', hints: ['COUNTIF(where to look, the test).', 'The test is written in quote marks: ">30".', `=COUNTIF(${D('C')},">30")`] });
  const january = ask({ name: 'Paid in January', formula: `SUMIF(${D('B')},"Jan",${D('C')})`, parts: [['SUMIF', 'Adds only the rows that pass a test.'], [D('B'), 'Where to look for the test: the Month column.'], ['"Jan"', 'The month to match.'], [D('C'), 'The amounts to add up.']], text: 'How much was paid in January? Add the Paid amounts only where the Month says Jan.', hints: ['SUMIF(where to look, what to match, what to add).', 'Look in the Month column, match "Jan", add the Paid column.', `=SUMIF(${D('B')},"Jan",${D('C')})`] });
  const avaShare = ask({ name: 'Ava\'s share', format: 'percent', formula: `SUMIF(${D('A')},"Ava",${D('C')})/SUM(${D('C')})`, parts: [['SUMIF(...)', 'Everything Ava paid.'], ['/', 'Divided by...'], [`SUM(${D('C')})`, 'everything paid by anyone. The answer is Ava\'s share.']], text: 'What share of all the money did Ava pay? Divide Ava\'s total by the total of everyone.', hints: ['Ava\'s total comes from SUMIF on the Member column.', 'Divide it by the SUM of the whole Paid column.', `=SUMIF(${D('A')},"Ava",${D('C')})/SUM(${D('C')})`] });

  XQKit.level({
    id: 'workbooks', topic: 'Sheets and workbooks', icon: 'sheet', title: 'The treasurer\'s two sheets',
    exams: ['MO-210'], objective: 'MO-210 · Work with more than one sheet: formulas that reach another sheet',
    fileName: 'Workbooks-Dues', heading: 'Report from the Dues sheet', sheet: 'Report', sheetTitle: 'Club report: figures from the Dues sheet',
    colWidths: [24, 30],
    warmTitle: 'Warm-up: four figures, no clock',
    data: { sheetName: 'Dues', columns: [{ key: 'member', header: 'Member', width: 14 }, { key: 'month', header: 'Month', width: 10 }, { key: 'paid', header: 'Paid', width: 10, style: 'money' }], generate },
    story: {
      from: 'Gus, Club treasurer',
      messages: ['Every payment goes on the Dues sheet. It has twelve rows and it grows every month.', 'The report is a different sheet in the same file, and I keep adding up the dues by hand.', 'Let the report reach over and take what it needs.']
    , button: 'Show me how sheets talk.' },
    lesson: [
      { title: 'A workbook has sheets', text: 'The tabs at the bottom are sheets. One file can hold many: one for the records, one for the report. Give each tab a clear name.' },
      { title: 'Reach across sheets', text: 'Write the sheet name, then an exclamation mark, then the cells.', formula: '=SUM(Dues!C2:C13)' },
      { title: 'Spaces need quote marks', text: 'If the tab name has a space, wrap it in single quotes.', example: "=SUM('Club Dues'!C2:C13)" },
      { title: 'Click to build it', text: 'You do not have to type the address. Start the formula, click the other tab, and drag over the cells. Excel writes the sheet name for you.' },
      { title: 'Count or add only some rows', text: 'COUNTIF counts the cells that pass a test. SUMIF finds the rows that pass, then adds the numbers beside them: where to look, what to match, what to add.', formula: '=COUNTIF(C2:C13,">30")        =SUMIF(B2:B13,"Jan",C2:C13)' },
      { title: 'Biggest, and glued together', text: 'MAX gives the biggest number in a list. The & sign joins pieces into one sentence, with your own words in quote marks.', formula: '=MAX(C2:C13)        =A2&" paid "&C2' }
    ],
    guided: [['Add up the dues', total], ['Count the payments', count], ['Biggest payment', biggest], ['A sentence from two sheets', first]],
    challenge: [['Total paid', total], ['Average payment', average], ['The big payments', bigOnes], ['January only', january], ['Ava\'s share', avaShare]],
    reactions: { win: 'Gus: "The report fills itself in now. I can almost enjoy the treasurer job."', late: 'Gus: "All correct, and the meeting just ended. Next month, I will be on time."', fail: 'Gus: "Close. A few figures do not match the Dues sheet."' }
  });

  XQKit.tour('workbooks', {
    title: 'Two sheets, one file', cols: [['A', 160], ['B', 220]], rows: [1, 2, 3, 4, 5],
    cells: { A1: 'Report', A3: 'Total paid', B3: '=SUM(Dues!C2:C13)', A4: 'Payments', B4: '=COUNTA(Dues!A2:A13)' },
    say: [
      ['A workbook is one file with many sheets. The names of the sheets are the tabs at the bottom. Gus keeps the records on a sheet called Dues, and the report on this one.'],
      ['The report needs a total. Instead of adding by hand, the formula reaches over to the other sheet.', ['B3']],
      ['The sheet name, an exclamation mark, then the cells: Dues!C2:C13. Read it as "on the Dues sheet, cells C2 to C13".', ['B3']],
      ['Easy way: type =SUM( then click the Dues tab and drag over the Paid numbers. Excel writes the address for you.']
    ],
    practice: {
      cols: [['A', 80], ['B', 80], ['C', 70], ['D', 30], ['E', 230]], rows: [1, 2, 3, 4, 5, 6],
      cells: { A1: 'Member', B1: 'Month', C1: 'Paid', A2: 'Ava', B2: 'Jan', C2: 25, A3: 'Ben', B3: 'Jan', C3: 40, A4: 'Ava', B4: 'Feb', C4: 35, A5: 'Ben', B5: 'Feb', C5: 20 }
    },
    build: [
      ['E2', '=COUNTIF(C2:C5,">30")', 2, 'These are dues records. How many payments are over 30? COUNTIF takes where to look, then the test. On another sheet you would put Dues! in front of the cells. Type:'],
      ['E3', '=SUMIF(B2:B5,"Jan",C2:C5)', 65, 'Now only January money. SUMIF takes where to look, what to match, then what to add. Type:'],
      ['E4', '=SUMIF(A2:A5,"Ava",C2:C5)/SUM(C2:C5)', 0.5, 'Ava\'s share is her total divided by everyone\'s total. 0.5 means half. Type:'],
      ['E5', '=A2&" paid "&C2', 'Ava paid 25', 'The & sign glues pieces together. Words and spaces go inside quote marks. Type:'],
      ['E6', '=MAX(C2:C5)', 40, 'MAX picks the biggest payment. Type:']
    ],
    tips: [
      ['Tip: a formula that reaches another sheet updates when the records change. That is the whole point of keeping them apart.'],
      ['Tip: a tab name with a space, like Club Dues, goes in single quotes: \'Club Dues\'!C2.', ['B3']],
      ['COUNTIF and SUMIF count or add only the rows that pass a test, like only January. The lesson cards show both. Good luck!']
    ]
  });
})();
