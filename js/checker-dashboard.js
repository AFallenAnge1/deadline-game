/*
 * Checkers for the Dashboard boss mission: one for charts, and one that sends each task to the
 * checker for its own skill.
 *
 * chart target = { cell, chart: { type: 'column'|'bar'|'line'|'pie'|'waterfall'|'histogram'|'box'|'funnel'|'treemap'|'sunburst'|'combo',
 *                                 types?: also accepted, labels?: 'A6:A9' (a histogram has none), values: 'B6:B9',
 *                                 values2?: a second series (combo), kinds?: ['column', 'line'], secondary?: true|false (false = must share one scale), title?: Pip's example, dataLabels? } }
 * chart (from the file or the pretend Excel) = { sheet, type, kinds?, series: [{ labels, values }], title }
 */
(function () {
  'use strict';

  const F = XQFormula;
  const NAMES = { column: 'column chart (bars standing up)', bar: 'bar chart (bars lying sideways)', line: 'line chart', pie: 'pie chart',
    waterfall: 'waterfall chart', histogram: 'histogram', box: 'box and whisker chart', funnel: 'funnel chart', treemap: 'treemap', sunburst: 'sunburst chart', combo: 'combo chart (columns with a line)' };
  // Where the newer ones hide on the Insert tab.
  const WHERE = {
    waterfall: 'Insert > Charts > Waterfall, Funnel, Stock, Surface or Radar > Waterfall',
    funnel: 'Insert > Charts > Waterfall, Funnel, Stock, Surface or Radar > Funnel',
    histogram: 'Insert > Charts > Statistical > Histogram',
    box: 'Insert > Charts > Statistical > Box and Whisker',
    treemap: 'Insert > Charts > Hierarchy > Treemap',
    sunburst: 'Insert > Charts > Hierarchy > Sunburst',
    combo: 'Insert > Charts > Combo, then pick Clustered Column - Line'
  };

  // What to select for this chart: the names and numbers, with the heading row above them.
  const blockOf = want => {
    const from = F.parseCell((want.labels || want.values).split(':')[0]);
    return `${F.numToCol(from.col)}${from.row - 1}:${(want.values2 || want.values).split(':')[1]}`;
  };

  // Is this series reference exactly the wanted block on the task sheet?
  function points(ref, wanted, sheet) {
    const range = ref && XQCheckers.sumifs.resolveRange(F.parse(ref), { names: {}, tables: {} }, sheet);
    if (!range || range.sheet.toLowerCase() !== sheet.toLowerCase()) return false;
    const [a, b] = wanted.split(':').map(F.parseCell);
    return range.c1 === a.col && range.c2 === b.col && range.r1 === a.row && range.r2 === b.row;
  }

  // Everything that differs from what the task asks, most basic first. An empty list means it is right.
  function problems(chart, want, mission) {
    const out = [];
    const sheet = mission.taskSheet;
    const block = blockOf(want);
    if (chart.sheet !== sheet) out.push({ kind: 'sheet', text: `Your chart is on the ${chart.sheet} sheet. A dashboard keeps it on the ${sheet} sheet: cut it and paste it there.` });
    if (!(want.types || [want.type]).includes(chart.type)) {
      out.push({ kind: 'type', text: `That is a ${NAMES[chart.type] || chart.type + ' chart'}. This task wants a ${NAMES[want.type]}. Right-click the chart and choose Change Chart Type${WHERE[want.type] ? `, or insert it again from ${WHERE[want.type]}` : ''}.` });
    } else if (want.kinds && !want.kinds.every(k => (chart.kinds || [chart.type]).includes(k))) {
      out.push({ kind: 'type', text: `A combo chart mixes two kinds: ${want.kinds.join(' and ')}. Yours has ${(chart.kinds || [chart.type]).join(' and ')}. Right-click one set of numbers, choose Change Series Chart Type, and pick the other kind.` });
    }
    if (want.secondary && chart.type === 'combo' && !chart.secondary) out.push({ kind: 'type', text: 'The line needs a scale of its own. Right-click the line, choose Format Data Series, and pick Secondary Axis.' });
    if (want.secondary === false && chart.type === 'combo' && chart.secondary) out.push({ kind: 'type', text: 'These two numbers are the same kind, so they must share one scale. Right-click the line, choose Format Data Series, and pick Primary Axis.' });
    const count = want.values2 ? 2 : 1;
    if (chart.series.length !== count) {
      out.push({ kind: 'data', text: `Your chart draws ${chart.series.length} sets of numbers, and this one needs ${count}. Select ${block}, then insert the chart again.` });
    } else if (!points(chart.series[0].values, want.values, sheet)) {
      out.push({ kind: 'data', text: `The chart should show the numbers in ${want.values}. Delete the chart, select ${block}, and insert it again.` });
    } else if (want.values2 && !points(chart.series[1].values, want.values2, sheet)) {
      out.push({ kind: 'data', text: `The second set of numbers should be ${want.values2}. Delete the chart, select ${block}, and insert it again.` });
    } else if (want.labels && !points(chart.series[0].labels, want.labels, sheet)) {
      out.push({ kind: 'data', text: `The chart is not named from ${want.labels}. Select the names together with the numbers (${block}) before inserting.` });
    }
    if (!chart.title) out.push({ kind: 'title', text: 'Give the chart a title of your own: click on "Chart Title" and type what it shows, such as ' + (want.title || 'Sales by Region') + '.' });
    if (want.dataLabels && !chart.dataLabels) out.push({ kind: 'labels', text: 'Show the numbers on the chart: click it, then the + button beside it, and tick Data Labels.' });
    return out;
  }

  // The chart meant for this task: one drawn from its numbers, or else one no other task has claimed.
  function candidates(book, mission, want) {
    const charts = book.charts || [];
    const drawnFrom = (chart, w) => chart.series.length > 0 && points(chart.series[0].values, w.values, mission.taskSheet);
    const mine = charts.filter(chart => drawnFrom(chart, want));
    if (mine.length) return mine;
    const others = mission.tasks.flatMap(t => t.targets).map(t => t.chart).filter(w => w && w.values !== want.values);
    return charts.filter(chart => !others.some(w => drawnFrom(chart, w)));
  }

  const closest = (book, mission, want) => candidates(book, mission, want)
    .map(chart => ({ chart, wrong: problems(chart, want, mission) }))
    .sort((a, b) => a.wrong.length - b.wrong.length)[0] || null;

  function checkCharts(book, mission) {
    return {
      tasks: mission.tasks.map(task => {
        const want = task.targets[0].chart;
        const found = closest(book, mission, want);
        const text = !found
          ? `No chart yet. Select ${blockOf(want)}, then use Insert > Charts.`
          : (found.wrong[0] && found.wrong[0].text);
        return { id: task.id, ok: !text, right: text ? 0 : 1, total: 1, issues: text ? [{ text, cells: [task.place] }] : [] };
      })
    };
  }

  // Which skill a target belongs to.
  const kindOf = target => target.rule ? 'cf' : target.pivot ? 'pivot' : target.chart ? 'chart' : target.find ? 'xlookup' : 'sumifs';

  function check(book, mission) {
    // The same sheet and record checks as the other missions.
    const basic = XQCheckers.sumifs.check(book, mission, () => []);
    if (basic.fatal) return basic;
    const tasks = [];
    for (const task of mission.tasks) {
      const result = XQCheckers[kindOf(task.targets[0])].check(book, { ...mission, tasks: [task] });
      if (result.fatal) return result;
      tasks.push(result.tasks[0]);
    }
    return { tasks };
  }

  // The mission with its headline totals already worked out, for practising what comes after them.
  function filled(mission) {
    const taskCells = { ...mission.taskCells };
    for (const target of mission.tasks.flatMap(t => t.targets)) {
      if (target.criteria) taskCells[target.cell] = { v: XQCheckers.sumifs.expectedValue(mission, target), s: 'answer' };
    }
    return { ...mission, taskCells };
  }

  window.XQCheckers = window.XQCheckers || {};
  window.XQCheckers.chart = { check: checkCharts, problems, closest, blockOf, NAMES, WHERE };
  window.XQCheckers.dashboard = { check, kindOf, filled };
})();
