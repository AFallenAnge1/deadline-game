/* MISSION CONTENT: Excel at work, supply chain. Reorder points, order quantities, lead times and stock value. */
(function () {
  'use strict';

  const L = XQKit.label, I = XQKit.input;
  const SUPPLIERS = ['Acme Packing', 'Borealis Parts', 'Cedar Supply'];
  const skus = (random, n) => random.shuffle(Array.from({ length: 80 }, (_, i) => 'SKU-' + (101 + i))).slice(0, n);
  const items = (random, n, make) => skus(random, n).map(sku => [sku, ...make()]);

  /* 1. Reorder point */
  const point = XQKit.table({
    heads: ['SKU', 'Daily use', 'Lead days', 'Safety stock', 'Reorder point'], reads: ['B', 'C', 'D'], lockInputs: false, format: 'number',
    rows: random => items(random, 12, () => [random.int(3, 30), random.int(4, 15), random.int(2, 12) * 5]),
    formula: r => `B${r}*C${r}+D${r}`,
    parts: r => [[`B${r}*C${r}`, 'What we use while we wait for the delivery.'], [`D${r}`, 'Plus the spare we keep for surprises.']],
    tries: r => [{ ['B' + r]: 41 }, { ['C' + r]: 23 }, { ['D' + r]: 7 }],
    text: () => 'For each item, find the stock level at which we must order again. It is what we use while we wait for delivery, plus the safety stock.',
    hints: c => ['How much goes out each day, times how many days we wait.', 'Then add the safety stock.', `=B${c.first}*C${c.first}+D${c.first}`]
  });

  /* 2. Order now? Some rows sit exactly on the line. */
  const flag = XQKit.table({
    heads: ['SKU', 'On hand', 'On order', 'Reorder point', 'Order now?'], reads: ['B', 'C', 'D'], lockInputs: false,
    rows: random => {
      const kinds = random.shuffle([0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2]);
      return skus(random, 12).map((sku, i) => {
        const limit = random.int(12, 40) * 5, coming = random.pick([0, 0, 20, 40]);
        const total = kinds[i] === 0 ? limit - random.int(1, 15) : kinds[i] === 1 ? limit + random.int(1, 90) : limit;
        return [sku, Math.max(0, total - coming), Math.min(coming, total), limit];
      });
    },
    formula: r => `IF(B${r}+C${r}<=D${r},"Yes","No")`,
    parts: r => [[`B${r}+C${r}<=D${r}`, 'Is what we have, plus what is coming, at the line or below it?'], ['"Yes"', 'Then we order.'], ['"No"', 'Otherwise we wait.']],
    tries: r => [{ ['B' + r]: 50, ['C' + r]: 0, ['D' + r]: 50 }, { ['B' + r]: 51, ['C' + r]: 0, ['D' + r]: 50 }, { ['B' + r]: 10, ['C' + r]: 500, ['D' + r]: 50 }, { ['B' + r]: 10, ['C' + r]: 5, ['D' + r]: 500 }],
    text: () => 'Which items need an order today? Say Yes when the stock on hand plus the stock already on order is at or below the reorder point. Otherwise say No.',
    hints: c => ['A decision with two answers: Yes or No.', 'Add On hand and On order before you compare. "At or below" is <=.', `=IF(B${c.first}+C${c.first}<=D${c.first},"Yes","No")`]
  });

  /* 3. Order quantity: enough to cover the days asked for, in whole cases. */
  const quantity = XQKit.table({
    inputs: [['Days to cover', () => 30, 'input']],
    heads: ['SKU', 'Daily use', 'On hand', 'On order', 'Case size', 'Units to order'], reads: ['B', 'C', 'D', 'E'], format: 'number',
    rows: random => {
      const full = random.shuffle([true, true, false, false, false, false, false, false, false, false, false, false]);
      return skus(random, 12).map((sku, i) => {
        const use = random.int(4, 20), size = random.pick([6, 10, 12, 24]);
        const hand = full[i] ? use * 30 + random.int(5, 60) : random.int(0, use * 15);
        return [sku, use, hand, random.pick([0, 0, size, size * 2]), size];
      });
    },
    formula: (r, c) => `MAX(0,ROUNDUP((B${r}*${c.inputs[0].fixed}-C${r}-D${r})/E${r},0))*E${r}`,
    parts: (r, c) => [['MAX(0', 'Never order less than nothing.'], [`B${r}*${c.inputs[0].fixed}`, 'What we will use in the days to cover.'], [`-C${r}-D${r}`, 'Take away what we have and what is coming.'], [`/E${r},0`, 'Turn units into cases, then round up to a whole case.'], [`*E${r}`, 'Cases times case size gives units.']],
    tries: (r, c) => [{ [c.inputs[0].ref]: 47 }, { ['C' + r]: 0, ['D' + r]: 0 }, { ['C' + r]: 5000 }, { ['C' + r]: 1, ['D' + r]: 0, ['E' + r]: 7 }, { ['B' + r]: 33, ['C' + r]: 2, ['D' + r]: 3 }],
    text: c => `How many units should we order so that each item lasts the number of days in ${c.inputs[0].ref}? We can only buy whole cases, so round up. If we already have enough, the answer is 0.`,
    hints: c => ['First find the units short: daily use times days, take away on hand and on order.', 'Divide by the case size, round UP to a whole number (ROUNDUP), then multiply by the case size. MAX with 0 stops negative orders.', `=MAX(0,ROUNDUP((B${c.first}*${c.inputs[0].fixed}-C${c.first}-D${c.first})/E${c.first},0))*E${c.first}`]
  });

  /* 4. Real lead time in working days, from the order date to the arrival date. */
  const weekday = day => { const w = (day - 1) % 7; return w === 6 ? day + 2 : w === 0 ? day + 1 : day; };
  const lead = XQKit.table({
    heads: ['Order', 'Ordered', 'Received', 'Working days'], reads: ['B', 'C'], lockInputs: false, format: 'number',
    styles: ['input', 'inputDate', 'inputDate'],
    rows: random => Array.from({ length: 12 }, (_, i) => {
      const ordered = weekday(XQMission.excelDate(2026, 9, 1) + random.int(0, 60));
      return ['PO-' + (501 + i), ordered, weekday(ordered + random.int(6, 22))];
    }),
    formula: r => `NETWORKDAYS(B${r},C${r})`,
    parts: r => [['NETWORKDAYS', 'Counts Monday to Friday, and counts both end dates.'], [`B${r}`, 'The day we ordered.'], [`C${r}`, 'The day it arrived.']],
    tries: r => [{ ['B' + r]: 46055, ['C' + r]: 46080 }, { ['B' + r]: 46058, ['C' + r]: 46062 }],
    text: () => 'How long did each delivery really take? Count the Monday to Friday days from the order date to the arrival date. Count both of those days.',
    hints: c => ['Plain subtraction counts weekends too.', 'NETWORKDAYS(start, end) skips Saturdays and Sundays.', `=NETWORKDAYS(B${c.first},C${c.first})`]
  });

  /* 5. A list of deliveries, then the average for each supplier. */
  const average = ({ top, random }) => {
    const cells = {};
    const put = (row, values, style) => values.forEach((v, i) => { cells['ABC'[i] + row] = style ? I(v, style[i]) : L(v); });
    put(top + 1, ['Supplier', 'Working days']);
    const names = random.shuffle(Array.from({ length: 15 }, (_, i) => SUPPLIERS[i % 3]));
    const first = top + 2, last = first + names.length - 1;
    names.forEach((n, i) => put(first + i, [n, random.int(4, 18)], ['input', 'input']));
    const head = last + 2;
    put(head, ['Supplier', 'Average days']);
    const rangeA = `$A$${first}:$A$${last}`, rangeB = `$B$${first}:$B$${last}`;
    const targets = SUPPLIERS.map((name, i) => {
      const r = head + 1 + i;
      cells['A' + r] = I(name);
      return {
        cell: 'B' + r, kind: 'logic', format: 'number', formula: `AVERAGEIF(${rangeA},A${r},${rangeB})`,
        refs: [`A${first}`, `A${last}`, `B${first}`, `B${last}`, `A${r}`], lock: [],
        parts: [[rangeA, 'The supplier names, pinned with $ so they stay put.'], [`A${r}`, 'The supplier we want on this row.'], [rangeB, 'The days to average, pinned too.']],
        tries: [{ [`A${first}`]: name, [`B${first}`]: 60 }, { [`A${last}`]: name, [`B${last}`]: 70 }, { [`A${r}`]: SUPPLIERS[(i + 1) % 3] }]
      };
    });
    const r = head + 1;
    return {
      cells, targets, place: `yellow cells B${r}:B${r + 2}`,
      text: `Who is slow? Find the average working days for each supplier. Write one formula in B${r} and copy it down to B${r + 2}.`,
      hints: ['You want an average, but only for rows with that supplier.', 'AVERAGEIF(where to look, what to find, what to average). Pin both lists with $.', `=AVERAGEIF(${rangeA},A${r},${rangeB})`]
    };
  };

  /* 6. Money sitting on the shelves. */
  const value = ({ top, random }) => {
    const cells = { ['A' + (top + 1)]: L('SKU'), ['B' + (top + 1)]: L('On hand'), ['C' + (top + 1)]: L('Unit cost') };
    const first = top + 2, last = first + 13;
    skus(random, 14).forEach((sku, i) => {
      cells['A' + (first + i)] = I(sku);
      cells['B' + (first + i)] = I(random.int(5, 200));
      cells['C' + (first + i)] = I(random.int(3, 160) / 4, 'inputMoney');
    });
    cells['A' + (last + 1)] = L('Total stock value');
    const cell = 'B' + (last + 1), qty = `B${first}:B${last}`, cost = `C${first}:C${last}`;
    return {
      cells, place: 'yellow cell ' + cell,
      targets: [{
        cell, kind: 'logic', formula: `SUMPRODUCT(${qty},${cost})`, uses: ['SUMPRODUCT'],
        refs: [`B${first}`, `B${last}`, `C${first}`, `C${last}`], lock: [],
        parts: [['SUMPRODUCT', 'Multiplies the two lists row by row, then adds it all up.'], [qty, 'How many of each we hold.'], [cost, 'What one of each costs.']],
        tries: [{ [`B${first}`]: 999 }, { [`C${last}`]: 500 }]
      }],
      text: `What is all our stock worth? Each item is worth its on hand count times its unit cost. Give one total in ${cell}, with no extra column.`,
      hints: ['One function multiplies two lists row by row and adds the results.', 'It is called SUMPRODUCT. Give it both columns.', `=SUMPRODUCT(${qty},${cost})`]
    };
  };

  const list = [
    ['The order-again level', point], ['Order today?', flag], ['How much to order', quantity],
    ['How long it really took', lead], ['Speed by supplier', average], ['Money on the shelves', value]
  ];

  XQKit.level({
    id: 'rolesupply', topic: 'Supply chain', icon: 'sheet', title: 'Before the shelf is empty',
    exams: [], objective: 'Excel at work · reorder points, order quantities, lead times and stock value',
    fileName: 'Reorder-planner', heading: 'Plan the next orders', sheet: 'Stock', sheetTitle: 'The reorder planner',
    colWidths: [20, 14, 14, 15, 14, 16], timeLimit: 900,
    warmTitle: 'Warm-up: six jobs, no clock',
    story: {
      from: 'Rosa, Planner',
      messages: ['We ran out of two parts last week. Customers noticed.', 'Help me see what to order, how much, and who is slow to deliver.'],
      button: 'Show me how planners think.'
    },
    lesson: [
      { title: 'When to order', text: 'Order before the shelf is empty. The line to watch is daily use times lead days, plus a safety stock.', formula: '=B2*C2+D2' },
      { title: 'How much to order', text: 'Work out what you are short. You buy whole cases, so round up.', formula: '=ROUNDUP(A2/B2,0)*B2' },
      { title: 'Check your suppliers', text: 'Count working days from order to arrival. Then average them for each supplier.', formula: '=NETWORKDAYS(A2,B2)' }
    ],
    guided: list,
    challenge: list,
    reactions: {
      win: 'Rosa: "Orders are in and nothing runs out. Lovely work."',
      late: 'Rosa: "Right answers, but the truck had already left."',
      fail: 'Rosa: "One number is off. Check it before we order."'
    }
  });

  XQKit.tour('rolesupply', {
    title: 'Thinking like a planner', cols: [['A', 130], ['B', 100], ['C', 100], ['D', 110]], rows: [1, 2, 3, 4],
    cells: { A1: 'SKU', B1: 'Daily use', C1: 'Lead days', D1: 'Safety stock', A2: 'SKU-7', B2: '10', C2: '5', D2: '20' },
    say: [
      ['A planner orders before the shelf is empty.'],
      ['We use 10 a day and wait 5 days. That is 50 gone while we wait.', ['B2', 'C2']],
      ['Add 20 spare, and we order again at 70.', ['D2']]
    ],
    practice: {
      cols: [['A', 120], ['B', 90], ['C', 100], ['D', 100], ['E', 30], ['F', 110]], rows: [1, 2, 3, 4, 5, 6, 7],
      cells: { A1: 'Daily use', B1: 'Lead days', C1: 'Safety', D1: 'On hand', F1: 'Answer', A2: '10', B2: '5', C2: '20', D2: '40', A4: 'Ordered', B4: '2026-03-02', C4: 'Received', D4: '2026-03-13', A5: 'Supplier', B5: 'Days', C5: 'Unit cost', A6: 'Acme', B6: '8', C6: '2', A7: 'Acme', B7: '12', C7: '3' }
    },
    build: [
      ['F2', '=A2*B2+C2', 70, 'Use while waiting, plus the spare. Type:'],
      ['F3', '=IF(D2<=F2,"Yes","No")', 'Yes', 'We hold 40, below 70. Type:'],
      ['F4', '=ROUNDUP((A2*30-D2)/12,0)*12', 264, 'Cover 30 days, in cases of 12. Type:'],
      ['F5', '=NETWORKDAYS(B4,D4)', 10, 'Count the working days. Type:'],
      ['F6', '=AVERAGEIF(A6:A7,"Acme",B6:B7)', 10, 'Average the days for Acme only. Type:'],
      ['F7', '=SUMPRODUCT(B6:B7,C6:C7)', 52, 'Multiply row by row, then add. Type:']
    ],
    tips: [
      ['Tip: pin a cell with $ when every row must use it.'],
      ['Tip: round up for cases. Half a case cannot be bought. Good luck!']
    ]
  });
})();
