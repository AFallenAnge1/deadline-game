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
      { name: 'The basics', stops: ['firstday', 'oops', 'functions', 'references', 'paper', 'cells', 'tables', 'ifs', 'text'] },
      { name: 'Getting confident', stops: ['sumifs', 'xlookup', 'condformat', 'charts', 'pivot', 'dashboard'] }
    ]
  },
  {
    id: 'mos',
    name: 'MOS certification',
    tagline: 'Practice for the Microsoft Office Specialist Excel exams.',
    finish: 'Goal: MO-210, then MO-211. You need Microsoft 365 or Excel 2021 or newer. Some exam skills are still being added, so take an official practice test before you book.',
    icon: 'exam',
    sections: [
      { name: 'Associate · MO-210', stops: ['firstday', 'workbooks', 'cells', 'layout', 'moving', 'printing', 'names', 'references', 'functions', 'ifs', 'text', 'lists', 'tables', 'tables2', 'charts', 'charts2', 'inspect', 'finishing', 'mock210'] },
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
  },
  {
    id: 'work',
    name: 'Excel at work',
    tagline: 'Real jobs, real spreadsheets. Do Learn Excel first.',
    finish: 'Finish line: handle the spreadsheet work of eight different jobs. A few tasks need Microsoft 365 or Excel 2021 or newer.',
    icon: 'sheet',
    sections: [
      { name: 'Money and operations', stops: ['rolefinance', 'roleaccounting', 'rolesupply', 'rolegov'] },
      { name: 'People, sales and product', stops: ['roleadmin', 'rolehr', 'rolesales', 'roleproduct'] }
    ]
  }
];
