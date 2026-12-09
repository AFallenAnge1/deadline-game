/* MISSION CONTENT: NPV and IRR. Decide whether a project is worth the money. */
(function () {
  'use strict';

  // Money out now, money back over four years.
  const flows = random => {
    const out = random.int(4, 12) * 500;
    return [-out, ...Array.from({ length: 4 }, () => Math.round(out * random.pick([0.3, 0.35, 0.4, 0.45]) / 10) * 10)];
  };
  const list = { labels: i => 'Year ' + i, values: flows, style: 'inputMoney' };
  const rate = (name = 'Discount rate') => [name, r => r.pick([0.06, 0.08, 0.1, 0.12]), 'inputPct'];
  const NPV = c => `NPV(${c.ref(0)},${c.list.refs[1]}:${c.list.refs[4]})+${c.list.refs[0]}`;
  const NPVPARTS = c => [[`NPV(${c.ref(0)},${c.list.refs[1]}:${c.list.refs[4]})`, 'NPV discounts the money coming in, year 1 to year 4, back to today.'], [`+${c.list.refs[0]}`, 'Year 0 is today, so it is not discounted. Add it separately (it is negative: money out).']];
  const swaps = c => [{ [c.list.refs[1]]: c.list.vals[1] + 400 }, { [c.list.refs[0]]: c.list.vals[0] - 500 }, { [c.ref(0)]: c.v(0) + 0.05 }];

  const worth = XQKit.calc({
    inputs: [['Money coming', r => r.int(4, 20) * 250, 'inputMoney'], rate('Discount rate'), ['Years from now', r => r.pick([2, 3, 4, 5])]],
    answer: 'Worth today',
    formula: c => `${c.ref(0)}/(1+${c.ref(1)})^${c.ref(2)}`,
    parts: c => [[`(1+${c.ref(1)})^${c.ref(2)}`, 'Each year of waiting shrinks money by the discount rate. After several years that is one plus the rate, to the power of the years.'], [`${c.ref(0)}/...`, 'Divide the future money by that to get what it is worth today.']],
    tries: c => [{ [c.ref(0)]: c.v(0) + 1000 }, { [c.ref(1)]: c.v(1) + 0.05 }, { [c.ref(2)]: c.v(2) + 1 }],
    text: () => 'Money you get later is worth less than money today. What is the future money worth today? Divide it by (1 + the discount rate) to the power of the years.',
    hints: c => ['Divide by (1+rate) raised to the number of years.', 'The power sign is ^.', `=${c.ref(0)}/(1+${c.ref(1)})^${c.ref(2)}`]
  });
  const npv = XQKit.calc({
    inputs: [rate()], list, answer: 'NPV', formula: NPV, parts: NPVPARTS, tries: swaps,
    text: c => 'The project costs money now (Year 0, negative) and pays back over four years. What is its net present value at the discount rate? Use NPV for years 1 to 4, then add Year 0.',
    hints: c => ['NPV(rate, the later years). Year 0 stays outside.', 'Add the Year 0 amount after the NPV.', `=${NPV(c)}`]
  });
  const irr = XQKit.calc({
    inputs: [], list, answer: 'IRR', format: 'percent', formula: c => `IRR(${c.list.range})`,
    parts: c => [[`IRR(${c.list.range})`, 'IRR finds the yearly rate at which the project just breaks even. Give it ALL the years, Year 0 included.']],
    tries: c => [{ [c.list.refs[1]]: c.list.vals[1] + 500 }, { [c.list.refs[0]]: c.list.vals[0] - 800 }],
    text: c => 'What yearly return does the project earn? IRR finds the rate at which the money in and the money out balance. Give it every year, from Year 0. Format the answer as a percent.',
    hints: c => ['IRR takes one range: all the years.', 'It answers as a decimal; format the cell as a percent.', `=IRR(${c.list.range})`]
  });
  const decide = XQKit.calc({
    inputs: [rate()], list, answer: 'Go or no go', formula: c => `IF(${NPV(c)}>0,"Go","No go")`,
    parts: c => [[NPV(c), 'The net present value.'], ['>0', 'Positive means the project earns more than the discount rate asks for.'], ['"Go","No go"', 'The two answers.']], tries: swaps,
    text: c => 'Should the company do the project? Show "Go" when its NPV is above zero and "No go" when it is not.',
    hints: c => ['A project is worth doing when its NPV is positive.', 'Put the whole NPV formula inside the IF.', `=IF(${NPV(c)}>0,"Go","No go")`]
  });
  const profit = XQKit.calc({
    inputs: [], list, answer: 'Profit, ignoring timing', formula: c => `SUM(${c.list.range})`,
    parts: c => [[`SUM(${c.list.range})`, 'All the years added up: money out is negative, money in is positive.']],
    tries: c => [{ [c.list.refs[2]]: c.list.vals[2] + 300 }],
    text: c => 'Before discounting, what does the project earn in total? Add up every year, including the negative Year 0.',
    hints: c => ['Money out is negative, so a plain SUM works.', `The years are ${c.list.range}.`, `=SUM(${c.list.range})`]
  });
  const hurdle = XQKit.calc({
    inputs: [['Hurdle rate', r => r.pick([0.08, 0.1, 0.12]), 'inputPct']], list, answer: 'Accept or reject',
    formula: c => `IF(IRR(${c.list.range})>${c.ref(0)},"Accept","Reject")`,
    parts: c => [[`IRR(${c.list.range})`, 'The return the project earns.'], [`>${c.ref(0)}`, 'Is it above the hurdle the company demands?'], ['"Accept","Reject"', 'The two answers.']],
    tries: c => [{ [c.list.refs[1]]: c.list.vals[1] + 900 }, { [c.list.refs[1]]: 10 }],
    text: c => 'The company only accepts projects that return more than the hurdle rate. Show "Accept" if the IRR beats it and "Reject" if not.',
    hints: c => ['IRR inside an IF.', 'Compare it with the hurdle rate.', `=IF(IRR(${c.list.range})>${c.ref(0)},"Accept","Reject")`]
  });

  XQKit.level({
    id: 'npv', topic: 'NPV and IRR', icon: 'forecast', title: 'Is the new oven worth it?',
    exams: [], objective: 'Finance · Value of money over time: discounting, NPV, IRR and the go / no-go decision',
    fileName: 'NPV-Oven', heading: 'Judge the projects', sheet: 'Projects', sheetTitle: 'Project review: worth the money?',
    colWidths: [26, 16, 16],
    story: {
      from: 'Ines, Bakery owner',
      messages: ['A new oven costs a lot now and saves money for years.', 'But a dollar in four years is not a dollar today.', 'Show me whether the oven is worth it, with real numbers.'],
      button: 'Show me what money is worth over time.'
    },
    lesson: [
      { title: 'Money has a time value', text: 'A dollar today beats a dollar in a year: you could invest it. So money later is worth less now. Shrinking it back is called discounting.', formula: '=B5/(1+B6)^B7' },
      { title: 'NPV', text: 'Net present value adds up all the money in and out, each shrunk back to today. Above zero: the project earns more than the discount rate demands.', formula: '=NPV(B5, B8:B11) + B7' },
      { title: 'The Year 0 trap', text: 'NPV treats its first number as one year away. Money you spend today (Year 0) must go OUTSIDE NPV and be added separately.' },
      { title: 'IRR', text: 'IRR is the yearly return the project earns. Compare it with the rate you demand. IRR takes every year, Year 0 included.', formula: '=IRR(B7:B11)' }
    ],
    guided: [['Worth today', worth], ['The project\'s NPV', npv], ['The project\'s return', irr], ['Go or no go?', decide]],
    challenge: [['Total profit', profit], ['NPV', npv], ['IRR', irr], ['Go or no go', decide], ['Beat the hurdle?', hurdle]],
    reactions: { win: 'Ines: "The oven is a Go. Or a No go. Either way, I know why."', late: 'Ines: "Right answers, but I already bought the oven. It was a Go, luckily."', fail: 'Ines: "Those numbers would give me the wrong oven decision."' }
  });

  XQKit.tour('npv', {
    title: 'What is a dollar later worth?', cols: [['A', 130], ['B', 100]], rows: [1, 2, 3, 4, 5, 6, 7],
    cells: { A1: 'Discount rate', B1: '8%', A2: 'Year 0', B2: '-$3,000', A3: 'Year 1', B3: '$900', A4: 'Year 2', B4: '$900', A5: 'Year 3', B5: '$900', A6: 'Year 4', B6: '$900', A7: 'NPV', B7: '=NPV(B1,B3:B6)+B2' },
    say: [
      ['The oven costs $3,000 today and brings $900 a year for four years. Is that a good deal?', ['B2', 'B3', 'B4']],
      ['A dollar later is worth less than a dollar today, so each year\'s money is shrunk by the discount rate. That is discounting.'],
      ['NPV does it for you. It takes the rate, then the years that bring money in.', ['B7']],
      ['Year 0 is today, so it is NOT shrunk. Keep it outside NPV and add it at the end.', ['B2', 'B7']],
      ['A positive NPV means the project beats the discount rate. IRR tells you the actual return it earns.']
    ],
    tips: [
      ['Tip: NPV(rate, years 1 to 4) + Year 0. Putting Year 0 inside NPV is the classic mistake.'],
      ['Tip: negative means money going out, positive means money coming in.'],
      ['Tip: IRR needs at least one negative and one positive amount. Good luck!']
    ]
  });
})();
