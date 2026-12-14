/* MISSION CONTENT: IF decisions. All words, numbers and tasks live here. */
(function () {
  'use strict';

  const PEOPLE = ['Ava', 'Ben', 'Carla', 'Diego', 'Elena', 'Farid', 'Grace', 'Hugo'];
  const GOODS = ['Milk', 'Coffee', 'Cups', 'Sugar', 'Napkins', 'Tea'];
  const label = v => ({ v, s: 'label' });
  const input = (v, s = 'input') => ({ v, s });

  // Numbers around a limit: one right on it, some over, some under, in a jumbled order.
  const around = (random, limit, count, step) => random.shuffle([limit, limit + step * random.int(1, 4), limit - step * random.int(1, 4), limit + step * random.int(5, 8), limit - step * random.int(5, 8)].slice(0, count));
  const edges = (cell, limit) => [{ [cell]: limit }, { [cell]: limit - 1 }, { [cell]: limit + 1 }];

  // Limits at the top, a list below, one formula copied down the last column.
  // o = { limits: [[name, value(random), style]], heads, names, rows(random, limits), formula(r, $), text, parts(r, $), tries(r, limits), format, hints, steps }
  const decide = o => ({ top, random }) => {
    const cells = {};
    const limits = o.limits.map(([name, value, style], i) => {
      const row = top + 1 + i, v = value(random);
      cells['A' + row] = label(name);
      cells['B' + row] = input(v, style || 'input');
      return { ref: 'B' + row, fixed: `$B$${row}`, v };
    });
    const head = top + o.limits.length + 1;
    // A second amount, in D and E beside the first limit.
    if (o.side) {
      const [name, v] = o.side, row = top + 1;
      cells['D' + row] = label(name);
      cells['E' + row] = input(v, 'inputMoney');
      limits.push({ ref: 'E' + row, fixed: `$E$${row}`, v });
    }
    const letter = String.fromCharCode(64 + o.heads.length);
    o.heads.forEach((h, i) => { cells[String.fromCharCode(65 + i) + head] = label(h); });
    const names = o.names(random);
    const columns = o.rows(random, limits.map(l => l.v));
    const targets = names.map((name, i) => {
      const r = head + 1 + i;
      cells['A' + r] = input(name);
      columns.forEach((list, c) => { cells[String.fromCharCode(66 + c) + r] = input(list[i], o.styles ? o.styles[c] : 'input'); });
      return {
        cell: letter + r, kind: 'logic', format: o.format,
        formula: o.formula(r, limits),
        refs: [...o.reads.map(c => c + r), ...limits.map(l => l.ref)],
        lock: limits.map(l => l.ref),
        parts: o.parts(r, limits),
        tries: o.tries(r, limits).concat(o.side ? [0, -1].map(d => ({ ['B' + r]: limits[0].v + d, [limits[1].ref]: limits[1].v + 25 })) : [])
      };
    });
    const first = head + 1, last = head + names.length;
    return {
      cells, targets, place: `yellow cells ${letter}${first}:${letter}${last}`,
      text: `${o.text(limits)} Write one formula in ${letter}${first} and copy it down to ${letter}${last}.`,
      hints: o.hints(first, limits),
      steps: o.steps && o.steps(first, last, limits, letter)
    };
  };

  const pass = decide({
    limits: [['Pass mark', r => r.pick([60, 70, 75])]],
    heads: ['Name', 'Score', 'Result'], reads: ['B'],
    names: r => r.shuffle(PEOPLE).slice(0, 4), rows: (r, [mark]) => [around(r, mark, 4, 3)],
    formula: (r, [m]) => `IF(B${r}>=${m.fixed},"Pass","Retry")`,
    parts: (r, [m]) => [
      [`B${r}>=${m.fixed}`, `The question: is this score at least the pass mark? The symbol >= means "this or more".`],
      ['"Pass"', 'What to show when the answer is yes. Words go inside quote marks.'],
      ['"Retry"', 'What to show when the answer is no.']
    ],
    tries: (r, [m]) => edges('B' + r, m.v),
    text: ([m]) => `A score of ${m.ref} or more is a "Pass"; anything lower is "Retry".`,
    hints: (first, [m]) => ['IF(the question, answer if yes, answer if no).', `The question is B${first}>=${m.fixed}`, `=IF(B${first}>=${m.fixed},"Pass","Retry")`],
    steps: (first, last, [m], c) => [`Click ${c}${first} and type =IF(`, `Click B${first}, type [[>=]], click ${m.ref} and press [[F4]].`, 'Type ,"Pass","Retry") and press [[Enter]].', `Drag the tiny square down to ${c}${last}.`]
  });

  const budget = decide({
    limits: [['Budget each', r => r.pick([100, 150, 200]), 'inputMoney']],
    heads: ['Item', 'Spent', 'Status'], reads: ['B'], styles: ['inputMoney'],
    names: r => r.shuffle(GOODS).slice(0, 4), rows: (r, [limit]) => [around(r, limit, 4, 5)],
    formula: (r, [m]) => `IF(B${r}>${m.fixed},"Over","OK")`,
    parts: (r, [m]) => [
      [`B${r}>${m.fixed}`, 'Is the spending MORE than the budget? Spending exactly the budget is still fine, so use > alone.'],
      ['"Over"', 'Show this when it is more.'],
      ['"OK"', 'Show this when it is not.']
    ],
    tries: (r, [m]) => edges('B' + r, m.v),
    text: ([m]) => `Spending more than ${m.ref} is "Over"; otherwise it is "OK".`,
    hints: (first, [m]) => ['Spending exactly the budget is not over it.', `=IF(B${first}>${m.fixed},"Over","OK")`],
    steps: (first, last, [m], c) => [`In ${c}${first} type =IF(`, `Click B${first}, type [[>]], click ${m.ref} and press [[F4]].`, 'Type ,"Over","OK") and press [[Enter]].', `Copy it down to ${c}${last}.`]
  });

  const bonus = decide({
    limits: [['Sales goal', r => r.pick([20, 30, 40])]], side: ['Bonus amount', 50],
    heads: ['Name', 'Sales', 'Bonus'], reads: ['B'],
    names: r => r.shuffle(PEOPLE).slice(0, 4), rows: (r, [goal]) => [around(r, goal, 4, 2)],
    formula: (r, [m, b]) => `IF(B${r}>=${m.fixed},${b.fixed},0)`,
    parts: (r, [m, b]) => [
      [`B${r}>=${m.fixed}`, 'Did they reach the goal? Reaching it exactly counts.'],
      [b.fixed, 'The bonus, kept in its own cell so it is easy to change.'],
      ['0', 'No goal, no bonus.']
    ],
    tries: (r, [m]) => edges('B' + r, m.v),
    text: ([m, b]) => `Anyone who sold ${m.ref} or more earns the bonus in ${b.ref}, everyone else 0.`,
    hints: (first, [m, b]) => ['Point at the bonus cell instead of typing 50, and lock it with $. 0 needs no quotes.', `=IF(B${first}>=${m.fixed},${b.fixed},0)`],
    steps: (first, last, [m, b], c) => [`In ${c}${first} type =IF(`, `Click B${first}, type [[>=]], click ${m.ref} and press [[F4]].`, `Type a comma, click ${b.ref}, press [[F4]], then type ,0) and press [[Enter]].`, `Copy it down to ${c}${last}.`]
  });

  const cleared = decide({
    limits: [['Hours needed', r => r.pick([10, 12, 15])]],
    heads: ['Name', 'Hours', 'Safety test', 'Cleared'], reads: ['B', 'C'],
    names: r => r.shuffle(PEOPLE).slice(0, 4),
    rows: (r, [need]) => [[need + 3, need - 2, need, need + 5], ['Yes', 'Yes', 'No', 'Yes']],
    formula: (r, [m]) => `IF(AND(B${r}>=${m.fixed},C${r}="Yes"),"Go","Wait")`,
    parts: (r, [m]) => [
      [`AND(B${r}>=${m.fixed},C${r}="Yes")`, 'AND is yes only when BOTH are true: enough hours, and the test passed.'],
      ['"Go"', 'Both true: cleared to go.'],
      ['"Wait"', 'Anything missing: wait.']
    ],
    tries: (r, [m]) => [{ ['B' + r]: m.v, ['C' + r]: 'Yes' }, { ['B' + r]: m.v - 1, ['C' + r]: 'Yes' }, { ['B' + r]: m.v + 1, ['C' + r]: 'No' }],
    text: ([m]) => `Show "Go" only when the hours are ${m.ref} or more AND the safety test says Yes; otherwise "Wait".`,
    hints: (first, [m]) => ['Put AND(question one, question two) where the question goes.', `=IF(AND(B${first}>=${m.fixed},C${first}="Yes"),"Go","Wait")`],
    steps: (first, last, [m], c) => [`In ${c}${first} type =IF(AND(`, `Click B${first}, type [[>=]], click ${m.ref}, press [[F4]].`, `Type a comma, click C${first}, type ="Yes"),"Go","Wait") and press [[Enter]].`, `Copy it down to ${c}${last}.`]
  });

  const shipping = decide({
    limits: [['Free shipping from', r => r.pick([40, 50, 75]), 'inputMoney']], side: ['Shipping fee', 8],
    heads: ['Order', 'Total', 'Shipping'], reads: ['B'], styles: ['inputMoney'],
    names: () => ['Order 1', 'Order 2', 'Order 3', 'Order 4', 'Order 5'], rows: (r, [free]) => [around(r, free, 5, 3)],
    formula: (r, [m, fee]) => `IF(B${r}>=${m.fixed},0,${fee.fixed})`,
    parts: (r, [m, fee]) => [[`B${r}>=${m.fixed}`, 'Is the order big enough for free shipping?'], ['0', 'Yes: shipping costs nothing.'], [fee.fixed, 'No: pay the fee. It has its own cell, so it is easy to change.']],
    tries: (r, [m]) => edges('B' + r, m.v),
    text: ([m, fee]) => `Orders of ${m.ref} or more ship free (0); the rest pay the fee in ${fee.ref}.`,
    hints: (first, [m, fee]) => ['"Of that amount or more" means >=.', `=IF(B${first}>=${m.fixed},0,${fee.fixed})`]
  });

  const reorder = decide({
    limits: [['Keep at least', r => r.pick([10, 12, 20])]],
    heads: ['Supply', 'In stock', 'Action'], reads: ['B'],
    names: r => r.shuffle(GOODS).slice(0, 5), rows: (r, [min]) => [around(r, min, 5, 1)],
    formula: (r, [m]) => `IF(B${r}<${m.fixed},"Order","OK")`,
    parts: (r, [m]) => [[`B${r}<${m.fixed}`, 'Is the stock below the minimum? Exactly the minimum is still enough.'], ['"Order"', 'Below: order more.'], ['"OK"', 'Otherwise: fine.']],
    tries: (r, [m]) => edges('B' + r, m.v),
    text: ([m]) => `If the stock is below ${m.ref}, show "Order"; otherwise "OK".`,
    hints: (first, [m]) => ['"Below" means < on its own.', `=IF(B${first}<${m.fixed},"Order","OK")`]
  });

  const discount = decide({
    limits: [['Discount over', r => r.pick([60, 80, 100]), 'inputMoney']],
    heads: ['Customer', 'Total', 'Member', 'Price'], reads: ['B', 'C'], styles: ['inputMoney', 'input'],
    names: r => r.shuffle(PEOPLE).slice(0, 5),
    rows: (r, [over]) => [[over - 20, over + 25, over - 5, over, over + 10], ['Yes', 'No', 'No', 'No', 'Yes']],
    formula: (r, [m]) => `IF(OR(C${r}="Yes",B${r}>${m.fixed}),"Discount","Full price")`,
    parts: (r, [m]) => [[`OR(C${r}="Yes",B${r}>${m.fixed})`, 'OR is yes when EITHER is true: a member, or a big enough total.'], ['"Discount"', 'Either one: discount.'], ['"Full price"', 'Neither: full price.']],
    tries: (r, [m]) => [{ ['B' + r]: m.v, ['C' + r]: 'No' }, { ['B' + r]: m.v + 1, ['C' + r]: 'No' }, { ['B' + r]: m.v - 1, ['C' + r]: 'Yes' }],
    text: ([m]) => `Members (Yes), OR anyone spending more than ${m.ref}, get "Discount"; the rest pay "Full price".`,
    hints: (first, [m]) => ['One of two things is enough: that is OR.', `=IF(OR(C${first}="Yes",B${first}>${m.fixed}),"Discount","Full price")`]
  });

  const medals = decide({
    limits: [['Gold from', r => r.pick([85, 90])], ['Silver from', r => r.pick([65, 70])]],
    heads: ['Name', 'Points', 'Medal'], reads: ['B'],
    names: r => r.shuffle(PEOPLE).slice(0, 5), rows: (r, [gold, silver]) => [r.shuffle([gold, gold + 5, silver, silver + 4, silver - 9])],
    formula: (r, [g, s]) => `IF(B${r}>=${g.fixed},"Gold",IF(B${r}>=${s.fixed},"Silver","Bronze"))`,
    parts: (r, [g, s]) => [
      [`B${r}>=${g.fixed}`, 'Ask the hardest question first: is it gold?'],
      ['"Gold"', 'Yes: gold, and we are done.'],
      [`IF(B${r}>=${s.fixed},"Silver","Bronze")`, 'No? Then a second IF asks about silver. Whatever is left is bronze.']
    ],
    tries: (r, [g, s]) => [...edges('B' + r, g.v), ...edges('B' + r, s.v)],
    text: ([g, s]) => `${g.ref} points or more is "Gold", ${s.ref} or more is "Silver", the rest "Bronze".`,
    hints: (first, [g, s]) => ['Put a second IF where the "no" answer goes.', `=IF(B${first}>=${g.fixed},"Gold",IF(B${first}>=${s.fixed},"Silver","Bronze"))`]
  });

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'ifs',
    topic: 'IF decisions',
    icon: 'branch',
    title: 'The café needs answers',
    exams: ['MO-210', 'MO-211'],
    objective: 'MO-210 and MO-211 · IF, nested IF, AND and OR',
    checker: 'logic',
    fileName: 'IF-Cafe',
    note: 'Fill the yellow cells with IF formulas. Point at the cells; lock the limits with $. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Nadia, Café owner',
      messages: [
        'I keep reading down lists and deciding the same thing over and over.',
        'Who passed? What do we reorder? Who gets the discount?',
        'Make the sheet decide, so I can make coffee.'
      ],
      button: 'Show me how a cell decides.'
    },

    lesson: [
      { title: 'A question with two answers', text: 'IF asks a yes-or-no question and shows one of two answers.', formula: '=IF(question, if yes, if no)', example: '=IF(B7>=$B$5,"Pass","Retry")' },
      { title: 'The symbols', text: '> is more than, < is less than, >= is "this or more", <= is "this or less", = is the same, <> is not the same.' },
      { title: 'Words and numbers', text: 'Words in a formula go inside "quote marks". Numbers do not.' },
      { title: 'More than one test', text: 'AND needs every test to be true. OR needs just one. For three answers, put an IF inside an IF.', example: '=IF(B8>=$B$5,"Gold",IF(B8>=$B$6,"Silver","Bronze"))' }
    ],

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: four decisions, no clock',
      colWidths: [22, 14, 14, 18, 10],
      tasks: [
        { id: 'g1', title: 'Pass or retry', demo: 'pass', build: pass },
        { id: 'g2', title: 'Over budget?', demo: 'over', build: budget },
        { id: 'g3', title: 'A bonus', demo: 'bonus', build: bonus },
        { id: 'g4', title: 'Two things must be true', demo: 'and', build: cleared }
      ]
    },

    challenge: {
      timeLimit: 720,
      heading: 'Decide it all',
      sheetName: 'Cafe',
      sheetTitle: 'Café: let the sheet decide',
      colWidths: [22, 14, 14, 18, 10],
      tasks: [
        { id: 'c1', title: 'Free shipping', build: shipping },
        { id: 'c2', title: 'What to reorder', build: reorder },
        { id: 'c3', title: 'Who gets the discount', build: discount },
        { id: 'c4', title: 'Barista medals', build: medals }
      ]
    },

    reactions: {
      win: 'Nadia: "The sheet decides faster than I do. Coffee is on me."',
      late: 'Nadia: "All correct. I decided a few by hand while I waited."',
      fail: 'Nadia: "A couple of these decisions would cost me money."'
    }
  });
})();
