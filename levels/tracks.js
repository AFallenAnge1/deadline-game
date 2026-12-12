/* The three paths through the mission library. A mission is built once and can sit on several paths.
   Each stop is a mission id: a built one from /levels, or a planned one from roadmap.js. */
window.XQ_TRACKS = [
  {
    id: 'learn',
    name: 'Learn Excel',
    tagline: 'Never opened it? Start here.',
    finish: 'Finish line: build a clean report on your own.',
    icon: 'start',
    sections: [
      { name: 'The basics', stops: ['firstday', 'functions', 'references', 'paper', 'cells', 'tables', 'ifs', 'text'] },
      { name: 'Getting confident', stops: ['sumifs', 'xlookup', 'condformat', 'charts', 'pivot', 'dashboard'] }
    ]
  },
  {
    id: 'mos',
    name: 'MOS certification',
    tagline: 'Study guide for the Microsoft Office Specialist Excel exams.',
    finish: 'Finish line: ready to sit MO-210, then MO-211.',
    icon: 'exam',
    sections: [
      { name: 'Associate · MO-210', stops: ['firstday', 'workbooks', 'cells', 'references', 'functions', 'tables', 'charts', 'mock210'] },
      { name: 'Expert · MO-211', stops: ['condformat', 'sumifs', 'logic2', 'xlookup', 'lookups', 'dates', 'datatools', 'datafeatures', 'subtotals', 'smart', 'arrays', 'wbsafety', 'whatif', 'pivot', 'pivotplus', 'advcharts', 'chartplus', 'mock211'] }
    ]
  },
  {
    id: 'finance',
    name: 'Finance and analytics',
    tagline: 'Excel the way analysts use it. Know the basics first.',
    finish: 'Finish line: work samples you could show an employer.',
    icon: 'money',
    sections: [
      { name: 'Money skills', stops: ['sumifs', 'xlookup', 'budget', 'loans', 'npv', 'whatif'] },
      { name: 'Analyst skills', stops: ['text', 'pivot', 'pivotplus', 'charts', 'forecast', 'dashboard', 'model', 'powerbi'] }
    ]
  }
];
