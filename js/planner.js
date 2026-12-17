/*
 * "Ask Pip: what should I learn?" on the home page.
 * A built-in guide, not a chatbot: it matches words about jobs, exams, skills and experience,
 * then picks missions from this game. Nothing is sent anywhere. Only the choices it understood
 * are kept in save.plan; the words typed are never stored.
 */
(function () {
  'use strict';

  const MAX = 14;

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const levelOf = id => (window.XQ_LEVELS || []).find(l => l.id === id);
  const exists = id => Boolean(levelOf(id));
  const uniq = list => [...new Set(list)];

  // Every mission in an order where what comes first is what the later ones need.
  const ORDER = ['firstday', 'oops', 'functions', 'references', 'paper', 'workbooks', 'cells', 'layout', 'moving', 'printing', 'names',
    'tables', 'ifs', 'text', 'lists', 'tables2', 'charts', 'charts2', 'inspect', 'finishing', 'condformat', 'sumifs', 'logic2', 'xlookup',
    'lookups', 'dates', 'datatools', 'datafeatures', 'subtotals', 'smart', 'arrays', 'wbsafety', 'whatif', 'pivot', 'pivotplus', 'advcharts',
    'chartplus', 'dashboard', 'budget', 'loans', 'npv', 'forecast', 'model', 'powerbi', 'rolefinance', 'roleaccounting', 'rolesupply',
    'rolegov', 'roleadmin', 'rolehr', 'rolesales', 'roleproduct', 'mock210', 'mock211'];

  const WHY = {
    firstday: 'Cells, simple formulas and SUM. Everything else starts here.',
    oops: 'Fix mistakes, delete, copy and move without panic.',
    functions: 'The everyday functions: biggest, smallest and counting.',
    references: 'Lock a cell with $ so copied formulas stay right.',
    paper: 'Turn messy notes into a clean table.',
    workbooks: 'Work across more than one sheet.',
    cells: 'Make numbers and headings easy to read.',
    layout: 'Add, remove and size rows and columns.',
    moving: 'Paste, fill and rearrange quickly.',
    printing: 'Get a sheet to print the way you meant.',
    names: 'Name ranges and find your way around.',
    tables: 'Sort and filter a list to find what matters.',
    ifs: 'Have the sheet decide yes or no for you.',
    text: 'Clean up badly typed names and text.',
    lists: 'Count, join and list entries.',
    tables2: 'Tables that keep working as the list grows.',
    charts: 'Show the numbers as a picture.',
    charts2: 'Improve a chart so it tells the whole story.',
    inspect: 'Check a file before you send it.',
    finishing: 'The last touches that make a report look finished.',
    condformat: 'Colour the numbers that need attention.',
    sumifs: 'Add up only the rows that match.',
    logic2: 'Count and average with conditions.',
    xlookup: 'Fetch a matching detail from another list.',
    lookups: 'VLOOKUP and INDEX MATCH, which older files still use.',
    dates: 'Due dates, working days and days overdue.',
    datatools: 'Find repeats and clean a messy list.',
    datafeatures: 'Stop bad entries before they happen.',
    subtotals: 'Totals that follow your filter, plus checking formulas.',
    smart: 'Say more with one formula.',
    arrays: 'One formula that fills a whole list.',
    wbsafety: 'Protect a file before sharing it.',
    whatif: 'Test "what if" answers without redoing the sheet.',
    pivot: 'Summarise hundreds of rows in a few clicks.',
    pivotplus: 'Slicers, grouping and more from a PivotTable.',
    advcharts: 'Two different scales on one chart.',
    chartplus: 'Waterfall, funnel and other newer charts.',
    dashboard: 'Put it together into one page a boss can read.',
    budget: 'Compare spending with the plan.',
    loans: 'Work out payments with PMT.',
    npv: 'Decide whether an investment is worth it.',
    forecast: 'Estimate what comes next.',
    model: 'A finance boss round that uses it all.',
    powerbi: 'Shape tidy data for Power BI.',
    rolefinance: 'A real finance task: reforecasting.',
    roleaccounting: 'A real accounting task: closing the books.',
    rolesupply: 'A real supply task: what to reorder and when.',
    rolegov: 'A real government budget task: balances and burn rate.',
    roleadmin: 'A real office task: organising the all-staff offsite.',
    rolehr: 'A real HR task: a headcount review.',
    rolesales: 'A real sales task: the pipeline.',
    roleproduct: 'A real product task: deciding what ships next.',
    mock210: 'Timed practice for the Associate exam.',
    mock211: 'Timed practice for the Expert exam.'
  };

  const PRE = {
    ifs: ['functions'], references: ['firstday'], sumifs: ['functions', 'references'], xlookup: ['functions', 'references'],
    lookups: ['xlookup'], logic2: ['ifs'], tables2: ['tables'], charts2: ['charts'], advcharts: ['charts'], chartplus: ['charts'],
    condformat: ['functions'], pivot: ['tables'], pivotplus: ['pivot'], arrays: ['xlookup'], smart: ['ifs'], whatif: ['references'],
    dashboard: ['charts', 'sumifs', 'pivot'], budget: ['sumifs'], npv: ['loans'], forecast: ['functions'], model: ['forecast', 'npv']
  };
  // What someone who says they know the basics can leave out.
  const BASIC = ['firstday', 'oops', 'functions', 'paper', 'cells'];
  const INTERMEDIATE = [...BASIC, 'references', 'tables', 'ifs', 'charts'];

  const JOBS = {
    gov: { name: 'Government budgets', role: 'rolegov', skills: ['sumifs', 'xlookup', 'budget', 'condformat', 'dates', 'pivot'],
      re: /\b(government|govt|federal|public sector|civil service|military|army|navy|air force|marines?|usaf|dod|va|county|city hall|municipal|state agency|appropriations?|obligations?|grants?|gs ?\d+)\b/g },
    hr: { name: 'HR', role: 'rolehr', skills: ['dates', 'ifs', 'sumifs', 'logic2', 'text', 'pivot'],
      re: /\b(hr|h\.r\.?|human resources?|recruit\w*|people (ops|operations|team)|headcount|talent|onboarding)(?![a-z])/g },
    accounting: { name: 'Accounting', role: 'roleaccounting', skills: ['ifs', 'sumifs', 'xlookup', 'lookups', 'pivot', 'dates', 'datatools', 'condformat'],
      re: /\b(account(ing|ant|ancy)|accounts? (payable|receivable|clerk)|book ?keep\w*|payroll|audit(or|ing)?|tax(es)?|reconcil\w*|invoic\w*|cpa)\b/g },
    finance: { name: 'Finance', role: 'rolefinance', skills: ['sumifs', 'xlookup', 'lookups', 'pivot', 'budget', 'forecast', 'condformat'],
      re: /\b(financ(e|ial)|fp ?&? ?a|bank(ing|er)?|invest(ment|or) (analyst|banking|firm)|investing|stock market|wealth)\b/g },
    supply: { name: 'Supply chain', role: 'rolesupply', skills: ['ifs', 'sumifs', 'xlookup', 'lookups', 'pivot', 'dates', 'condformat'],
      re: /\b(supply( chain)?|logistics?|warehous\w*|inventory|procurement|purchasing|shipping|manufactur\w*|operations(?! manag)|restaurant|kitchen)\b/g },
    product: { name: 'Product management', role: 'roleproduct', skills: ['ifs', 'sumifs', 'tables', 'charts', 'text'],
      re: /\b((product|project|program) ?(manag\w*|owner)|product team|roadmaps?|prioriti[sz]\w*)\b/g },
    service: { name: 'Customer service', role: 'roleadmin', skills: ['text', 'tables', 'ifs', 'logic2', 'dates', 'lists'],
      re: /\b(customer (service|support|care)|client (service|support)s?|call cent(er|re)|contact cent(er|re)|help ?desk|csr)\b/g },
    manager: { name: 'General management', role: 'rolefinance', skills: ['sumifs', 'xlookup', 'budget', 'charts', 'pivot', 'dashboard'],
      re: /\b((general|operations|branch) manag\w*|managing (a|my|the) (business|team|branch|department)|(run|running|own) (a|my) (small )?business|business owner)\b/g },
    sales: { name: 'Sales', role: 'rolesales', skills: ['ifs', 'sumifs', 'xlookup', 'condformat', 'charts', 'pivot'],
      re: /\b(sales|selling|salesperson|crm|sales pipeline|account exec\w*|business development|real estate|realtor|marketing|retail)\b/g },
    admin: { name: 'Office admin', role: 'roleadmin', skills: ['text', 'tables', 'lists', 'cells', 'printing'],
      re: /\b(admin(istrat\w*)?|secretar\w*|receptionist|front desk|office (manager|job|work|assistant)|executive assistant|assistant|data entry|clerk|coordinator|office)\b/g }
  };

  // Most specific first: each match is blanked out so "pivot tables" is not also read as "tables".
  const SKILLS = {
    pivot: ['PivotTables', /\bpivot( ?(tables?|charts?))?s?\b|\bslicers?\b/g, ['pivot', 'pivotplus']],
    condformat: ['conditional formatting', /\bconditional( format\w*)?\b|\bhighlight\w*\b|\bcolou?r[ -]?cod\w*/g, ['condformat']],
    advcharts: ['advanced charts', /\b(advanced|dual[ -]axis|fancy) (charts?|graphs?)\b|\b(waterfall|funnel|histogram|treemap|combo)( charts?)?\b/g, ['charts', 'charts2', 'advcharts', 'chartplus']],
    charts: ['charts', /\b(charts?|graphs?|graphing|charting|visuali[sz]\w*)\b/g, ['charts', 'charts2']],
    powerbi: ['Power BI', /\bpower ?bi\b/g, ['powerbi']],
    dashboard: ['dashboards', /\bdashboards?\b|\breports?\b|\breporting\b/g, ['dashboard']],
    sumifs: ['SUMIFS', /\b(sum|count|average)ifs?\b|\b(sum|count) ?if\b/g, ['sumifs', 'logic2']],
    lookups: ['lookups', /\b[vhx] ?-?lookups?\b|\blook ?ups?\b|\bindex( ?(and|&)? ?match)?\b/g, ['xlookup', 'lookups']],
    arrays: ['array formulas', /\b(dynamic )?arrays?\b|\b(filter|unique|sort) function\b|\bspill\w*/g, ['arrays']],
    condlogic: ['IF formulas', /\bif (statements?|formulas?|functions?)\b|\bnested ifs?\b|\bifs\b|\blogic\w*\b/g, ['ifs', 'logic2']],
    whatif: ['what-if analysis', /\bwhat[ -]?if\b|\bscenarios?\b|\bgoal ?seek\b|\bbreak[ -]?even\b/g, ['whatif']],
    loans: ['loans', /\b(loans?|pmt|mortgages?)\b/g, ['loans']],
    npv: ['NPV and IRR', /\b(npv|irr|net present value)\b/g, ['npv']],
    forecast: ['forecasting', /\b(forecast\w*|trends?|projections?)\b/g, ['forecast']],
    model: ['valuation models', /\b(valuation|financial model\w*)\b/g, ['model']],
    budget: ['budgets', /\b(budget\w*|spending|expenses?)\b/g, ['budget']],
    printing: ['printing', /\bprint\w*\b|\bpage (setup|layout)\b/g, ['printing']],
    text: ['cleaning up text', /\b(clean(ing)?( up)?( (messy )?(data|text|names|lists?))?|text functions?|messy (data|text|names))\b/g, ['text', 'datatools']],
    dates: ['dates', /\b(dates?|deadlines?|due dates?|schedul\w*)\b/g, ['dates']],
    validation: ['data checks', /\b(data validation|validation|duplicates?|drop ?downs?)\b/g, ['datafeatures', 'datatools']],
    subtotals: ['subtotals and macros', /\b(subtotals?|macros?|formula audit\w*)\b/g, ['subtotals']],
    protect: ['protecting files', /\b(protect\w*|passwords?|lock (the )?(sheet|file|workbook))\b/g, ['wbsafety']],
    references: ['$ references', /\b(absolute|relative) ?(references?|refs?)\b|\bdollar signs?\b|\bcell references?\b/g, ['references']],
    workbooks: ['working across sheets', /\b(multiple|several|across|two|link\w*) (work)?(sheets?|books?|tabs?)\b/g, ['workbooks']],
    tables: ['tables, sorting and filtering', /\btables?\b|\bsort(ing)?\b|\bfilter(s|ing)?\b/g, ['tables', 'tables2']],
    formatting: ['formatting', /\b(format\w*|make (it|things|sheets?) (look )?(nice|pretty|good|right))\b/g, ['cells', 'layout']],
    formulas: ['formulas', /\b(formulas?|functions?|sum|averages?|calculat\w*|math)\b/g, ['firstday', 'functions', 'references']],
    basics: ['the basics', /\b(basics|the fundamentals?|copy(ing)?( and |\/)past\w*)\b/g, ['firstday', 'oops', 'functions', 'references']]
  };

  const LEVELS = [
    ['new', /\b(never (really )?(used|opened|touched|learn\w*|worked)( (with|in))?( (excel|it|spreadsheets?))?( before)?|brand ?new( to (excel|it|spreadsheets?))?|new to (excel|spreadsheets?|this|it)|(complete |total |absolute )?(beginner|newbie|noob)|no experience|from (scratch|zero)|(do not|dont|don t) know (excel|anything|much|how to use (it|excel))|not (very )?good (at|with) (excel|computers|spreadsheets?)|(bad|terrible|awful) (at|with) (excel|computers|spreadsheets?)|(know )?(nothing|zero)( about)?( excel| it)?|just starting( out)?|scared of (excel|spreadsheets?))\b/g],
    ['basics', /\b((already )?(know|knows|got|have|done|learned) (the |some )?(basics?|fundamentals?|sum)|some experience|used (it|excel) (a (little|bit)|some|before)|a (little|bit) of experience|(kind|sort) of know (it|excel)|rusty|intermediate|know a (little|bit))\b/g],
    ['advanced', /\b(advanced(?! (charts?|graphs?))|(pretty |very |really )?experienced|power user|use (it|excel) (a lot|daily|all the time|every ?day|constantly)|(used|using) (it|excel) for (\w+ )?years|(i am|im|i m) (an? |pretty |very |really )?(expert|pro|good (at|with) excel))\b/g]
  ];

  const EXAM_RE = [
    ['211', /\bmo ?-? ?211\b|\b(mos |excel )?expert (exam|test|cert\w*)\b|\bmos expert\b|\bexpert (level )?(mos|certification)\b/g],
    ['210', /\bmo ?-? ?210\b|\b(mos |excel )?associate (exam|test|cert\w*)\b|\bmos associate\b|\bassociate (level )?(mos|certification)\b/g],
    ['mos', /\b(mos|microsoft office specialist|certif\w*|cert|exam(ination)?|test)\b/g]
  ];

  const WHOLE = /\b(everything|all of (it|excel)|just (want to )?learn( excel| it)?|learn (excel|it all|spreadsheets?)|get (good|better) (at|with) (excel|spreadsheets?)|general|not sure|no idea|i do not know|idk|you (pick|choose|decide))\b/;
  const JOB_WORD = /\b(job|work|career|position|role|interview|intern\w*|hired|employ\w*|nurse|nursing|teacher|teaching|engineer\w*|lawyer|legal|paralegal|doctor|medical|student|school|college|business|construction|driver|manager|developer|science|research\w*)\b/;
  const NEGATE = /\b(not(?! (only|just|very|good|great|sure|confident|know|understand|get))|no(?! (idea|experience|clue))|dont(?! (know|understand|get))|do not(?! (know|understand|get))|without|skip|remove|drop|except|leave out|forget( about)?|hate|no more|instead of|rather than|take out)\b/;
  const KNOWN = /\b(already (know|learned|did|done|understand)|i know( how to( use| make| do)?)?|(good|comfortable|fine|confident) (at|with))\b/;
  const WANTING = /\b(want|need|wanna|get|getting|become|be|learn|not|dont|do not|help)\b/;

  const normal = text => String(text == null ? '' : text).slice(0, 400).toLowerCase()
    .replace(/[’']/g, '').replace(/\bdont\b|\bdon t\b/g, 'do not').replace(/\bcant\b/g, 'cannot').replace(/\bim\b/g, 'i am')
    .replace(/\s+/g, ' ').trim();

  /* ---------- reading what was typed ---------- */
  function read(text, asking) {
    const out = { jobs: [], exams: [], skills: [], noJobs: [], noExams: [], skip: [], level: null, only: false, more: false };
    let t = ' ' + normal(text) + ' ';

    for (const [level, re] of LEVELS) {
      t = t.replace(re, () => { out.level = out.level || level; return ' | '; });
    }
    out.only = /\b(just|only)\b(?! (starting|started|got|learn (excel|it)))/.test(t) && !/\bnot (just|only)\b/.test(t);
    out.more = /\b(add|also|too|as well|plus|more|include|and then)\b/.test(t);

    // Negation reaches to the end of its own clause, so "not the mos, just charts" keeps the charts.
    for (const clause of t.split(/[.,;:!?|]|\bbut\b|\bjust\b|\bhowever\b/)) {
      let c = ' ' + clause + ' ';
      const flags = index => {
        const before = c.slice(0, index);
        const known = KNOWN.exec(before);
        return NEGATE.test(before) || Boolean(known && !WANTING.test(before.slice(0, known.index)));
      };
      const take = (re, hit) => {
        c = c.replace(re, (...args) => {
          const match = args[0];
          const index = args[args.length - 2];
          hit(flags(index), match);
          return ' '.repeat(match.length);
        });
      };
      for (const [code, re] of EXAM_RE) take(re, no => (no ? out.noExams : out.exams).push(code));
      for (const [key, skill] of Object.entries(SKILLS)) take(skill[1], no => (no ? out.skip : out.skills).push(key));
      for (const [key, job] of Object.entries(JOBS)) take(job.re, no => (no ? out.noJobs : out.jobs).push(key));
    }

    // Short answers to the question Pip just asked.
    const a = normal(text);
    if (asking === 'level' && !out.level) {
      if (/^(no|none|never|nope|zero|not (really|much|at all))\b|\bnever\b/.test(a)) out.level = 'new';
      else if (/\b(a (little|bit)|some|basics?|little|yes|yeah)\b/.test(a)) out.level = 'basics';
      else if (/\b(a lot|lots|expert|pro|daily)\b/.test(a)) out.level = 'advanced';
    }
    if (asking === 'exam') {
      if (/\bboth\b/.test(a)) out.exams = ['210', '211'];
      else if (/\b(associate|210|first|not sure|idk|do not know)\b/.test(a)) out.exams = ['210'];
      else if (/\b(expert|211)\b/.test(a)) { out.exams = ['211']; out.level = null; }
    }
    if (/\bboth\b/.test(a) && out.exams.includes('mos')) out.exams = ['210', '211'];
    if (out.exams.some(e => e !== 'mos')) out.exams = out.exams.filter(e => e !== 'mos');
    for (const key of ['jobs', 'exams', 'skills', 'noJobs', 'noExams', 'skip']) out[key] = uniq(out[key]);
    return out;
  }

  /* ---------- the stored choices ---------- */
  const blank = () => ({ v: 1, jobs: [], exams: [], skills: [], skip: [], level: null, only: false, general: false, ask: null, asked: 0, msg: '' });
  const ASKS = ['goal', 'job', 'skill', 'exam', 'level'];

  function clean(raw) {
    const p = blank();
    if (!raw || typeof raw !== 'object') return p;
    const keep = (list, ok) => Array.isArray(list) ? uniq(list.filter(x => typeof x === 'string' && ok(x))) : [];
    p.jobs = keep(raw.jobs, k => has(JOBS, k));
    p.exams = keep(raw.exams, k => k === '210' || k === '211' || k === 'mos');
    p.skills = keep(raw.skills, k => has(SKILLS, k));
    p.skip = keep(raw.skip, k => has(SKILLS, k));
    p.level = ['new', 'basics', 'advanced'].includes(raw.level) ? raw.level : null;
    p.only = raw.only === true;
    p.general = raw.general === true;
    p.ask = ASKS.includes(raw.ask) ? raw.ask : null;
    p.asked = Number.isInteger(raw.asked) && raw.asked > 0 ? Math.min(raw.asked, 2) : 0;
    p.msg = typeof raw.msg === 'string' ? raw.msg.slice(0, 300) : '';
    return p;
  }
  const hasGoal = p => p.jobs.length > 0 || p.exams.length > 0 || p.skills.length > 0 || p.general;
  const ready = p => hasGoal(p) && !p.ask && build(p).length > 0;

  /* ---------- making the plan ---------- */
  function trackStops(trackId, section) {
    const track = (window.XQ_TRACKS || []).find(t => t.id === trackId);
    if (!track) return [];
    return track.sections.filter((s, i) => section == null || i === section).flatMap(s => s.stops);
  }

  function build(p) {
    const level = p.level || 'new';
    const known = level === 'advanced' ? INTERMEDIATE : level === 'basics' ? BASIC : [];
    const skipped = new Set(p.skip.flatMap(k => SKILLS[k][2]));
    const asked = new Set(p.skills.flatMap(k => SKILLS[k][2]).filter(id => !skipped.has(id)));
    const ok = id => exists(id) && !skipped.has(id);
    const rank = id => ORDER.includes(id) ? ORDER.indexOf(id) : ORDER.length;
    const sort = list => uniq(list).filter(ok).sort((a, b) => rank(a) - rank(b));
    const withPre = ids => {
      const all = [];
      const add = (id, wanted) => {
        if (!wanted && known.includes(id)) return;
        for (const before of PRE[id] || []) add(before, asked.has(before));
        all.push(id);
      };
      ids.forEach(id => add(id, asked.has(id)));
      return all;
    };

    if (p.exams.length) {
      // An exam plan is the whole exam path, in the path's own order.
      let ids = [];
      if (p.exams.includes('210') || p.exams.includes('mos')) ids = trackStops('mos', 0);
      if (p.exams.includes('211')) {
        if (!ids.length && level === 'new') ids = ['firstday', 'functions', 'references', 'tables', 'ifs'];
        ids = ids.concat(trackStops('mos', 1));
      }
      const extra = sort(withPre([...asked, ...p.jobs.map(j => JOBS[j].role)])).filter(id => !ids.includes(id));
      return uniq(ids.concat(extra)).filter(ok);
    }

    if (p.jobs.length) {
      const jobs = p.jobs.slice(0, 2);
      const roles = jobs.map(j => JOBS[j].role);
      const start = level === 'new' ? ['firstday', 'oops', 'functions', 'references', 'cells', 'tables'] : [];
      let ids = sort(withPre([...start, ...jobs.flatMap(j => JOBS[j].skills), ...asked]));
      const spare = ['oops', 'cells', 'logic2', 'pivot', 'charts', 'condformat', 'text', 'tables', 'dates'];
      while (ids.length + roles.length > MAX && spare.length) {
        const drop = spare.shift();
        if (!asked.has(drop)) ids = ids.filter(id => id !== drop);
      }
      ids = ids.slice(0, MAX - roles.length);
      for (const id of ['xlookup', 'pivot', 'charts', 'dashboard', 'arrays', 'whatif']) {
        if (ids.length + roles.length >= 6) break;
        if (ok(id)) ids = sort([...ids, id]);
      }
      return ids.concat(roles.filter(ok));
    }

    if (p.skills.length) {
      const start = level === 'new' ? ['firstday'] : [];
      let ids = sort(withPre([...start, ...asked]));
      if (!p.only && ids.length) {
        const pad = level === 'advanced' ? []
          : level === 'basics' ? ['tables', 'ifs', 'sumifs', 'xlookup', 'charts', 'pivot']
            : ['functions', 'references', 'cells', 'tables', 'ifs', 'charts'];
        for (const id of pad) {
          if (ids.length >= 6) break;
          if (ok(id)) ids = sort([...ids, id]);
        }
      }
      if (ids.length > MAX) {
        const keep = ids.filter(id => asked.has(id)).slice(0, MAX);
        ids = sort([...keep, ...ids.filter(id => !asked.has(id)).slice(0, MAX - keep.length)]);
      }
      return ids;
    }

    if (p.general) {
      let ids = trackStops('learn').filter(id => !known.includes(id));
      if (level === 'advanced') ids = ['condformat', 'sumifs', 'xlookup', 'pivot', 'pivotplus', 'arrays', 'whatif', 'dashboard'];
      return ids.filter(id => id !== 'paper').filter(ok);
    }
    return [];
  }

  /* ---------- the conversation ---------- */
  const QUESTIONS = {
    goal: ['What do you want Excel for?', [['A job', 'For a job'], ['MOS exam', 'The MOS exam'], ['A certain skill', 'A certain skill'], ['Just learn it', 'Just learn Excel']]],
    job: ['Which is closest to your job?', Object.values(JOBS).map(j => [j.name, j.name])],
    skill: ['Which skill?', [['Formulas', 'Formulas'], ['Charts', 'Charts'], ['PivotTables', 'PivotTables'], ['Lookups', 'Lookups'], ['Budgets', 'Budgets']]],
    exam: ['Which exam? Associate (MO-210) comes first.', [['Associate', 'Associate MO-210'], ['Expert', 'Expert MO-211'], ['Both', 'Both exams'], ['Not sure', 'Not sure']]],
    level: ['How much Excel have you used?', [['Never', 'Never used it'], ['The basics', 'I know the basics'], ['A lot', 'I use it a lot']]]
  };
  const STARTERS = [['I am new to Excel', 'I have never used Excel'], ['MOS exam', 'I need to pass the MOS exam'], ['New job', 'I am starting a new job'], ['PivotTables', 'I just want PivotTables']];
  const HONEST = 'I am a built-in guide, not a chatbot. I pick from the missions in this game.';

  function goalName(p) {
    const parts = [];
    if (p.exams.length) parts.push(p.exams.length > 1 ? 'both MOS exams' : p.exams[0] === '211' ? 'the MOS Expert exam (MO-211)' : 'the MOS Associate exam (MO-210)');
    p.jobs.slice(0, 2).forEach(j => parts.push(j === 'hr' ? 'HR work' : JOBS[j].name.toLowerCase()));
    p.skills.slice(0, 3).forEach(s => parts.push(SKILLS[s][0]));
    return parts.join(', ') || 'learning Excel';
  }

  // Takes the stored choices and the typed words, and returns the new choices.
  function reply(raw, text) {
    let p = clean(raw);
    const said = normal(text);
    if (!said) {
      p.msg = 'Type a job, an exam or a skill, or tap one of the ideas below.';
      return p;
    }
    if (/\b(start (over|again)|reset|clear (the |my )?plan|forget (it|everything|all)|new plan)\b/.test(said)) {
      p = blank();
      const rest = said.replace(/\b(start (over|again)|reset|clear (the |my )?plan|forget (it|everything|all)|new plan)\b/g, '').trim();
      if (!/[a-z]{2}/.test(rest)) { p.msg = 'Fresh start. What do you want Excel for?'; return p; }
      return reply(p, rest);
    }

    const had = ready(p);
    const asking = p.ask;
    const r = read(said, asking);
    const whole = WHOLE.test(said) && !r.jobs.length && !r.exams.length && !r.skills.length && asking !== 'exam';
    const removed = r.skip.length || r.noJobs.length || r.noExams.length;
    const goal = r.jobs.length || r.exams.length || r.skills.length || whole;
    const wantsJob = !goal && /\b(job|work|career|interview|intern\w*|hired)\b/.test(said);
    const wantsSkill = !goal && /\bskills?\b/.test(said);
    const understood = goal || removed || r.level || wantsSkill || JOB_WORD.test(said);

    if (!understood) {
      if (asking === 'level') { p.level = 'new'; p.ask = null; p.msg = 'No problem, I will start you from the beginning.'; return p; }
      if (asking && p.asked >= 2) { p.ask = null; p.general = true; p.msg = 'No problem. Here is the all-round plan. Tell me more any time.'; return p; }
      if (/\b(who|what) are you\b|\b(are you|is this) (an? )?(ai|bot|robot|real|human|chatgpt)\b/.test(said)) p.msg = HONEST;
      else if (/^(hi|hey|hello|yo|howdy|good (morning|afternoon|evening))\b/.test(said)) p.msg = 'Hi! Tell me a job, an exam or a skill and I will line up your missions.';
      else if (/\b(thanks|thank you|cool|great|awesome)\b/.test(said)) p.msg = 'Any time. You have got this.';
      else p.msg = `I did not catch that. ${HONEST} Try "HR job", "MOS exam" or "charts".`;
      return p;
    }

    if (r.level) p.level = r.level;
    if (removed) {
      p.jobs = p.jobs.filter(j => !r.noJobs.includes(j));
      p.exams = r.noExams.length ? p.exams.filter(e => !r.noExams.includes(e) && !r.noExams.includes('mos')) : p.exams;
      p.skills = p.skills.filter(s => !r.skip.includes(s));
      p.skip = uniq(p.skip.concat(r.skip));
    }
    if (goal) {
      const add = r.more && had;
      if (r.only && r.skills.length && !r.jobs.length && !r.exams.length) {
        p.jobs = []; p.exams = []; p.general = false; p.only = true;
        p.skills = add ? uniq(p.skills.concat(r.skills)) : r.skills;
      } else if (r.jobs.length || r.exams.length || whole) {
        if (!add) { p.jobs = []; p.exams = []; p.skills = []; p.general = false; p.only = false; }
        p.jobs = uniq(p.jobs.concat(r.jobs));
        p.exams = uniq(p.exams.concat(r.exams));
        p.skills = uniq(p.skills.concat(r.skills));
        if (whole) p.general = true;
      } else {
        p.skills = uniq(p.skills.concat(r.skills));
        p.only = false;
      }
      p.skip = p.skip.filter(s => !r.skills.includes(s));
    }

    const ask = q => { p.ask = q; p.asked += 1; p.msg = ''; return p; };
    p.ask = null;
    if (had) {
      if (p.exams.includes('mos')) p.exams = p.exams.map(e => e === 'mos' ? '210' : e);
      if (!hasGoal(p)) { p.asked = 0; p.msg = 'Okay, taken out.'; return ask('goal'); }
      p.msg = removed && !goal ? 'Done. I took that out.' : r.level && !goal ? 'Good to know. I adjusted your plan.' : `Updated. Your plan is for ${goalName(p)}.`;
      return p;
    }

    if (!hasGoal(p)) {
      if (p.asked < 2) {
        if (wantsSkill) return ask('skill');
        if (wantsJob || JOB_WORD.test(said)) {
          ask('job');
          p.msg = 'I have missions for eight kinds of work.';
          return p;
        }
        ask('goal');
        p.msg = removed ? 'Okay, I will leave that out.' : r.level ? 'Got it.' : '';
        return p;
      }
      p.general = true;
    }
    if (p.exams.includes('mos')) {
      if (p.asked < 2) return ask('exam');
      p.exams = p.exams.map(e => e === 'mos' ? '210' : e);
    }
    // Skill requests do not need an experience question; jobs and exams do.
    if (!p.level && (p.jobs.length || p.exams.length) && p.asked < 2) return ask('level');
    p.msg = `Here is your plan for ${goalName(p)}.`;
    return p;
  }

  /* ---------- the card ---------- */
  let echo = '';       // the last thing typed, shown once; never saved
  let refocus = false; // put the cursor back after home is drawn again

  const done = (save, id) => {
    const p = save && save.levels && save.levels[id];
    return Boolean(p && (p.guidedDone || p.stars > 0));
  };
  const chips = list => `<div class="plan-chips">${list.map(([label, say]) =>
    `<button type="button" class="plan-chip" data-say="${esc(say)}">${esc(label)}</button>`).join('')}</div>`;

  function card(save) {
    const p = clean(save && save.plan);
    const ids = p.ask || !hasGoal(p) ? [] : build(p);
    const next = ids.find(id => !done(save, id));
    const count = ids.filter(id => done(save, id)).length;
    const figure = window.XQTour && window.XQTour.PIP ? `<div class="pip hello plan-pip">${window.XQTour.PIP}</div>` : '';
    const message = p.ask ? [p.msg, QUESTIONS[p.ask][0]].filter(Boolean).join(' ') : p.msg;

    const list = ids.length ? `
      <div class="plan-actions">
        ${next ? `<button type="button" class="primary plan-next" data-open="${esc(next)}">Start next mission</button>` : '<strong>Plan complete. Nice work!</strong>'}
        <span class="fine">${count} of ${ids.length} done</span>
        <button type="button" class="link plan-reset">start over</button>
      </div>
      <ol class="plan-list" tabindex="0" aria-label="Your learning plan">
        ${ids.map(id => `<li class="${done(save, id) ? 'done' : id === next ? 'next' : ''}">
          <span class="plan-tick" role="img" aria-label="${done(save, id) ? 'done' : 'not done yet'}">${done(save, id) ? '✓' : ''}</span>
          <div><button type="button" class="link" data-open="${esc(id)}">${esc(levelOf(id).topic || id)}</button>
          <small>${esc(WHY[id] || levelOf(id).title || '')}</small></div></li>`).join('')}
      </ol>` : '';

    return `<section class="card plan-card" aria-labelledby="plan-title">
      ${figure}
      <div class="plan-body">
        <h2 id="plan-title">Ask Pip: what should I learn?</h2>
        ${echo ? `<p class="plan-you"><b>You:</b> ${esc(echo)}</p>` : ''}
        <p class="plan-say" role="status">${esc(message || (ids.length ? `Your plan for ${goalName(p)}.` : 'Tell me your job, exam or skill. I am a built-in guide that picks missions.'))}</p>
        ${p.ask ? chips(QUESTIONS[p.ask][1]) : ''}
        ${list}
        <form class="plan-form" autocomplete="off">
          <input type="text" class="plan-input" maxlength="200" aria-label="Tell Pip what you want to learn" placeholder="${ids.length ? 'Change it: add charts…' : 'I start an HR job next month…'}">
          <button type="submit" class="primary">Send</button>
        </form>
        ${p.ask ? '<button type="button" class="link plan-reset">start over</button>' : ids.length ? '' : chips(STARTERS)}
      </div>
    </section>`;
  }

  function wire(root, { save, persist, open, refresh }) {
    const box = root.querySelector('.plan-card');
    if (!box) return;
    const input = box.querySelector('.plan-input');
    if (refocus && input.focus) input.focus({ preventScroll: true });
    refocus = false;
    // The echoed words are for this one drawing only.
    echo = '';

    const redraw = () => { persist(); refocus = true; refresh(); };
    const send = text => {
      echo = String(text).trim().slice(0, 200);
      save.plan = reply(save.plan, text);
      redraw();
    };
    box.querySelector('.plan-form').addEventListener('submit', e => {
      e.preventDefault();
      send(input.value);
    });
    box.querySelectorAll('[data-say]').forEach(b => b.addEventListener('click', () => send(b.dataset.say)));
    box.querySelectorAll('.plan-reset').forEach(b => b.addEventListener('click', () => {
      delete save.plan;
      redraw();
    }));
    box.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => {
      if (exists(b.dataset.open)) open(b.dataset.open);
    }));
  }

  // _reply and _build are for testing.
  window.XQPlanner = { card, wire, _reply: reply, _build: p => build(clean(p)) };
})();
