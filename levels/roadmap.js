/* Missions that are planned but not playable yet, by id.
   When a mission gets its own file, delete its line here; tracks.js already points at the id. */
(function () {
  'use strict';

  const plan = (topic, icon, about, exams = [], status = 'Not built yet') => ({ topic, icon, about, exams, status });

  window.XQ_ROADMAP = {
    paper: plan('Paper to spreadsheet', 'sheet', 'Turn information on paper into a clean sheet you build yourself.'),
    workbooks: plan('Sheets and workbooks', 'sheet', 'Move around, set up pages and get a file ready to send.', ['MO-210']),
    advcharts: plan('Advanced charts', 'forecast', 'Two-axis, waterfall and combo charts.', ['MO-211']),
    datatools: plan('Data tools', 'table', 'Validation, duplicates, subtotals and Flash Fill.', ['MO-211']),
    mock210: plan('Associate mock round', 'exam', 'Timed original tasks across the MO-210 topics.', ['MO-210']),
    mock211: plan('Expert mock round', 'exam', 'Timed original tasks across the MO-211 topics.', ['MO-211']),
    budget: plan('Budget vs. actual', 'money', 'Find where spending drifted from the plan, and by how much.'),
    loans: plan('Loans and PMT', 'money', 'Work out payments and build a payoff schedule.', ['MO-211']),
    npv: plan('NPV and IRR', 'forecast', 'Decide whether a project is worth the money.'),
    whatif: plan('What-if analysis', 'branch', 'Goal Seek and scenarios: change a guess, watch the answer.', ['MO-211']),
    forecast: plan('Forecasting', 'forecast', 'Project next year from the numbers you have.'),
    model: plan('Boss: Valuation model', 'exam', 'A small company model that ends in a price tag.'),
    powerbi: plan('Power BI', 'powerbi', 'Interactive reports in a different Microsoft tool.', ['Separate tool, not MOS Excel'], 'Coming soon')
  };
})();
