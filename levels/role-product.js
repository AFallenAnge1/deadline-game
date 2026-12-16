/* MISSION CONTENT: Excel at work, Product management. Which features to build next: requests per feature,
   RICE scores, the top feature, a ranked list, running effort and what fits this quarter. */
(function () {
  'use strict';

  const L = XQKit.label, I = XQKit.input;
  const FEATURES = ['Dark mode', 'Offline sync', 'CSV export', 'Single sign-on', 'Mobile app', 'Search filters', 'Email alerts', 'Audit log', 'Team folders', 'Bulk edit', 'Calendar link', 'Custom reports', 'Comments', 'Two-step login', 'Templates', 'Public API'];
  const TEAMS = ['Web', 'Mobile', 'Platform'];
  const CUSTOMERS = ['Acme', 'Bluebird', 'Cedar Co', 'Delta', 'Elm Group', 'Foxglove', 'Granite', 'Harbor', 'Indigo', 'Juniper', 'Kestrel', 'Lumen', 'Meadow', 'Northwind', 'Orchard', 'Pinecrest'];
  const rows = n => Array.from({ length: n }, (_, i) => i);
  const put = (cells, row, values, styles) => values.forEach((v, i) => { cells['ABCDEFG'[i] + row] = styles ? I(v, styles[i] || 'input') : L(v); });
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
  // Scores that never tie, so there is only one right order.
  const scores = (random, n) => random.shuffle(rows(60).map(i => 40 + i * 15)).slice(0, n);

  const requests = ({ top, random }) => {
    const cells = {}, sumHead = top + 1, sumFirst = sumHead + 1;
    const features = random.shuffle(FEATURES).slice(0, 5);
    put(cells, sumHead, ['Feature', 'Requests']);
    features.forEach((f, i) => { cells['A' + (sumFirst + i)] = I(f, 'input'); });
    const head = sumFirst + 6, first = head + 1, n = random.int(20, 28), last = first + n - 1;
    put(cells, head, ['Customer', 'Asked for']);
    rows(n).forEach(i => put(cells, first + i, [random.pick(CUSTOMERS), i < 5 ? features[i] : random.pick(features)], []));
    const list = `$B$${first}:$B$${last}`;
    const targets = features.map((_, i) => {
      const r = sumFirst + i;
      return target('B' + r, `COUNTIF(${list},A${r})`, ['A' + r, 'B' + first, 'B' + last],
        [['COUNTIF', 'Counts the boxes that match.'], [list, 'Every request, locked so it stays put.'], [`A${r}`, 'The feature to count.']],
        [{ ['B' + first]: features[i] }, { ['B' + last]: features[i] }, { ['B' + first]: 'Other', ['B' + last]: 'Other' }], { format: 'number' });
    });
    return done(cells, targets, `The feedback list starts in A${head}. Noor wants to know how many times each feature was asked for.`,
      ['Count the matches in the feedback list. Lock the list with F4.', `=COUNTIF(${list},A${sumFirst})`]);
  };

  const rice = ({ top, random }) => {
    const cells = {}, head = top + 1, first = head + 1, n = 14;
    put(cells, head, ['Feature', 'Reach', 'Impact', 'Confidence', 'Effort', 'Team', 'Score']);
    const names = random.shuffle(FEATURES);
    rows(n).forEach(i => put(cells, first + i, [names[i], random.int(2, 80) * 50, random.pick([0.5, 1, 2, 3]), random.pick([0.5, 0.8, 1]), random.int(1, 10), random.pick(TEAMS)],
      ['input', 'input', 'input', 'inputPct', 'input', 'input']));
    const targets = rows(n).map(i => {
      const r = first + i;
      return target('G' + r, `B${r}*C${r}*D${r}/E${r}`, ['B' + r, 'C' + r, 'D' + r, 'E' + r],
        [[`B${r}`, 'Reach: how many people.'], [`*C${r}`, 'Times impact.'], [`*D${r}`, 'Times confidence.'], [`/E${r}`, 'Divided by effort.']],
        [{ ['B' + r]: 5000 }, { ['C' + r]: 5 }, { ['D' + r]: 0.3 }, { ['E' + r]: 17 }], { format: 'number' });
    });
    return done(cells, targets, 'Noor scores every idea the same way. Multiply reach by impact by confidence. Then divide by effort. Score each feature.',
      ['More people and more impact raise the score. More effort lowers it.', `=B${first}*C${first}*D${first}/E${first}`]);
  };

  // A list of features with their scores, for the tasks that rank them.
  const scored = (cells, random, head, n) => {
    put(cells, head, ['Feature', 'Score']);
    const names = random.shuffle(FEATURES), values = scores(random, n), first = head + 1;
    rows(n).forEach(i => put(cells, first + i, [names[i], values[i]], []));
    const last = first + n - 1;
    return { first, last, a: `A${first}:A${last}`, b: `B${first}:B${last}`, ends: ['A' + first, 'A' + last, 'B' + first, 'B' + last] };
  };

  const winner = ({ top, random }) => {
    const cells = {}, s = scored(cells, random, top + 1, random.int(12, 14)), ans = s.last + 1;
    cells['A' + ans] = L('Top feature');
    const t = target('B' + ans, `INDEX(${s.a},MATCH(MAX(${s.b}),${s.b},0))`, s.ends,
      [['INDEX', 'Picks a name from the list.'], [s.a, 'The names.'], ['MATCH', 'Finds the place of a value.'], [`MAX(${s.b})`, 'The biggest score.'], [s.b, 'Where to look for it.'], ['0', 'Exact match.']],
      [{ ['B' + s.first]: 99999 }, { ['B' + s.last]: 99999 }, { ['A' + s.first]: 'Zed', ['B' + s.first]: 99999 }]);
    return done(cells, [t], 'Which one feature has the highest score? Show its name, not its number.',
      ['First find the biggest score. Then find the name on that row.', `=${t.formula}`]);
  };

  const ranked = ({ top, random }) => {
    const cells = {}, n = 12, s = scored(cells, random, top + 1, n), ans = s.last + 1;
    cells['A' + ans] = L('Ranked, best first');
    const t = target('B' + ans, `SORTBY(${s.a},${s.b},-1)`, s.ends,
      [['SORTBY', 'Sorts one list by another.'], [s.a, 'What to show: the names.'], [s.b, 'What to sort by: the scores.'], ['-1', '-1 means biggest first.']],
      [{ ['B' + s.first]: 99999 }, { ['B' + s.last]: 99999 }, { ['B' + s.first]: 1 }], { spill: [n, 1], format: 'number' });
    return {
      cells, targets: [t], place: 'yellow cells from B' + ans,
      text: `Noor wants the roadmap in order: every feature name, best score at the top. It must re-order itself when a score changes. Write one formula in B${ans} only: Excel fills the cells under it.`,
      hints: ['One formula can sort the names by the scores. -1 puts the biggest first.', `=SORTBY(${s.a},${s.b},-1)`]
    };
  };

  const running = ({ top, random }) => {
    const cells = {}, head = top + 1, first = head + 1, n = 12;
    put(cells, head, ['Feature', 'Effort (weeks)', 'Total so far']);
    const names = random.shuffle(FEATURES);
    rows(n).forEach(i => put(cells, first + i, [names[i], random.int(1, 8)], []));
    const targets = rows(n).map(i => {
      const r = first + i, range = `$B$${first}:B${r}`;
      return target('C' + r, `SUM(${range})`, ['B' + first, 'B' + r],
        [['SUM', 'Adds a range.'], [`$B$${first}`, 'The start, locked.'], [`:B${r}`, 'The end, which moves down as you copy.']],
        [{ ['B' + first]: 50 }, { ['B' + r]: 33 }], { format: 'number' });
    });
    return done(cells, targets, 'The features are in build order. Next to each one, show the effort used so far: its own weeks plus all the weeks above it.',
      ['Add from the first row down to this row. Lock only the first cell.', `=SUM($B$${first}:B${first})`]);
  };

  const fits = ({ top, random }) => {
    const cells = {}, head = top + 2, first = head + 1, n = 12, limit = 'B' + (top + 1), fixed = `$B$${top + 1}`;
    const efforts = rows(n).map(() => random.int(1, 6));
    const totals = efforts.map((_, i) => efforts.slice(0, i + 1).reduce((a, b) => a + b, 0));
    // The capacity is exactly one of the totals, so "up to and including" matters.
    const cap = totals[random.int(4, 7)];
    cells['A' + (top + 1)] = L('Weeks we have');
    cells[limit] = I(cap, 'input');
    put(cells, head, ['Feature', 'Total so far', 'Fits?']);
    const names = random.shuffle(FEATURES);
    rows(n).forEach(i => put(cells, first + i, [names[i], totals[i]], []));
    const targets = rows(n).map(i => {
      const r = first + i;
      return target('C' + r, `IF(B${r}<=${fixed},"Yes","No")`, ['B' + r, limit],
        [['IF', 'Makes a choice.'], [`B${r}<=${fixed}`, 'Is the total within the weeks we have?'], ['"Yes"', 'If so, say Yes.'], ['"No"', 'If not, say No.']],
        [{ [limit]: 0 }, { [limit]: 500 }, { [limit]: totals[i] }, { [limit]: totals[i] - 1 }], { lock: [limit] });
    });
    return done(cells, targets, `We have the number of weeks in ${limit} this quarter. Next to each feature, say Yes if its total still fits, or No if it does not. Using every week is fine.`,
      ['Test if the total is less than or equal to the weeks. Lock that cell with F4.', `=IF(B${first}<=${fixed},"Yes","No")`]);
  };

  const list = [
    ['Who asked for what', requests], ['Score every idea', rice], ['The top idea', winner],
    ['The roadmap in order', ranked], ['Weeks used so far', running], ['Does it fit?', fits]
  ];

  XQKit.level({
    id: 'roleproduct', topic: 'Product management', icon: 'branch', title: 'What ships next',
    exams: [], objective: 'Excel at work · Product: request counts, RICE scores, ranking, running totals and capacity',
    fileName: 'What-ships-next', heading: 'Plan the quarter', sheet: 'Roadmap', sheetTitle: 'What ships next',
    colWidths: [20, 16, 14, 14, 12, 12, 12], timeLimit: 840,
    warmTitle: 'Warm-up: six jobs, no clock',
    story: {
      from: 'Noor, Head of product',
      messages: ['Everyone has a favourite feature. I want facts.', 'Show me what people ask for, what scores best, and what fits this quarter.', 'We decide on Friday.'],
      button: 'Open the roadmap.'
    },
    lesson: [
      { title: 'Count the requests', text: 'COUNTIF counts how often a word shows up in a list. Lock the list with F4 before you copy.', formula: '=COUNTIF($B$2:$B$30,A2)' },
      { title: 'A RICE score', text: 'Reach times Impact times Confidence, divided by Effort. A high score means lots of value for little work.', formula: '=B2*C2*D2/E2' },
      { title: 'Rank and plan', text: 'MAX finds the best score, and INDEX with MATCH finds its name. SORTBY ranks a whole list (Microsoft 365 or Excel 2021). A SUM with a locked start gives a running total.', formula: '=SUM($B$2:B2)' }
    ],
    guided: list,
    challenge: list,
    reactions: {
      win: 'Noor: "Clear, ranked and it fits. We have a plan."',
      late: 'Noor: "Good plan, but the meeting started without it."',
      fail: 'Noor: "One part is off. Check which cells you pointed at."'
    }
  });

  XQKit.tour('roleproduct', {
    title: 'How teams pick features', cols: [['A', 120], ['B', 80], ['C', 80]], rows: [1, 2, 3],
    cells: { A1: 'Feature', B1: 'Value', C1: 'Effort', A2: 'Dark mode', B2: 900, C2: 9, A3: 'CSV export', B3: 600, C3: 2 },
    say: [
      ['A roadmap is the list of what a team will build, in order.', ['A2', 'A3']],
      ['CSV export gives less, but costs far less work. A score helps us compare them.', ['B3', 'C3']]
    ],
    practice: {
      cols: [['A', 90], ['B', 60], ['C', 60], ['D', 60], ['E', 200], ['F', 100]], rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      cells: { A1: 'Feature', B1: 'Value', C1: 'Effort', D1: 'Total', E1: 'Answer', F1: 'Asked for', A2: 'Search', B2: 300, C2: 3, F2: 'Alerts', A3: 'Export', B3: 500, C3: 2, F3: 'Search', A4: 'Alerts', B4: 200, C4: 4, F4: 'Alerts' }
    },
    build: [
      ['E2', '=COUNTIF(F2:F4,A4)', 2, 'This counts how often Alerts was asked for. Type:'],
      ['E3', '=B2/C2', 100, 'A score is value divided by effort. Type:'],
      ['E4', '=INDEX(A2:A4,MATCH(MAX(B2:B4),B2:B4,0))', 'Export', 'This finds the biggest value, then its name. Type:'],
      ['E5', '=SORTBY(A2:A4,B2:B4,-1)', { E5: 'Export', E6: 'Search', E7: 'Alerts' }, 'This sorts the names by value, biggest first. Type:'],
      ['E9', '=SUM($C$2:C3)', 5, 'A locked start gives a running total. Type:'],
      ['E10', '=IF(C4<=5,"Yes","No")', 'Yes', 'This says whether the work fits. Type:']
    ],
    tips: [['Tip: for a sorted list, write the formula once and leave the cells below empty. Good luck!']]
  });
})();
