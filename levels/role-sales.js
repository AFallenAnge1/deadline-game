/* MISSION CONTENT: Excel at work, Sales. A sales pipeline: win chance from a stage table, weighted value,
   pipeline by rep, win rate, commission tiers and money due by a date. */
(function () {
  'use strict';

  const L = XQKit.label, I = XQKit.input;
  const REPS = ['Maya', 'Theo', 'Omar', 'Jess'];
  const FIRMS = ['Acme', 'Bluebird', 'Cedar Co', 'Delta', 'Elm Group', 'Foxglove', 'Granite', 'Harbor', 'Indigo', 'Juniper', 'Kestrel', 'Lumen', 'Meadow', 'Northwind', 'Orchard', 'Pinecrest'];
  const STAGES = ['Lead', 'Qualified', 'Proposal', 'Negotiation'];
  const CHANCES = [0.1, 0.25, 0.5, 0.75];

  const amount = random => random.int(4, 60) * 500;
  const day = (random, x) => x.excelDate(2027, 1, 1) + random.int(0, 89);
  const rows = n => Array.from({ length: n }, (_, i) => i);

  const put = (cells, row, values, styles) => values.forEach((v, i) => { cells['ABCDEF'[i] + row] = styles ? I(v, styles[i] || 'input') : L(v); });
  const target = (cell, formula, refs, parts, tries, more) => ({ cell, kind: 'logic', formula, refs, lock: [], parts, tries, ...more });
  const done = (cells, targets, text, hints) => {
    const a = targets[0].cell, b = targets[targets.length - 1].cell;
    const one = targets.length === 1;
    return {
      cells, targets, place: one ? 'yellow cell ' + a : `yellow cells ${a}:${b}`,
      text: text + (one ? ` Put your formula in ${a}.` : ` Write one formula in ${a} and copy it down to ${b}.`),
      hints
    };
  };

  // Every deal needs the chance that goes with its stage.
  const winChance = x => {
    const { top, random } = x, cells = {};
    put(cells, top + 1, ['Stage', 'Win chance']);
    STAGES.forEach((s, i) => put(cells, top + 2 + i, [s, CHANCES[i]], ['input', 'inputPct']));
    const t1 = top + 2, t4 = top + 5, head = top + 7, first = head + 1;
    put(cells, head, ['Deal', 'Rep', 'Stage', 'Amount', 'Close date', 'Win chance']);
    const n = 14, last = first + n - 1;
    const firms = random.shuffle(FIRMS), stages = random.shuffle(rows(n).map(i => STAGES[i % 4]));
    rows(n).forEach(i => put(cells, first + i, [firms[i], random.pick(REPS), stages[i], amount(random), day(random, x)], ['input', 'input', 'input', 'inputMoney', 'inputDate']));
    const table = `$A$${t1}:$B$${t4}`;
    const targets = rows(n).map(i => {
      const r = first + i;
      return target('F' + r, `VLOOKUP(C${r},${table},2,FALSE)`, ['C' + r, 'A' + t1, 'A' + t4, 'B' + t1, 'B' + t4],
        [['VLOOKUP', 'Finds a word in a table and reads across.'], [`C${r}`, 'The stage of this deal.'], [table, 'The stage table, locked so it stays put.'], ['2', 'Give back the second column.'], ['FALSE', 'Only an exact match counts.']],
        [{ ['B' + t1]: 0.11, ['B' + (t1 + 1)]: 0.26, ['B' + (t1 + 2)]: 0.51, ['B' + t4]: 0.76 }, { ['C' + r]: 'Lead' }, { ['C' + r]: 'Negotiation' }], { format: 'percent' });
    });
    return done(cells, targets, `The table in A${top + 1}:B${t4} gives the win chance for each stage. Show the win chance next to every deal.`,
      ['Look the stage up in the small table. Lock the table with F4 before you copy.', `=VLOOKUP(C${first},${table},2,FALSE)`]);
  };

  // Amount times chance, deal by deal.
  const weighted = ({ top, random }) => {
    const cells = {}, head = top + 1, first = head + 1, n = 12;
    put(cells, head, ['Deal', 'Amount', 'Win chance', 'Weighted value']);
    const firms = random.shuffle(FIRMS);
    rows(n).forEach(i => put(cells, first + i, [firms[i], amount(random), random.pick(CHANCES)], ['input', 'inputMoney', 'inputPct']));
    const targets = rows(n).map(i => {
      const r = first + i;
      return target('D' + r, `B${r}*C${r}`, ['B' + r, 'C' + r], [[`B${r}`, 'The amount of this deal.'], [`*C${r}`, 'Times its chance of winning.']],
        [{ ['B' + r]: 1234 }, { ['C' + r]: 0.33 }]);
    });
    return done(cells, targets, 'A big deal that will probably fail is worth less than it looks. Show what each deal is really worth: its amount, scaled by its chance of winning.',
      ['A 50% chance means the deal counts for half.', `=B${first}*C${first}`]);
  };

  // Weighted money for each rep.
  const byRep = ({ top, random }) => {
    const cells = {}, sumHead = top + 1, sumFirst = sumHead + 1;
    put(cells, sumHead, ['Rep', 'Weighted pipeline']);
    REPS.forEach((rep, i) => { cells['A' + (sumFirst + i)] = I(rep, 'input'); });
    const head = sumFirst + REPS.length + 1, first = head + 1, n = 16, last = first + n - 1;
    put(cells, head, ['Rep', 'Amount', 'Win chance']);
    const who = random.shuffle(rows(n).map(i => REPS[i % 4]));
    rows(n).forEach(i => put(cells, first + i, [who[i], amount(random), random.pick(CHANCES)], ['input', 'inputMoney', 'inputPct']));
    const a = `$A$${first}:$A$${last}`, b = `$B$${first}:$B$${last}`, c = `$C$${first}:$C$${last}`;
    const targets = REPS.map((_, i) => {
      const r = sumFirst + i;
      return target('B' + r, `SUMPRODUCT((${a}=A${r})*${b}*${c})`, ['A' + r, 'A' + first, 'A' + last, 'B' + first, 'B' + last, 'C' + first, 'C' + last],
        [['SUMPRODUCT', 'Multiplies row by row, then adds it all.'], [`(${a}=A${r})`, 'Counts 1 for this rep and 0 for everyone else.'], [b, 'The amounts.'], [c, 'The chances.']],
        [{ ['A' + first]: REPS[i], ['B' + first]: 90000, ['C' + first]: 0.75 }, { ['A' + last]: REPS[i], ['B' + last]: 70000, ['C' + last]: 0.5 }, { ['A' + first]: 'Nobody' }]);
    });
    return done(cells, targets, `Luis wants one number per rep. For each rep, add up every one of their deals in A${head}:C${last}, each scaled by its chance of winning.`,
      ['For each row: is it this rep, times the amount, times the chance. Then add all rows.', 'SUMPRODUCT does that in one go. Lock the list with F4.', `=SUMPRODUCT((${a}=A${sumFirst})*${b}*${c})`]);
  };

  // Won out of the deals that are finished.
  const winRate = ({ top, random }) => {
    const cells = {}, head = top + 1, first = head + 1, n = random.int(18, 24), last = first + n - 1;
    put(cells, head, ['Deal', 'Result']);
    const won = random.int(4, 8), lost = random.int(5, 8);
    const results = random.shuffle(rows(n).map(i => i < won ? 'Won' : i < won + lost ? 'Lost' : 'Open'));
    rows(n).forEach(i => put(cells, first + i, [FIRMS[i % FIRMS.length] + ' ' + (101 + i), results[i]], []));
    const ans = last + 1, range = `B${first}:B${last}`;
    cells['A' + ans] = L('Win rate');
    const t = target('B' + ans, `COUNTIF(${range},"Won")/(COUNTIF(${range},"Won")+COUNTIF(${range},"Lost"))`, ['B' + first, 'B' + last],
      [[`COUNTIF(${range},"Won")`, 'How many deals were won.'], [`/(COUNTIF(${range},"Won")`, 'Divided by the finished deals: the won ones...'], [`+COUNTIF(${range},"Lost"))`, '...plus the lost ones. Open deals stay out.']],
      [{ ['B' + first]: 'Won' }, { ['B' + first]: 'Lost' }, { ['B' + last]: 'Won' }, { ['B' + last]: 'Lost' }], { format: 'percent' });
    return done(cells, [t], 'What share of finished deals did we win? A finished deal says Won or Lost. Open deals do not count yet.',
      ['Count the Won deals. Divide by Won plus Lost.', `=${t.formula}`]);
  };

  // The rate depends on how much the rep sold.
  const commission = ({ top, random }) => {
    const cells = {};
    const steps = [0, random.pick([20000, 25000]), random.pick([50000, 60000]), random.pick([90000, 100000])];
    const rates = [0.02, 0.04, 0.06, 0.09];
    put(cells, top + 1, ['Sales from', 'Rate']);
    steps.forEach((s, i) => put(cells, top + 2 + i, [s, rates[i]], ['inputMoney', 'inputPct']));
    const t1 = top + 2, t4 = top + 5, head = top + 7, first = head + 1, n = 12;
    put(cells, head, ['Rep', 'Sales', 'Commission']);
    const names = random.shuffle(['Maya', 'Theo', 'Omar', 'Jess', 'Ravi', 'Nina', 'Cole', 'Sana', 'Ivan', 'Lucia', 'Pete', 'Yuki']);
    const sales = random.shuffle([random.int(5, 19) * 1000, steps[1], random.int(27, 48) * 1000, steps[2], random.int(62, 88) * 1000, steps[3],
      random.int(5, 19) * 1000, random.int(27, 48) * 1000, random.int(62, 88) * 1000, random.int(101, 140) * 1000, random.int(27, 48) * 1000, random.int(101, 140) * 1000]);
    rows(n).forEach(i => put(cells, first + i, [names[i], sales[i]], ['input', 'inputMoney']));
    const table = `$A$${t1}:$B$${t4}`;
    const targets = rows(n).map(i => {
      const r = first + i;
      return target('C' + r, `B${r}*VLOOKUP(B${r},${table},2,TRUE)`, ['B' + r, 'A' + (t1 + 1), 'A' + t4, 'B' + t1, 'B' + t4],
        [[`B${r}`, 'The sales of this rep.'], ['*VLOOKUP', 'Times a rate found in the table.'], [`B${r}`, 'Look up the sales figure.'], [table, 'The tier table, locked.'], ['2', 'Take the rate.'], ['TRUE', 'TRUE takes the tier you have reached.']],
        [{ ['B' + t1]: 0.01, ['B' + (t1 + 1)]: 0.05, ['B' + (t1 + 2)]: 0.07, ['B' + t4]: 0.11 }, { ['B' + r]: steps[3] }, { ['B' + r]: steps[1] - 1 },
          { ['A' + (t1 + 1)]: 3000, ['A' + (t1 + 2)]: 4000, ['A' + t4]: 200000 }]);
    });
    return done(cells, targets, `Pay day. The table in A${top + 1}:B${t4} shows the rate each sales level earns. A rep gets one rate, for the highest level reached, on all of their sales. Work out each commission.`,
      ['First find the rate for the sales, then multiply.', 'A lookup with TRUE at the end finds the level you have reached.', `=B${first}*VLOOKUP(B${first},${table},2,TRUE)`]);
  };

  // Money that could land by a date, leaving out lost deals.
  const dueBy = x => {
    const { top, random } = x, cells = {};
    const cut = x.excelDate(2027, 2, random.pick([1, 15, 28]));
    cells['A' + (top + 1)] = L('Close by');
    cells['B' + (top + 1)] = I(cut, 'inputDate');
    const head = top + 2, first = head + 1, n = 15, last = first + n - 1, limit = 'B' + (top + 1);
    put(cells, head, ['Deal', 'Stage', 'Amount', 'Close date']);
    const firms = random.shuffle(FIRMS);
    const stages = random.shuffle(rows(n).map(i => i < 4 ? 'Lost' : STAGES[i % 4]));
    const dates = rows(n).map(() => day(random, x));
    // At least one deal lands exactly on the date, one lost deal before it, and one deal after it.
    const open = stages.findIndex(s => s !== 'Lost'), lost = stages.indexOf('Lost');
    dates[open] = cut;
    dates[lost] = cut - 7;
    dates[stages.findIndex((s, i) => s !== 'Lost' && i !== open)] = cut + 9;
    rows(n).forEach(i => put(cells, first + i, [firms[i], stages[i], amount(random), dates[i]], ['input', 'input', 'inputMoney', 'inputDate']));
    const ans = last + 1;
    cells['A' + ans] = L('Money due by then');
    const s = `B${first}:B${last}`, m = `C${first}:C${last}`, d = `D${first}:D${last}`;
    const t = target('B' + ans, `SUMIFS(${m},${d},"<="&${limit},${s},"<>Lost")`, [limit, 'B' + first, 'B' + last, 'C' + first, 'C' + last, 'D' + first, 'D' + last],
      [['SUMIFS', 'Adds only the rows that pass every test.'], [m, 'The amounts to add.'], [`${d},"<="&${limit}`, 'Test one: closes on or before the date.'], [`${s},"<>Lost"`, 'Test two: the deal is not lost.']],
      [{ [limit]: cut + 45 }, { [limit]: cut - 20 }, { ['B' + first]: 'Lead', ['C' + first]: 500000, ['D' + first]: cut }, { ['B' + last]: 'Lead', ['C' + last]: 700000, ['D' + last]: cut },
        { ['B' + first]: 'Lost', ['C' + first]: 500000, ['D' + first]: cut }]);
    return done(cells, [t], `Finance asks what could come in by the date in ${limit}. Add up the deals that close on or before it. Leave out the Lost ones.`,
      ['Add the amounts that pass two tests: the date, and not Lost.', `=${t.formula}`]);
  };

  const list = [
    ['Chance of winning', winChance], ['What each deal is worth', weighted], ['Pipeline for each rep', byRep],
    ['How often we win', winRate], ['Commission pay', commission], ['Money due soon', dueBy]
  ];

  XQKit.level({
    id: 'rolesales', topic: 'Sales', icon: 'money', title: 'Pipeline call',
    exams: [], objective: 'Excel at work · Sales: stage chances, weighted pipeline, win rate, commission and close dates',
    fileName: 'Pipeline-call', heading: 'Get ready for the pipeline call', sheet: 'Pipeline', sheetTitle: 'Sales pipeline',
    colWidths: [18, 18, 14, 14, 14, 14], timeLimit: 840,
    warmTitle: 'Warm-up: six jobs, no clock',
    story: {
      from: 'Luis, Sales manager',
      messages: ['The pipeline call is in an hour.', 'I need to know what our deals are really worth, who is carrying them, and what we owe in commission.', 'Guesses will not do. Make the sheet work it out.'],
      button: 'Open the pipeline.'
    },
    lesson: [
      { title: 'A pipeline is a list of maybes', text: 'Each deal has a stage, and each stage has a chance of winning. Look the chance up in a small table. Lock the table with F4.', formula: '=VLOOKUP(C2,$F$2:$G$5,2,FALSE)' },
      { title: 'Weighted value', text: 'Amount times chance shows what a deal is really worth today. Add these up for one person to get their weighted pipeline.', formula: '=SUMPRODUCT((B2:B9="Maya")*C2:C9*D2:D9)' },
      { title: 'Rates, tiers and dates', text: 'Win rate is won deals over finished deals. For tiers, a lookup ending in TRUE finds the level you reached. To add up by date, test the date with <=.', formula: '=SUMIFS(C2:C9,D2:D9,"<="&G1)' }
    ],
    guided: list,
    challenge: list,
    reactions: {
      win: 'Luis: "Every number held up on the call. Nice work."',
      late: 'Luis: "Right numbers, but the call had already started."',
      fail: 'Luis: "One number is off. Check which cells you pointed at."'
    }
  });

  XQKit.tour('rolesales', {
    title: 'What a pipeline is', cols: [['A', 110], ['B', 100], ['C', 110]], rows: [1, 2, 3],
    cells: { A1: 'Deal', B1: 'Amount', C1: 'Win chance', A2: 'Acme', B2: 1000, C2: '50%', A3: 'Delta', B3: 4000, C3: '25%' },
    say: [
      ['A pipeline is the list of deals we hope to win.', ['A2', 'A3']],
      ['Delta is bigger, but less likely. So we weigh each amount by its chance.', ['B3', 'C3']]
    ],
    practice: {
      cols: [['A', 80], ['B', 90], ['C', 80], ['D', 90], ['E', 200], ['F', 90], ['G', 60]], rows: [1, 2, 3, 4, 5, 6, 7],
      cells: { A1: 'Stage', B1: 'Amount', C1: 'Rep', D1: 'Result', E1: 'Answer', F1: 'Stage', G1: 'Chance', A2: 'Proposal', B2: 1000, C2: 'Maya', D2: 'Won', F2: 'Lead', G2: 0.1, A3: 'Lead', B3: 4000, C3: 'Theo', D3: 'Lost', F3: 'Proposal', G3: 0.5, A4: 'Proposal', B4: 2000, C4: 'Maya', D4: 'Won', A5: 'Lead', B5: 3000, C5: 'Theo', D5: 'Open' }
    },
    build: [
      ['E2', '=VLOOKUP(A2,$F$2:$G$3,2,FALSE)', 0.5, 'This finds the stage in the small table and gives its chance. Type:'],
      ['E3', '=B2*E2', 500, 'Amount times chance is the weighted value. Type:'],
      ['E4', '=SUMPRODUCT((C2:C5="Maya")*B2:B5)', 3000, 'This adds only the rows for one rep. Type:'],
      ['E5', '=COUNTIF(D2:D5,"Won")/(COUNTIF(D2:D5,"Won")+COUNTIF(D2:D5,"Lost"))', 0.67, 'Won, over won plus lost, is the win rate. Type:'],
      ['E6', '=IF(B3>=3000,B3*0.05,B3*0.02)', 200, 'Commission is sales times a rate. Bigger sales earn a bigger rate. Type:'],
      ['E7', '=SUMIFS(B2:B5,D2:D5,"<>Lost")', 6000, 'This adds every deal that is not lost. Type:']
    ],
    tips: [['Tip: lock a lookup table with [[F4]] before you copy the formula down. Good luck!']]
  });
})();
