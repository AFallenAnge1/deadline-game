/* MISSION CONTENT: Tables, sort and filter. All words, data and tasks live here. */
(function () {
  'use strict';

  const REGIONS = ['East', 'North', 'West'];
  const PRODUCTS = ['Chair', 'Desk', 'Lamp'];
  const REPS = ['Ana', 'Ben', 'Chloe', 'Dev', 'Elena'];

  function generate(random) {
    // Every region and product appears several times, in a jumbled order.
    const spread = list => random.shuffle(Array.from({ length: 14 }, (_, i) => list[i % list.length]));
    const regions = spread(REGIONS), products = spread(PRODUCTS);
    const amounts = random.shuffle(Array.from({ length: 180 }, (_, i) => 20 + i * 5)).slice(0, 14);
    return amounts.map((amount, i) => ({ order: 301 + i, region: regions[i], rep: random.pick(REPS), product: products[i], amount }));
  }

  const job = (top, list, fix, text, hints, steps) => ({
    cells: { ['A' + (top + 1)]: { v: text, s: 'note' } },
    targets: [{ cell: 'A' + top, list, fix }],
    place: 'Orders sheet',
    text, hints, steps
  });

  const makeTable = guided => ({ top }) => job(top, { kind: 'table' }, [['A1', 'table']],
    'On the Orders sheet, turn the list into a Table.',
    ['Click any single cell inside the list first.', 'Press Ctrl+T, then Enter.'],
    guided ? ['Open the Orders sheet at the bottom.', 'Click any cell in the list.', 'Press [[Ctrl]] + [[T]], then [[Enter]].'] : undefined);

  const twoLevels = guided => ({ top }) => job(top, { kind: 'sort', keys: [{ key: 'region' }, { key: 'amount', desc: true }] }, [['E1', 'sortDesc'], ['B1', 'sortAsc']],
    'Sort by Region from A to Z, and inside each region by Amount, largest first.',
    ['In real Excel: Data > Sort, choose Region A to Z, then Add Level and choose Amount, largest to smallest.', 'The buttons here have no Add Level: sort Amount first, then Region. The last sort wins.'],
    guided ? ['Click the little arrow on the Amount heading and pick Sort Largest to Smallest.', 'Now click the arrow on the Region heading and pick Sort A to Z.'] : undefined);

  const filter = (column, letter, header, list, guided) => ({ top, random }) => {
    const value = random.pick(list);
    return job(top, { kind: 'filter', column, value }, [[letter + '1', 'filter', value]],
      `Filter the list to show only ${header} ${value}.`,
      [`Use the little arrow on the ${header} heading.`, `Untick Select All, tick ${value}, press OK.`],
      guided ? [`Click the little arrow on the ${header} heading.`, 'Untick Select All.', `Tick ${value} and press OK.`] : undefined);
  };

  const total = guided => ({ top }) => job(top, { kind: 'total', column: 'amount' }, [['A1', 'table'], ['A1', 'total']],
    'Add a Total Row that sums the Amount. Notice it only adds the rows you can see.',
    ['The switch is on the Table Design tab, which appears when you click inside the Table.', 'Table Design > tick Total Row.'],
    guided ? ['Click any cell in the Table.', 'Open the Table Design tab.', 'Tick Total Row.'] : undefined);

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'tables',
    topic: 'Tables, sort and filter',
    icon: 'table',
    title: 'Which orders matter?',
    exams: ['MO-210'],
    objective: 'MO-210 · Create tables, sort and filter data, and add a Total Row',
    checker: 'list',
    fileName: 'Tables-Orders',
    note: 'Do all the work on the Orders sheet. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Lena, Warehouse lead',
      messages: [
        'The orders are in whatever order they arrived. The truck leaves soon.',
        'I need to see the big ones first, one area at a time, with a total at the bottom.',
        'Do not retype anything. Just make Excel rearrange it.'
      ],
      button: 'Show me how to tame a list.'
    },

    lesson: [
      { title: 'A tidy list', text: 'One row of headings, one record per row, no blank rows. Excel can then treat it as one thing.' },
      { title: 'Make it a Table', text: 'Click one cell in the list and press Ctrl+T. You get colored rows and an arrow on every heading.', formula: 'Ctrl + T' },
      { title: 'Sort', text: 'Use a heading\'s arrow. Excel moves whole rows together. Never select one column by itself and sort it.' },
      { title: 'Sort by two columns', text: 'Data > Sort opens a box. Choose the most important column first, press Add Level, then choose the next one. This is the way to do it at work and in the exam.', formula: 'Data > Sort > Add Level' },
      { title: 'Filter and total', text: 'A filter hides rows without deleting them. A Total Row adds up only what you can see.' }
    ],

    data: {
      sheetName: 'Orders',
      columns: [
        { key: 'order', header: 'Order', width: 11 },
        { key: 'region', header: 'Region', width: 12 },
        { key: 'rep', header: 'Salesperson', width: 15 },
        { key: 'product', header: 'Product', width: 12 },
        { key: 'amount', header: 'Amount', width: 13, style: 'money' }
      ],
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: four jobs on the Orders sheet, no clock',
      colWidths: [90],
      tasks: [
        { id: 'g1', title: 'Make it a Table', demo: 'table', build: makeTable(true) },
        { id: 'g2', title: 'Area by area, big ones first', demo: 'sort', build: twoLevels(true) },
        { id: 'g3', title: 'One region at a time', demo: 'filter', build: filter('region', 'B', 'Region', REGIONS, true) },
        { id: 'g4', title: 'Add it up', demo: 'total', build: total(true) }
      ]
    },

    challenge: {
      timeLimit: 360,
      heading: 'Load the truck',
      sheetName: 'Truck',
      sheetTitle: 'Truck list: four jobs on the Orders sheet',
      colWidths: [90],
      tasks: [
        { id: 'c1', title: 'Make it a Table', build: makeTable(false) },
        { id: 'c2', title: 'Area by area, big ones first', build: twoLevels(false) },
        { id: 'c3', title: 'Only this product', build: filter('product', 'D', 'Product', PRODUCTS, false) },
        { id: 'c4', title: 'The total', build: total(false) }
      ]
    },

    reactions: {
      win: 'Lena: "Big ones first, right product, total at the bottom. The truck is loading."',
      late: 'Lena: "Exactly right. The driver waited, and grumbled."',
      fail: 'Lena: "Nearly. The truck cannot leave with this part wrong."'
    }
  });
})();
