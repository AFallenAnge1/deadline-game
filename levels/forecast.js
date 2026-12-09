/* MISSION CONTENT: Forecasting. Project next year from the numbers you have: steady growth, trends and averages. */
(function () {
  'use strict';

  const L = XQKit.label, I = XQKit.input;

  // Months 1..6 of sales, then optional inputs, then one answer.
  // o = { n, extra: [[name, make, style]], answer, format, formula(c), need(c), tries(c), parts(c), text(c), hints(c) }
  // c = { ys: 'B6:B11', xs: 'A6:A11', yr: [refs], first, last, next, ex: [{ref, fixed, v}], vals, cell }
  const series = o => ({ top, random }) => {
    const n = o.n || 6, base = random.int(10, 30) * 10, step = random.int(2, 6) * 5;
    const vals = Array.from({ length: n }, (_, i) => base + step * i + random.int(-1, 1) * 5);
    const cells = { ['A' + (top + 1)]: L('Month'), ['B' + (top + 1)]: L('Sales') };
    const first = top + 2, last = top + 1 + n, yr = [];
    vals.forEach((v, i) => { cells['A' + (first + i)] = I(i + 1); cells['B' + (first + i)] = I(v, 'inputMoney'); yr.push('B' + (first + i)); });
    let at = last + 1;
    const ex = (o.extra || []).map(([name, make, style]) => {
      const v = make(random, n);
      cells['A' + at] = L(name); cells['B' + at] = I(v, style || 'input');
      at++;
      return { ref: 'B' + (at - 1), fixed: `$B$${at - 1}`, v };
    });
    cells['A' + at] = L(o.answer);
    const cell = 'B' + at;
    const c = { ys: `B${first}:B${last}`, xs: `A${first}:A${last}`, yr, first, last, next: n + 1, ex, vals, n, cell };
    return {
      cells, place: 'yellow cell ' + cell,
      targets: [{
        cell, kind: 'logic', format: o.format, formula: o.formula(c),
        refs: o.need ? o.need(c) : [...yr, ...ex.map(e => e.ref)], lock: [], parts: o.parts(c),
        tries: o.tries ? o.tries(c) : [{ [yr[n - 1]]: vals[n - 1] + 60 }, { [yr[0]]: vals[0] + 30 }]
      }],
      text: o.text(c), hints: o.hints(c), steps: o.steps && o.steps(c)
    };
  };

  const step = series({
    answer: 'Average rise per month', need: c => [c.yr[0], c.yr[c.n - 1]],
    formula: c => `(B${c.last}-B${c.first})/${c.n - 1}`,
    parts: c => [[`(B${c.last}-B${c.first})`, 'How much sales rose from the first month to the last.'], [`/${c.n - 1}`, `Divided by the number of steps between them: ${c.n} months make ${c.n - 1} steps.`]],
    text: c => 'By how much did sales rise each month, on average? Take the first and last months: the rise divided by the number of steps between them.',
    hints: c => ['Last minus first, divided by the steps in between.', `${c.n} months have ${c.n - 1} steps.`, `=(B${c.last}-B${c.first})/${c.n - 1}`]
  });
  const steady = series({
    extra: [['Growth per month', r => r.pick([0.03, 0.05, 0.08]), 'inputPct']], answer: 'Next month, if growth holds', need: c => [c.yr[c.n - 1], c.ex[0].ref],
    formula: c => `B${c.last}*(1+${c.ex[0].ref})`,
    parts: c => [[`B${c.last}`, 'Last month\'s sales.'], [`*(1+${c.ex[0].ref})`, 'One plus the growth rate. 5% growth means 1.05 times as much.']],
    text: c => 'If sales keep growing at the monthly growth rate, what will next month be? Take the last month and grow it.',
    hints: c => ['Last month times (1 + growth).', 'The growth is in its own cell. Point at it.', `=B${c.last}*(1+${c.ex[0].ref})`]
  });
  const trend = (name, ahead) => series({
    extra: [['Month to forecast', (r, n) => n + ahead]], answer: name,
    formula: c => `FORECAST.LINEAR(${c.ex[0].ref},${c.ys},${c.xs})`,
    parts: c => [[c.ex[0].ref, 'The month to forecast.'], [c.ys, 'The known sales.'], [c.xs, 'The known months. FORECAST.LINEAR draws the straight line that best fits the points and reads it at that month.']],
    tries: c => [{ [c.yr[c.n - 1]]: c.vals[c.n - 1] + 80 }, { [c.ex[0].ref]: c.ex[0].v + 3 }],
    text: c => 'Draw the best straight line through the sales so far and read off the forecast for the month shown. FORECAST.LINEAR does that: the month, then the known sales, then the known months.',
    hints: c => ['FORECAST.LINEAR(month to forecast, known sales, known months).', `Sales are ${c.ys}, months are ${c.xs}.`, `=FORECAST.LINEAR(${c.ex[0].ref},${c.ys},${c.xs})`]
  });
  const slope = series({
    answer: 'Sales added per month (trend)', need: c => c.yr,
    formula: c => `SLOPE(${c.ys},${c.xs})`,
    parts: c => [[`SLOPE(${c.ys},${c.xs})`, 'How steep the trend line is: how much sales rise per month, on the straight line that fits best. SLOPE takes the sales first, then the months.']],
    text: c => 'How many dollars of sales does the trend add each month? SLOPE gives the steepness of the best-fit line.',
    hints: c => ['SLOPE(known sales, known months).', 'Sales first, months second.', `=SLOPE(${c.ys},${c.xs})`]
  });
  const moving = series({
    answer: 'Average of the last 3 months', need: c => c.yr.slice(-3),
    formula: c => `AVERAGE(B${c.last - 2}:B${c.last})`,
    parts: c => [[`B${c.last - 2}:B${c.last}`, 'Just the last three months.'], ['AVERAGE', 'Their average: a simple, steady guide to where sales are now.']],
    text: c => 'A moving average smooths out the ups and downs. What is the average of the LAST THREE months?',
    hints: c => ['AVERAGE of a smaller range.', `The last three months are rows ${c.last - 2} to ${c.last}.`, `=AVERAGE(B${c.last - 2}:B${c.last})`]
  });
  const growthPct = series({
    answer: 'Growth over the period', format: 'percent', need: c => [c.yr[0], c.yr[c.n - 1]],
    formula: c => `B${c.last}/B${c.first}-1`,
    parts: c => [[`B${c.last}/B${c.first}`, 'Last divided by first: how many times bigger it got.'], ['-1', 'Take away the 1 you started with. What is left is the growth.']],
    text: c => 'By what percent did sales grow from the first month to the last? Format the answer as a percent.',
    hints: c => ['Last divided by first, minus 1.', 'Format as a percent.', `=B${c.last}/B${c.first}-1`]
  });
  const target = series({
    extra: [['Month to forecast', (r, n) => n + 2], ['Sales target', (r, n) => (r.int(20, 40) * 10) + 200, 'inputMoney']], answer: 'On track?',
    formula: c => `IF(FORECAST.LINEAR(${c.ex[0].ref},${c.ys},${c.xs})>=${c.ex[1].ref},"Yes","No")`,
    parts: c => [[`FORECAST.LINEAR(${c.ex[0].ref},${c.ys},${c.xs})`, 'The trend forecast for that month.'], [`>=${c.ex[1].ref}`, 'Does it reach the target?'], ['"Yes","No"', 'The two answers.']],
    tries: c => [{ [c.ex[1].ref]: 10 }, { [c.ex[1].ref]: 5000 }, { [c.yr[c.n - 1]]: c.vals[c.n - 1] + 500 }],
    need: c => [...c.yr, ...c.ex.map(e => e.ref)],
    text: c => 'Will the trend reach the sales target by the month shown? Show "Yes" if the forecast is at least the target, and "No" if not.',
    hints: c => ['An IF around the forecast.', 'Compare the forecast with the target.', `=IF(FORECAST.LINEAR(${c.ex[0].ref},${c.ys},${c.xs})>=${c.ex[1].ref},"Yes","No")`]
  });

  XQKit.level({
    id: 'forecast', topic: 'Forecasting', icon: 'forecast', title: 'What will next quarter look like?',
    exams: [], objective: 'Finance · Forecasting: average change, steady growth, trend lines and moving averages',
    fileName: 'Forecast-Shop', heading: 'Look ahead', sheet: 'Forecast', sheetTitle: 'Shop sales: where are we heading?',
    colWidths: [30, 18],
    story: {
      from: 'Hana, Shop owner',
      messages: ['I have six months of sales and a stock order to place for next month.', 'Order too little and I lose sales. Order too much and it sits on the shelf.', 'I need a forecast, and I need to explain where it came from.'],
      button: 'Show me how to look ahead.'
    },
    lesson: [
      { title: 'A forecast is an educated guess', text: 'Excel cannot see the future. It continues a pattern from your numbers. So the question is always: which pattern?' },
      { title: 'Steady rise or steady growth', text: 'A steady rise adds the same amount each month. Steady growth multiplies by the same rate. Growth of 5% means times 1.05.', formula: '=B11*(1+B13)' },
      { title: 'The trend line', text: 'FORECAST.LINEAR draws the straight line that best fits all your points and reads it at a new month. SLOPE tells you how steep that line is.', formula: '=FORECAST.LINEAR(7, B6:B11, A6:A11)' },
      { title: 'Smoothing', text: 'A moving average of the last few months irons out wobbles. Handy when one odd month would mislead a straight line.' }
    ],
    guided: [['Average rise per month', step], ['If growth holds', steady], ['Follow the trend', trend('Forecast', 1)], ['How steep is the trend?', slope]],
    challenge: [['Forecast two months out', trend('Forecast, 2 months out', 2)], ['Growth so far', growthPct], ['Smooth it out', moving], ['Trend per month', slope], ['Will we hit the target?', target]],
    reactions: { win: 'Hana: "I ordered exactly the right amount. The shelves are full and the shop is happy."', late: 'Hana: "All right, but the supplier already closed. Next month I will be ready."', fail: 'Hana: "That forecast would leave me with the wrong amount of stock."' }
  });

  XQKit.tour('forecast', {
    title: 'Following the pattern', cols: [['A', 90], ['B', 110]], rows: [1, 2, 3, 4, 5, 6, 7],
    cells: { A1: 'Month', B1: 'Sales', A2: '1', B2: '$120', A3: '2', B3: '$135', A4: '3', B4: '$150', A5: '4', B5: '$160', A7: 'Forecast', B7: '=FORECAST.LINEAR(5,B2:B5,A2:A5)' },
    say: [
      ['Sales have gone up each month. A forecast continues that pattern into a month we have not seen yet.', ['B2', 'B3', 'B4', 'B5']],
      ['One way: steady growth. Multiply the last month by 1 plus the growth rate.'],
      ['A better way for wobbly numbers: draw the straight line that fits all the months, then read it at month 5. FORECAST.LINEAR does that.', ['B7']],
      ['It takes the month to forecast, then the known sales, then the known months. Sales first, months second.', ['B7']]
    ],
    tips: [
      ['Tip: SLOPE and FORECAST.LINEAR take the sales (Y) first and the months (X) second. Mixing them up is the classic mistake.'],
      ['Tip: a forecast is a guess from a pattern. Say which pattern you used.'],
      ['Tip: point at cells, never type the month number, so the forecast can be moved. Good luck!']
    ]
  });
})();
