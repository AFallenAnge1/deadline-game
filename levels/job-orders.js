/*
 * REAL JOB: the quarter's orders. A messy list, a plain request from a boss, and no function named.
 * Any method passes: the checker looks only at the answers, and that each one is worked out by a formula.
 * js/jobs.js has the screen.
 */
(function () {
  'use strict';

  const REGIONS = ['North', 'South', 'East', 'West'];
  const PRODUCTS = [['Desk', 120], ['Chair', 45], ['Lamp', 18.5], ['Shelf', 32.25], ['Monitor', 150], ['Keyboard', 27.75]];
  // The same region, the way different people type it.
  const SLOPPY = [r => r.toLowerCase(), r => r.toUpperCase(), r => r + ' ', r => ' ' + r, r => r.toLowerCase() + ' '];
  const COUNT = 40;

  const cents = n => Math.round(n * 100) / 100;
  const sum = list => cents(list.reduce((s, r) => s + r.units * r.price, 0));
  const tidy = text => text.trim().toLowerCase();
  const paid = o => o.status === 'Paid';

  function orders(random) {
    // Every region gets ten orders: one cancelled and three typed carelessly, so neither can be ignored.
    const list = random.shuffle(REGIONS.flatMap(region => Array.from({ length: COUNT / 4 }, (_, i) => {
      const [product, price] = random.pick(PRODUCTS);
      return {
        region, product, price,
        typed: i >= 1 && i <= 3 ? random.pick(SLOPPY)(region) : region,
        units: random.int(1, 12),
        status: i === 0 ? 'Cancelled' : 'Paid'
      };
    })));
    list.forEach((o, i) => { o.id = 'A-' + (1001 + i); });
    return list;
  }

  const totals = list => Object.fromEntries(REGIONS.map(r => [r, sum(list.filter(o => o.region === r && paid(o)))]));

  function make(seed) {
    const random = XQMission.rng(seed);
    let list, by, ranked;
    // No two regions may tie, or "best region" would have two answers.
    do {
      list = orders(random);
      by = totals(list);
      ranked = Object.values(by).sort((a, b) => b - a);
    } while (new Set(ranked).size < 4 || ranked[1] - ranked[2] < 20);
    const target = Math.round((ranked[1] + ranked[2]) / 20) * 10;
    const asked = random.pick(list.filter(paid));

    const label = v => ({ v, s: 'label' });
    const cells = {
      A1: { v: 'Quarterly sales report', s: 'title' },
      A2: { v: 'Fill the yellow cells from the Orders sheet. Use any method you like. Cancelled orders don\'t count. Save (Ctrl+S), then upload in the game.', s: 'note' },
      A4: label('Total revenue'), B4: { s: 'answer' },
      A6: label('Region'), B6: label('Revenue'), C6: label('Hit target?'),
      A12: label('Target for each region'), B12: { v: target, s: 'inputMoney' },
      A13: label('Best region'), B13: { s: 'answerNumber' },
      A15: label('Order to check'), B15: { v: asked.id, s: 'input' },
      A16: label('What it brought in'), B16: { s: 'answer' }
    };
    const want = { B4: sum(list.filter(paid)), B13: REGIONS.find(r => by[r] === ranked[0]), B16: cents(asked.units * asked.price) };
    REGIONS.forEach((region, i) => {
      const row = 7 + i;
      cells['A' + row] = label(region);
      cells['B' + row] = { s: 'answer' };
      cells['C' + row] = { s: 'answerNumber' };
      want['B' + row] = by[region];
      want['C' + row] = by[region] >= target ? 'Yes' : 'No';
    });

    const columns = [['Order', 'id', 10, 'plain'], ['Region', 'typed', 12, 'plain'], ['Product', 'product', 12, 'plain'],
      ['Units', 'units', 8, 'plain'], ['Unit price', 'price', 12, 'money'], ['Status', 'status', 12, 'plain']];
    const dataCells = {};
    columns.forEach(([header, key, , style], i) => {
      const L = XQFormula.numToCol(i + 1);
      dataCells[L + 1] = { v: header, s: 'header' };
      list.forEach((o, n) => { dataCells[L + (n + 2)] = { v: o[key], s: style }; });
    });

    return {
      list, want, cells,
      sheets: [
        { name: 'Report', cols: [26, 16, 14], cells },
        { name: 'Orders', cols: columns.map(c => c[2]), cells: dataCells, freezeRow: true }
      ]
    };
  }

  /* One line of the boss's request each. `cells` are graded; `hints` cost the "on your own" mark. */
  const tasks = [
    {
      title: 'Total revenue', cells: ['B4'],
      text: 'What did we really take in this quarter? Put it in B4.',
      hints: ['The list has units and a price, but no revenue. That is the first thing to work out.', 'Add a column to the Orders sheet for what each order brought in, then total only the orders that count.']
    },
    {
      title: 'Revenue by region', cells: ['B7', 'B8', 'B9', 'B10'],
      text: 'Split it by region, in B7 to B10. I don\'t trust how people typed the regions.',
      hints: ['Look closely down the Region column. Some entries only look the same.', 'Make a clean copy of the Region column first, then total by the clean one.']
    },
    {
      title: 'Hit or miss', cells: ['C7', 'C8', 'C9', 'C10'],
      text: 'Each region had the target in B12. In C7 to C10, say Yes if it got there and No if it didn\'t.',
      hints: ['Let each cell decide for itself by comparing two numbers.', 'Compare the region\'s revenue with B12, and keep B12 fixed when you copy down.']
    },
    {
      title: 'Best region', cells: ['B13'],
      text: 'Which region did best? B13 should still be right if the numbers change.',
      hints: ['First find the biggest number, then the name beside it.', 'Look up the largest revenue in B7:B10 and give back the region next to it.']
    },
    {
      title: 'One order', cells: ['B16'],
      text: 'A customer is asking about the order number in B15. What did it bring in? Don\'t just scroll and type it.',
      hints: ['Have Excel find the order for you.', 'Search the Order column for B15 and give back that order\'s revenue.']
    }
  ];

  // A nudge for a wrong answer, when it matches a common slip. None of them names a function.
  function nudge(made, ref, got) {
    const region = ref[0] === 'B' && made.cells['A' + ref.slice(1)] && REGIONS.includes(made.cells['A' + ref.slice(1)].v) ? made.cells['A' + ref.slice(1)].v : null;
    const near = v => typeof got === 'number' && Math.abs(got - v) < 0.01;
    if (ref === 'B4' && near(sum(made.list))) return 'Cancelled orders are being counted.';
    if (region && near(sum(made.list.filter(o => o.region === region)))) return 'Cancelled orders are being counted.';
    if (region && near(sum(made.list.filter(o => paid(o) && o.typed.toLowerCase() === region.toLowerCase())))) return 'Some orders for this region are being missed. Look closely at how it is typed.';
    if (ref === 'B4' && near(made.list.filter(paid).reduce((s, o) => s + o.units, 0))) return 'That is how many items were sold, not the money.';
    return 'That is not the right answer yet.';
  }

  // cells: the uploaded Report sheet as { ref: { v, f } }. Returns one result per task.
  function check(made, cells) {
    return tasks.map(task => {
      const issues = [];
      for (const ref of task.cells) {
        const cell = cells[ref], want = made.want[ref];
        const got = cell && cell.v;
        const right = typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) < 0.01 : tidy(String(got ?? '')) === tidy(want);
        if (!cell || (got === undefined && cell.f === undefined) || got === '') issues.push({ ref, text: 'Still empty.' });
        // A typed answer would not change with the orders.
        else if (cell.f === undefined || !/[A-Za-z]\$?\d|\[|:/.test(cell.f)) issues.push({ ref, text: 'This needs a formula that uses cells, not a typed answer.' });
        else if (!right) issues.push({ ref, text: nudge(made, ref, got) });
      }
      return { ok: !issues.length, issues };
    });
  }

  window.XQ_JOBS = window.XQ_JOBS || [];
  window.XQ_JOBS.push({
    id: 'orders', track: 'learn', topic: 'Real job', title: 'The quarter\'s orders', fileName: 'RealJob-Orders',
    from: 'Dana, Sales Manager',
    messages: [
      'I need the quarter\'s numbers for this afternoon\'s meeting.',
      'Everything is on the Orders sheet. It was typed by four different people, so expect a mess.',
      'Fill in the report sheet. How you get there is up to you.'
    ],
    done: 'Dana: "These hold up. I\'m taking them straight into the meeting."',
    make, tasks, check
  });
})();
