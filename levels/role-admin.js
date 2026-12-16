/* MISSION CONTENT: Excel at work, office admin. Tidy a guest list for the all-staff offsite:
   split names, find repeats, count meals, total costs and list who is coming. */
(function () {
  'use strict';

  const L = XQKit.label, I = XQKit.input;
  const FIRST = ['Ana', 'Ben', 'Carla', 'Devon', 'Elena', 'Farid', 'Grace', 'Hana', 'Ivan', 'Jada', 'Kofi', 'Lena', 'Marco', 'Nina', 'Omar', 'Priya', 'Rosa', 'Sam', 'Tariq', 'Uma'];
  const LAST = ['Adams', 'Baker', 'Chen', 'Diaz', 'Evans', 'Fischer', 'Gupta', 'Haddad', 'Ito', 'Jensen', 'Khan', 'Lopez', 'Meyer', 'Nair', 'Okafor', 'Park', 'Quinn', 'Rossi', 'Silva', 'Tran'];
  const TEAMS = ['Sales', 'Support', 'Design', 'Finance'];
  const MEALS = ['Chicken', 'Fish', 'Veggie'];
  const YES = ['Yes', 'Yes', 'yes', 'YES'];

  const people = (random, n) => {
    const first = random.shuffle(FIRST), last = random.shuffle(LAST);
    return Array.from({ length: n }, (_, i) => ({ first: first[i], last: last[i] }));
  };

  // A name the way people really type it: odd capitals and stray spaces.
  function messy(random, p) {
    const way = () => random.pick([s => s, s => s.toLowerCase(), s => s.toUpperCase()]);
    const gap = () => random.pick(['', '', ' ', '  ']);
    return gap() + way()(p.last) + gap() + ',' + random.pick([' ', ' ', '  ', '   ']) + way()(p.first) + gap();
  }

  const namePart = (head, formula, parts, text, hints) => XQKit.table({
    heads: ['Name as typed', head], reads: ['A'], lockInputs: false, format: 'number',
    rows: random => people(random, 12).map(p => [messy(random, p)]),
    formula,
    tries: r => [{ ['A' + r]: '  vance ,   ZOE ' }, { ['A' + r]: 'OCONNOR, maximilian' }],
    parts,
    text,
    hints
  });

  const firstName = namePart('First name',
    r => `PROPER(TRIM(MID(A${r},FIND(",",A${r})+1,99)))`,
    r => [['PROPER', 'Gives each word one capital letter.'], ['TRIM', 'Clears the extra spaces.'], [`MID(A${r},FIND(",",A${r})+1,99)`, 'Takes everything after the comma.']],
    () => 'The badges need first names only. The names were typed "Last, First", with messy spaces and capitals. Show each first name, neat.',
    c => ['The first name is everything after the comma.', 'FIND says where the comma is. MID takes text from there on. TRIM and PROPER tidy it.', `=PROPER(TRIM(MID(A${c.first},FIND(",",A${c.first})+1,99)))`]);

  const lastName = namePart('Last name',
    r => `PROPER(TRIM(LEFT(A${r},FIND(",",A${r})-1)))`,
    r => [['PROPER', 'Gives each word one capital letter.'], ['TRIM', 'Clears the extra spaces.'], [`LEFT(A${r},FIND(",",A${r})-1)`, 'Takes everything before the comma.']],
    () => 'The hotel books rooms by surname. Show each last name, neat, with no extra spaces and no comma.',
    c => ['The last name is everything before the comma.', 'FIND says where the comma is. LEFT takes the letters before it. TRIM and PROPER tidy it.', `=PROPER(TRIM(LEFT(A${c.first},FIND(",",A${c.first})-1)))`]);

  const repeats = XQKit.table({
    heads: ['Name on the sign-up', 'Check'], reads: ['A'], lockInputs: false, format: 'number',
    rows: random => {
      const names = people(random, 12).map(p => `${p.last}, ${p.first}`);
      return random.shuffle([...names, names[0], random.pick([names[1], names[1].toLowerCase()])]).map(n => [n]);
    },
    formula: (r, c) => `IF(COUNTIF(${c.lock('A')},A${r})>1,"Repeat","OK")`,
    parts: (r, c) => [['IF', 'Chooses between two answers.'], [`COUNTIF(${c.lock('A')},A${r})`, 'Counts how often this name is on the whole list. The $ signs keep the list still when you copy.'], ['>1', 'More than once means a repeat.'], ['"Repeat","OK"', 'The two answers.']],
    // A matching name placed far away catches a list that slides when copied.
    tries: (r, c) => [{ ['A' + r]: 'Nobody, Zed' }, { ['A' + r]: 'Twin, Toby', ['A' + (r === c.first ? c.last : c.first)]: 'Twin, Toby' }],
    text: c => `Some people signed up twice. Next to each name, show "Repeat" if it is on the list more than once, and "OK" if not.`,
    hints: c => ['Count how many times each name appears in the whole list.', `Lock the list: $A$${c.first}:$A$${c.last}. More than 1 means a repeat.`, `=IF(COUNTIF($A$${c.first}:$A$${c.last},A${c.first})>1,"Repeat","OK")`]
  });

  /* A list, then a short summary under it with one answer beside each group.
     o = { heads, styles, data(random), groups, sumHead, format?, formula(r, c), refs(r, c), tries(r, c), parts(r, c), text(c), hints(c) } */
  const summary = o => ({ top, random }) => {
    const cells = {};
    const data = o.data(random);
    const head = top + 1, first = head + 1, last = head + data.length;
    o.heads.forEach((h, i) => { cells['ABC'[i] + head] = L(h); });
    data.forEach((row, r) => row.forEach((v, i) => { cells['ABC'[i] + (first + r)] = I(v, o.styles[i]); }));
    const sumHead = last + 2, start = sumHead + 1, end = sumHead + o.groups.length;
    cells['A' + sumHead] = L(o.sumHead[0]);
    cells['B' + sumHead] = L(o.sumHead[1]);
    const c = { first, last, start, end, col: l => `${l}${first}:${l}${last}`, lock: l => `$${l}$${first}:$${l}$${last}` };
    const targets = o.groups.map((g, i) => {
      const r = start + i;
      cells['A' + r] = L(g);
      return { cell: 'B' + r, kind: 'logic', format: o.format, formula: o.formula(r, c), refs: o.refs(r, c), lock: [], tries: o.tries(r, c, g), parts: o.parts(r, c) };
    });
    return {
      cells, targets, place: `yellow cells B${start}:B${end}`,
      text: o.text(c) + ` Write one formula in B${start} and copy it down to B${end}.`,
      hints: o.hints(c)
    };
  };

  const ends = (c, l) => [l + c.first, l + c.last];

  const meals = summary({
    heads: ['Name', 'RSVP', 'Meal'], styles: ['input', 'input', 'input'],
    data: random => people(random, 16).map(p => [`${p.last}, ${p.first}`, random.pick([...YES, ...YES, 'No', 'no', 'Maybe']), random.pick(MEALS)]),
    groups: MEALS, sumHead: ['Meal', 'Plates'], format: 'number',
    formula: (r, c) => `COUNTIFS(${c.lock('C')},A${r},${c.lock('B')},"Yes")`,
    refs: (r, c) => ['A' + r, ...ends(c, 'B'), ...ends(c, 'C')],
    tries: (r, c, meal) => [{ ['C' + c.first]: meal, ['B' + c.first]: 'Yes' }, { ['C' + c.first]: meal, ['B' + c.first]: 'No' }, { ['C' + c.last]: meal, ['B' + c.last]: 'Yes' }, { ['C' + c.last]: meal, ['B' + c.last]: 'Maybe' }],
    parts: (r, c) => [['COUNTIFS', 'Counts the rows that pass every test.'], [`${c.lock('C')},A${r}`, 'Test one: the meal is the one on this row.'], [`${c.lock('B')},"Yes"`, 'Test two: the person said yes.']],
    text: () => 'The caterer needs a plate count for each meal. Count only the people who said yes.',
    hints: c => ['Two tests at once: the right meal AND a yes.', 'COUNTIFS takes a list and what to look for, then another list and what to look for.', `=COUNTIFS($C$${c.first}:$C$${c.last},A${c.start},$B$${c.first}:$B$${c.last},"Yes")`]
  });

  const costs = summary({
    heads: ['Name', 'Team', 'Cost'], styles: ['input', 'input', 'inputMoney'],
    data: random => {
      const teams = random.shuffle([...TEAMS, ...TEAMS, ...TEAMS, ...TEAMS]);
      return people(random, 16).map((p, i) => [`${p.last}, ${p.first}`, teams[i], random.int(8, 30) * 5]);
    },
    groups: TEAMS, sumHead: ['Team', 'Total cost'],
    formula: (r, c) => `SUMIFS(${c.lock('C')},${c.lock('B')},A${r})`,
    refs: (r, c) => ['A' + r, ...ends(c, 'B'), ...ends(c, 'C')],
    tries: (r, c, team) => [{ ['B' + c.first]: team, ['C' + c.first]: 9000 }, { ['B' + c.last]: team, ['C' + c.last]: 7000 }],
    parts: (r, c) => [['SUMIFS', 'Adds only the rows that match.'], [c.lock('C'), 'What to add: the costs.'], [`${c.lock('B')},A${r}`, 'Which rows: the team on this row.']],
    text: () => 'Finance bills each team for its own people. Show the total cost for each team.',
    hints: c => ['Add only the costs that belong to one team.', 'SUMIFS takes what to add, then where to look, then what to look for.', `=SUMIFS($C$${c.first}:$C$${c.last},$B$${c.first}:$B$${c.last},A${c.start})`]
  });

  const coming = ({ top, random }) => {
    const cells = {};
    const answers = random.shuffle([...YES, ...YES, 'Yes', 'No', 'no', 'No', 'Maybe', 'Maybe']);
    const data = people(random, 14).map((p, i) => [`${p.last}, ${p.first}`, answers[i]]);
    const head = top + 1, first = head + 1, last = head + data.length;
    cells['A' + head] = L('Name');
    cells['B' + head] = L('RSVP');
    data.forEach((row, r) => row.forEach((v, i) => { cells['AB'[i] + (first + r)] = I(v); }));
    const at = last + 2, cell = 'B' + at;
    cells['A' + at] = L('Coming, A to Z');
    const names = `A${first}:A${last}`, said = `B${first}:B${last}`;
    const count = data.filter(d => d[1].toLowerCase() === 'yes').length;
    return {
      cells, place: 'yellow cells from ' + cell,
      targets: [{
        cell, kind: 'logic', format: 'number', spill: [count, 1],
        formula: `SORT(FILTER(${names},${said}="Yes"))`,
        refs: [`A${first}`, `A${last}`, `B${first}`, `B${last}`], lock: [],
        tries: [{ ['B' + first]: 'No' }, { ['B' + first]: 'Yes', ['A' + first]: 'Aaron, Al' }, { ['B' + last]: 'No' }, { ['B' + last]: 'Yes', ['A' + last]: 'Zimmer, Zed' }],
        parts: [['SORT', 'Puts the result in A to Z order.'], ['FILTER', 'Keeps only the rows that pass a test.'], [names, 'What to show: the names.'], [`${said}="Yes"`, 'The test: did this person say yes?']]
      }],
      text: `Dee wants one list of everyone who said yes, in A to Z order. It must update if someone changes their answer. Write one formula in ${cell} only: Excel fills the cells under it.`,
      hints: ['First keep only the yes people. Then put them in order.', 'FILTER keeps the rows. SORT puts them A to Z. Put one inside the other.', `=SORT(FILTER(${names},${said}="Yes"))`]
    };
  };

  const list = [
    ['First names for badges', firstName], ['Last names for rooms', lastName], ['Signed up twice?', repeats],
    ['Plates to order', meals], ['Cost by team', costs], ['Who is coming', coming]
  ];

  XQKit.level({
    id: 'roleadmin', topic: 'Office admin', icon: 'sheet', title: 'The all-staff offsite',
    exams: [], objective: 'Excel at work · office admin: tidy names, find repeats, count, total and list',
    fileName: 'Offsite-guest-list', heading: 'Get the offsite organized', sheet: 'Offsite', sheetTitle: 'All-staff offsite',
    colWidths: [26, 16, 14], timeLimit: 900,
    warmTitle: 'Warm-up: six admin jobs, no clock',
    story: {
      from: 'Dee, Executive assistant',
      messages: ['The all-staff offsite is in two weeks and the sign-up list is a mess.', 'I need neat names, a meal count, team costs and a list of who is coming.'],
      button: 'Let us sort out the list.'
    },
    lesson: [
      { title: 'Cut names apart', text: 'FIND says where the comma is. LEFT takes what is before it, MID what is after. TRIM and PROPER tidy the result.', formula: '=PROPER(TRIM(LEFT(A2,FIND(",",A2)-1)))' },
      { title: 'Count and add by group', text: 'COUNTIF and COUNTIFS count the rows that match. SUMIFS adds them. Lock the lists with $ before you copy.', formula: '=COUNTIFS($C$2:$C$20,"Fish",$B$2:$B$20,"Yes")' },
      { title: 'A list that builds itself', text: 'FILTER keeps the rows that pass a test. SORT puts them in order. This needs Microsoft 365 or Excel 2021 or newer.', formula: '=SORT(FILTER(A2:A20,B2:B20="Yes"))' }
    ],
    guided: list,
    challenge: list,
    reactions: {
      win: 'Dee: "Badges, rooms, plates and costs, all done. You saved my week!"',
      late: 'Dee: "All correct, but the caterer was waiting. A bit quicker next time."',
      fail: 'Dee: "Something is off on the list. Check it before I send it."'
    }
  });

  XQKit.tour('roleadmin', {
    title: 'Guest lists', cols: [['A', 140], ['B', 90], ['C', 90]], rows: [1, 2, 3, 4],
    cells: { A1: 'Name as typed', B1: 'RSVP', C1: 'Meal', A2: '  nair,  PRIYA', B2: 'yes', C2: 'Fish', A3: 'CHEN, ben ', B3: 'No', C3: 'Veggie', A4: 'diaz , rosa', B4: 'Yes', C4: 'Fish' },
    say: [
      ['Guest lists arrive messy: odd capitals and stray spaces. Formulas can clean them.', ['A2', 'A3', 'A4']]
    ],
    practice: {
      cols: [['A', 130], ['B', 60], ['C', 70], ['D', 70], ['E', 60], ['F', 160]], rows: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      cells: { A1: 'Name', B1: 'RSVP', C1: 'Meal', D1: 'Team', E1: 'Cost', F1: 'Answer', A2: 'nair, PRIYA', B2: 'Yes', C2: 'Fish', D2: 'Sales', E2: 40, A3: 'chen, ben', B3: 'No', C3: 'Veggie', D3: 'Design', E3: 55, A4: 'diaz, rosa', B4: 'Yes', C4: 'Fish', D4: 'Sales', E4: 30, A5: 'chen, ben', B5: 'Yes', C5: 'Chicken', D5: 'Design', E5: 45 }
    },
    build: [
      ['F2', '=PROPER(TRIM(MID(A2,FIND(",",A2)+1,99)))', 'Priya', 'Find the comma, take what follows, then tidy it. Type:'],
      ['F3', '=PROPER(LEFT(A3,FIND(",",A3)-1))', 'Chen', 'LEFT takes what is before the comma. Type:'],
      ['F4', '=COUNTIF(A2:A5,A3)', 2, 'This counts how often a name appears. Two means a repeat. Type:'],
      ['F5', '=COUNTIFS(C2:C5,"Fish",B2:B5,"Yes")', 2, 'Two tests at once: fish, and a yes. Type:'],
      ['F6', '=SUMIFS(E2:E5,D2:D5,"Sales")', 70, 'This adds the cost for Sales only. Type:'],
      ['F7', '=SORT(FILTER(A2:A5,B2:B5="Yes"))', { F7: 'chen, ben', F8: 'diaz, rosa', F9: 'nair, PRIYA' }, 'Keep the yes rows, then sort them. One formula fills the list. Type:']
    ],
    tips: [
      ['Tip: lock a list with dollar signs before you copy a formula down.'],
      ['Tip: leave the cells under a list formula empty. Good luck!']
    ]
  });
})();
