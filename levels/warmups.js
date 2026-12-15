/* Nothing should be new when the clock starts. Each mission below copies these timed-challenge tasks
   (numbered from 1) onto the end of its warm-up, where they get new numbers and no clock.
   When a timed task asks for a new skill, add its number here. The mock exams are left out on purpose. */
(function () {
  'use strict';

  const EXTRA = {
    firstday: [3, 4], functions: [3], paper: [5], workbooks: [2, 3, 5], cells: [1, 4, 5], charts: [3],
    ifs: [3], text: [2, 3, 4, 5], xlookup: [4], condformat: [1, 2, 3], pivot: [2, 4], dashboard: [2, 3, 4, 5],
    logic2: [1, 4], lookups: [1, 4], dates: [1, 2, 5], datatools: [3, 4], datafeatures: [1, 2, 3, 4, 5, 6],
    pivotplus: [1, 2, 3, 4], advcharts: [3], chartplus: [1, 2, 3, 4],
    budget: [5], loans: [4, 5, 6], npv: [1], forecast: [3, 5], model: [4, 6, 7], powerbi: [2, 4, 5, 6]
  };
  const WORDS = { 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten' };

  // These work by buttons, so "Watch Pip" clicks through each task (XQExplain.demo builds it).
  for (const level of window.XQ_LEVELS) {
    if (['datafeatures', 'wbsafety', 'pivotplus', 'chartplus'].includes(level.id)) level.guided.tasks.forEach(t => { t.demo = 'press:' + t.id; });
  }

  for (const level of window.XQ_LEVELS) {
    const picks = EXTRA[level.id];
    if (!picks) continue;
    const warm = level.guided;
    // Added at the end, so the first tasks keep their cells and their saved ticks.
    warm.tasks.push(...picks.map(n => ({ ...level.challenge.tasks[n - 1], id: 'w' + n })));
    warm.sheetTitle = warm.sheetTitle.replace(/\b(three|four)\b/, WORDS[warm.tasks.length]);
    const other = level.challenge.colWidths;
    warm.colWidths = Array.from({ length: Math.max(warm.colWidths.length, other.length) }, (_, i) => Math.max(warm.colWidths[i] || 0, other[i] || 0));
  }
})();
