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
  // Where a skill is new in the warm-up, Pip has a walkthrough for it and the steps are spelled out.
  const DEMOS = { 'firstday:3': 'average', 'firstday:4': 'left' };
  const STEPS = {
    'firstday:w3': (cell, t) => [`Click the yellow cell ${cell}.`, 'Type =AVERAGE(', `Drag from ${t.refs[0]} down to ${t.refs[t.refs.length - 1]}.`, 'Type ) and press [[Enter]].'],
    'firstday:w4': (cell, t) => [`Click the yellow cell ${cell}.`, `Type = and click the budget in ${t.refs[0]}.`, 'Type -SUM(', `Drag down the three bills, from ${t.refs[1]} to ${t.refs[3]}.`, 'Type ) and press [[Enter]].']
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
    warm.tasks.push(...picks.map(n => ({ ...level.challenge.tasks[n - 1], id: 'w' + n, demo: DEMOS[level.id + ':' + n] || level.challenge.tasks[n - 1].demo })));
    warm.sheetTitle = warm.sheetTitle.replace(/\b(three|four)\b/, WORDS[warm.tasks.length]);
    const other = level.challenge.colWidths;
    warm.colWidths = Array.from({ length: Math.max(warm.colWidths.length, other.length) }, (_, i) => Math.max(warm.colWidths[i] || 0, other[i] || 0));
  }

  // Every warm-up task says how to do it and lets the player watch Pip first. Timed tasks stay bare.
  const spelled = (where, hints) => {
    const last = hints[hints.length - 1] || '';
    if (!where || !last.startsWith('=')) return hints;
    return [`Click the yellow cell ${where}.`, ...hints.slice(0, -1), `Type ${last} and press [[Enter]].`];
  };
  for (const level of window.XQ_LEVELS) {
    level.guided.tasks = level.guided.tasks.map(task => {
      const written = STEPS[level.id + ':' + task.id];
      const build = context => {
        const made = task.build(context);
        if (made.steps || task.steps) return made;
        const target = made.targets && made.targets[0];
        if (written) return { ...made, steps: written(target.cell, target) };
        const hints = made.hints || task.hints || [];
        return { ...made, steps: spelled(target && target.cell, hints), fromHints: true };
      };
      // Without a hand-made walkthrough, Pip builds one from the task itself ('press:' chapters).
      // The built ones are optional, so nobody loses a "Watch Pip" tick they already earned.
      return { ...task, build, demo: task.demo || 'press:' + task.id, optionalDemo: !task.demo };
    });
  }
})();
