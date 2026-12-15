/*
 * PivotTables on the pretend Excel: the Fields pane you drag from, the report it builds,
 * the "Try it" round, and Pip's explanation of a mistake.
 */
(function () {
  'use strict';

  const { problems, closest, HOW } = XQCheckers.pivot;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const AREAS = [['filters', 'Filters'], ['cols', 'Columns'], ['rows', 'Rows'], ['values', 'Values']];

  const blank = () => ({ made: false, rows: [], cols: [], filters: [], values: null, pick: {}, group: null, calc: null, slicers: [], timelines: [], chart: false, look: {}, drill: null });
  const copy = c => ({
    made: c.made, rows: [...c.rows], cols: [...c.cols], filters: [...c.filters], values: c.values && { ...c.values }, pick: { ...c.pick },
    group: c.group && { ...c.group }, calc: c.calc && { ...c.calc }, slicers: [...(c.slicers || [])], timelines: [...(c.timelines || [])], chart: !!c.chart, look: { ...c.look }, drill: c.drill && { ...c.drill }
  });

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const SHOW = [['normal', 'No Calculation'], ['percentOfTotal', '% of Grand Total'], ['percentOfCol', '% of Column Total'], ['percentOfRow', '% of Row Total']];
  const BY = [['months', 'Months'], ['years', 'Years']];
  const dayOf = serial => new Date(Date.UTC(1899, 11, 30) + serial * 86400000);

  // A calculated field such as Amount-Cost, worked out for every record. Only numbers and + - * / ( ) are allowed.
  function worked(formula, record, fields) {
    let expr = String(formula).replace(/^=/, '');
    for (const f of [...fields].sort((a, b) => b.length - a.length)) expr = expr.split(f).join('(' + (Number(record[f]) || 0) + ')');
    if (!/^[0-9+\-*/().\s]+$/.test(expr)) return 0;
    try { return Number(Function('"use strict"; return (' + expr + ')')()) || 0; } catch (e) { return 0; }
  }
  // The same data with the calculated field added as one more column.
  const withCalc = (base, calc) => !calc ? base : {
    ...base,
    fields: [...base.fields, calc.name],
    records: base.records.map(r => ({ ...r, [calc.name]: worked(calc.formula, r, base.fields) }))
  };

  // data = { fields:[header], records:[{header: value}] }
  const isNumber = (data, field) => typeof (data.records[0] || {})[field] === 'number';
  const items = (data, field) => [...new Set(data.records.map(r => String(r[field])))].sort();

  // Put a field into an area (or take it out with area null). A field lives in one place at a time.
  function move(data, config, field, area) {
    const next = copy(config);
    for (const key of ['rows', 'cols', 'filters']) next[key] = next[key].filter(f => f !== field);
    if (next.values && next.values.field === field) next.values = null;
    delete next.pick[field];
    // shortcut: one field in Values at a time, add a list there when a mission needs two.
    if (area === 'values') next.values = { field, how: isNumber(data, field) ? 'sum' : 'count' };
    else if (area) next[area].push(field);
    return next;
  }

  // What the checker looks at.
  const describe = config => ({
    rows: config.rows,
    cols: config.cols,
    data: config.values ? [{ ...config.values, show: config.values.show || 'normal' }] : [],
    visible: Object.fromEntries(Object.entries(config.pick).map(([field, item]) => [field, [item]])),
    groups: config.group ? { [config.group.field]: [config.group.by] } : {},
    calculated: config.calc ? { [config.calc.name]: config.calc.formula } : {},
    slicers: config.slicers || [], timelines: config.timelines || [], chart: !!config.chart,
    chartLook: config.chart ? { type: 'column', title: '', style: 2, ...config.look } : null, drills: config.drill ? [config.drill] : []
  });

  /* ---------- the report ---------- */
  function figure(records, values) {
    if (values.how === 'count') return records.length;
    const sum = records.reduce((s, r) => s + (Number(r[values.field]) || 0), 0);
    return values.how === 'average' ? (records.length ? sum / records.length : 0) : sum;
  }

  function report(data, config) {
    if (!config.rows.length && !config.cols.length && !config.values && !config.filters.length) {
      return [['PivotTable'], ['Drag fields into'], ['the boxes →']];
    }
    const out = config.filters.map(f => [f, config.pick[f] || '(All)']);
    if (out.length) out.push([]);
    const records = data.records.filter(r => Object.entries(config.pick).every(([f, item]) => String(r[f]) === item));
    const text = (r, f) => {
      if (!(data.dates || []).includes(f)) return String(r[f]);
      const d = dayOf(r[f]);
      if (config.group && config.group.field === f) return config.group.by === 'years' ? String(d.getUTCFullYear()) : MONTHS[d.getUTCMonth()];
      return d.getUTCDate() + '-' + MONTHS[d.getUTCMonth()] + '-' + String(d.getUTCFullYear()).slice(2);
    };
    const label = (r, fields) => fields.map(f => text(r, f)).join(' / ');
    // Dates and months sort in calendar order, other fields alphabetically.
    const order = (r, fields) => fields.map(f => (data.dates || []).includes(f) ? (config.group && config.group.field === f ? String(config.group.by === 'years' ? dayOf(r[f]).getUTCFullYear() : dayOf(r[f]).getUTCMonth()).padStart(5, '0') : String(r[f]).padStart(7, '0')) : String(r[f])).join(' / ');
    const keys = fields => {
      const seen = new Map();
      for (const r of records) if (!seen.has(label(r, fields))) seen.set(label(r, fields), order(r, fields));
      return [...seen].sort((a, b) => a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0).map(([name]) => name);
    };
    const rowKeys = config.rows.length ? keys(config.rows) : [];
    const colKeys = config.cols.length ? keys(config.cols) : [];
    const values = config.values;
    const title = values ? `${HOW[values.how]} of ${values.field}` : '';
    const total = values ? figure(records, values) : 0;
    const percent = n => (n * 100).toFixed(2) + '%';
    // rowKey and colKey say which row and column the figure sits in (null for a grand total).
    const cell = (list, rowKey, colKey) => {
      if (!values || !list.length) return '';
      const v = figure(list, values);
      const part = (fields, key) => key === null ? total : figure(records.filter(r => label(r, fields) === key), values);
      if (values.show === 'percentOfTotal') return percent(v / (total || 1));
      if (values.show === 'percentOfCol') return percent(v / (part(config.cols, colKey) || 1));
      if (values.show === 'percentOfRow') return percent(v / (part(config.rows, rowKey) || 1));
      return Number(v.toFixed(2)).toLocaleString('en-US');
    };

    if (colKeys.length) out.push([title, 'Column Labels']);
    out.push([config.rows.length ? 'Row Labels' : '', ...(colKeys.length ? [...colKeys, 'Grand Total'] : [title])]);
    const line = (name, rowKey, list) => [name, ...colKeys.map(k => cell(list.filter(r => label(r, config.cols) === k), rowKey, k)), cell(list, rowKey, null)];
    for (const key of rowKeys) out.push(line(key, key, records.filter(r => label(r, config.rows) === key)));
    if (values) out.push(line(rowKeys.length ? 'Grand Total' : 'Total', null, records));
    return out;
  }

  /* ---------- the screen ---------- */
  // The extra buttons only appear in the mission that teaches them.
  const bar = more => '<div class="xl-cfbar"><span>Insert</span><button type="button" data-t="insert">▦ PivotTable</button>'
    + (more ? '<button type="button" data-t="slicer">Slicer</button><button type="button" data-t="timeline">Timeline</button><button type="button" data-t="pchart">PivotChart</button><button type="button" data-t="pctitle">Chart Title…</button><button type="button" data-t="pclabels">Data Labels</button><button type="button" data-t="pcstyle">Chart Style</button><button type="button" data-t="pcbar">Bar Chart</button><button type="button" data-t="details">Show Details…</button><button type="button" data-t="calc">Calculated Field</button>' : '') + '</div>';

  const dateFields = data => data.dates || [];
  // In Excel you double-click a number; here you pick which row's records to see.
  const detailsMenu = (data, config) => ({ custom: { title: 'Show Details for', options: items(data, config.rows[0]).map(i => ['details:' + i, i]) } });
  // Choosing which field a slicer or timeline filters.
  const choose = (data, kind) => ({ custom: { title: kind === 'slicer' ? 'Insert Slicers' : 'Insert Timelines', options: (kind === 'slicer' ? data.fields : dateFields(data)).map(f => [kind + ':' + f, f]) } });

  function pane(data, config, menu) {
    const where = field => config.rows.includes(field) || config.cols.includes(field) || config.filters.includes(field) || (config.values && config.values.field === field);
    const button = (t, text, extra = '') => `<button type="button" data-t="${esc(t)}" ${extra}>${text}</button>`;
    const chip = (area, field, text) => button(`chip:${area}:${field}`, `${esc(text)} ▾`, 'class="pv-chip"');
    const content = area => {
      if (area === 'values') return config.values ? chip('values', config.values.field, `${HOW[config.values.how]} of ${config.values.field}`) : '';
      return config[area].map(f => chip(area, f, config.pick[f] ? `${f}: ${config.pick[f]}` : f)).join('');
    };
    let popup = '';
    if (menu && menu.calc) {
      popup = `<div class="pv-menu"><strong>Insert Calculated Field</strong>
        <label>Name <input data-calc="name" autocomplete="off" value="${esc(menu.name || '')}"></label>
        <label>Formula <input data-calc="formula" autocomplete="off" placeholder="=Amount-Cost" value="${esc(menu.formula || '')}"></label>
        ${button('calcok', 'OK')}</div>`;
    } else if (menu && menu.chartTitle !== undefined) {
      popup = `<div class="pv-menu"><strong>Chart Title</strong><input data-look="title" aria-label="Chart title" autocomplete="off" value="${esc(menu.chartTitle)}">${button('pctitleok', 'OK')}</div>`;
    } else if (menu && menu.custom) {
      popup = `<div class="pv-menu"><strong>${esc(menu.custom.title)}</strong>${menu.custom.options.map(([t, name]) => button(t, esc(name))).join('')}</div>`;
    } else if (menu) {
      const options = menu.area
        ? [
          ...(menu.area === 'values' ? ['sum', 'count', 'average'].map(how => [`how:${how}`, `${HOW[how]}`]) : []),
          ...(menu.area === 'values' ? SHOW.map(([id, name]) => [`show:${id}`, `Show as: ${name}`]) : []),
          ...((menu.area === 'rows' || menu.area === 'cols') && dateFields(data).includes(menu.field) ? BY.map(([id, name]) => [`group:${id}`, `Group by ${name}`]).concat([['group:none', 'Ungroup']]) : []),
          ...(menu.area === 'filters' ? items(data, menu.field).map(i => [`pick:${i}`, i]).concat([['pick:', '(All)']]) : []),
          ['to:', 'Remove field']
        ]
        : AREAS.map(([id, name]) => [`to:${id}`, `Add to ${name}`]);
      popup = `<div class="pv-menu"><strong>${esc(menu.field)}</strong>${options.map(([t, name]) => button(t, esc(name))).join('')}</div>`;
    }
    return `<aside class="pv-pane" aria-label="PivotTable Fields">
      <div class="pv-fields"><strong>PivotTable Fields</strong>${data.fields.map(f => button(`field:${f}`, `${where(f) ? '☑' : '☐'} ${esc(f)}`)).join('')}</div>
      <div class="pv-areas">${AREAS.map(([id, name]) => `<div class="pv-area" data-t="area:${id}"><small>${name}</small>${content(id)}</div>`).join('')}</div>
      ${popup}
    </aside>`;
  }

  // The inside of the sheet area when the report sheet is showing.
  function view(data, config, menu) {
    if (!config.made) return '<p class="pv-empty">No PivotTable here yet. Click <b>▦ PivotTable</b> above.</p>';
    const table = report(data, config);
    const width = Math.max(2, ...table.map(r => r.length));
    const cols = Array.from({ length: width }, (_, i) => [XQFormula.numToCol(i + 1), i ? 92 : 130]);
    const grid = XQXl.grid({
      cols,
      rows: Array.from({ length: table.length }, (_, i) => i + 1),
      cell: (ref, row) => {
        const text = (table[row - 1] || [])[XQFormula.parseCell(ref).col - 1];
        const head = (table[row - 1] || [])[0] === 'Row Labels' || (table[row - 1] || [])[0] === 'Grand Total';
        return { text: text === undefined ? '' : text, classes: head && text !== undefined ? 'bold' : '' };
      }
    });
    const only = table.filter(r => r.length >= 2 && r[0] && !['Row Labels', 'Grand Total', 'Total'].includes(r[0]) && r[1] !== undefined && r[1] !== '' && !Number.isNaN(Number(String(r[1]).replace(/[,%]/g, ''))));
    const boxes = [
      ...(config.slicers || []).map(f => `<div class="pv-slicer"><strong>${esc(f)}</strong>${items(data, f).slice(0, 8).map(i => `<span>${esc(i)}</span>`).join('')}</div>`),
      ...(config.timelines || []).map(f => `<div class="pv-slicer pv-timeline"><strong>${esc(f)}</strong>${MONTHS.map(m => `<span>${m}</span>`).join('')}</div>`)
    ].join('');
    // With Columns in use the chart draws each row's first figure.
    const drawn = { names: only.map(r => r[0]), numbers: only.map(r => Number(String(r[1]).replace(/[,%]/g, ''))), title: '' }, look = config.look || {};
    const chart = config.chart && only.length ? `<div class="pv-chart${look.style ? ' alt-style' : ''}">${look.title ? `<strong>${esc(look.title)}</strong>` : ''}${XQChart.drawing({ ...drawn, type: look.type || 'column', dataLabels: !!look.dataLabels })}</div>` : '';
    const extras = boxes || chart ? `<div class="pv-slicers">${boxes}${chart}</div>` : '';
    return `<div class="pv-wrap"><div class="pv-report">${grid}${extras}</div>${pane(data, config, menu)}</div>`;
  }

  const dataOf = mission => ({
    dates: mission.columns.filter(c => c.style === 'date').map(c => c.header),
    fields: mission.columns.map(c => c.header),
    records: mission.rows.map(r => Object.fromEntries(mission.columns.map(c => [c.header, r[c.key]])))
  });

  const dataSheet = (mission, count) => ({
    header: true,
    cols: mission.columns.map((c, i) => [XQFormula.numToCol(i + 1), Math.round(c.width * 7) + 8]),
    rows: Array.from({ length: count + 1 }, (_, i) => i + 1),
    cells: Object.fromEntries(mission.columns.flatMap((c, i) => {
      const L = XQFormula.numToCol(i + 1);
      return [[L + 1, c.header], ...mission.rows.slice(0, count).map((r, n) => [L + (n + 2), r[c.key]])];
    }))
  });

  /* ---------- "Try it" ---------- */
  const books = {}; // the player's PivotTables, kept per mission and task while the game is open
  let live = null;

  function stop() {
    if (!live) return;
    document.removeEventListener('pointerup', live.onUp);
    live = null;
  }

  // Same options as XQPractice.start.
  function practice(options) {
    stop();
    const { container, mission, index } = options;
    const task = mission.tasks[index];
    const base = dataOf(mission);
    const saved = books[mission.id] = books[mission.id] || {};
    const me = live = { config: saved[task.id] || blank(), sheet: saved[task.id] ? 'Report' : mission.dataSheet, menu: null, held: null };
    let data = withCalc(base, me.config.calc);
    const coach = XQPractice.coach(options, 'Start this PivotTable over', XQXl.frame({
      title: 'Practice.xlsx - Excel (pretend)', banner: bar(mission.id.split('|')[0] === 'pivotplus'),
      formula: '<span class="xl-formula"></span>', grid: '', tabs: [mission.dataSheet], tab: me.sheet
    }));
    const $ = coach.$;
    const box = $('.xl-grid');
    const list = dataSheet(mission, mission.rows.length);

    function draw() {
      const tabs = me.config.made ? ['Report', ...(me.config.drill ? ['Detail1'] : []), mission.dataSheet] : [mission.dataSheet];
      if (!tabs.includes(me.sheet)) me.sheet = 'Report';
      $('.xl-tabs').innerHTML = XQXl.tabs(tabs, me.sheet);
      if (me.sheet === 'Report') box.innerHTML = view(data, me.config, me.menu);
      else if (me.sheet === 'Detail1') {
        const { field, item } = me.config.drill;
        const found = data.records.filter(r => String(r[field]) === item);
        box.innerHTML = XQXl.grid({
          cols: list.cols, rows: Array.from({ length: found.length + 1 }, (_, i) => i + 1),
          cell: (ref, row) => {
            const name = data.fields[XQFormula.parseCell(ref).col - 1];
            let text = name === undefined ? '' : row === 1 ? name : (found[row - 2] || {})[name] ?? '';
            if (typeof text === 'number' && dateFields(data).includes(name)) text = dayOf(text).toLocaleDateString('en-US', { timeZone: 'UTC' });
            return { text, classes: row === 1 ? 'head' : '' };
          }
        });
      } else {
        box.innerHTML = XQXl.grid({
          cols: list.cols, rows: list.rows,
          cell: (ref, row) => ({ text: list.cells[ref] === undefined ? '' : list.cells[ref], classes: row === 1 && list.cells[ref] ? 'head' : '' })
        });
      }
    }

    function judge(quiet) {
      if (!me.config.made || !(me.config.values || me.config.rows.length || me.config.cols.length)) return coach.clear();
      const book = { sheets: {}, pivots: [describe(me.config)] };
      const wrong = problems(book.pivots[0], task.targets[0].pivot, mission);
      if (!wrong.length) {
        coach.solved('✓ <strong>You did it!</strong> The whole list, summed up in a few drags.', quiet);
        return options.onSolved(index);
      }
      // Say nothing harsh while the PivotTable is still being filled in.
      const building = !me.config.values;
      if (!quiet && !building && options.onMiss) options.onMiss();
      coach.wrong(`<div>${esc(wrong[0].text)}</div>`, quiet || building, building ? null : () => XQExplain.open({
        mission, task, columns: options.columns,
        book: { ...fullBook(mission), pivots: [describe(me.config)] }
      }));
    }

    function change(config) {
      me.config = saved[task.id] = config;
      data = withCalc(base, config.calc);
      me.menu = null;
      draw();
      judge();
    }

    function press(t) {
      if (t === 'insert') {
        me.sheet = 'Report';
        if (!me.config.made) return change({ ...blank(), made: true });
        return draw();
      }
      if (t.startsWith('tab:')) { me.sheet = t.slice(4); me.menu = null; return draw(); }
      if (t.startsWith('chip:')) {
        const [, area, field] = t.split(':');
        me.menu = { area, field };
        return draw();
      }
      if (t === 'slicer' || t === 'timeline') {
        if (!me.config.made) return draw();
        me.menu = choose(data, t);
        return draw();
      }
      if (t.startsWith('slicer:') || t.startsWith('timeline:')) {
        const next = copy(me.config), field = t.slice(t.indexOf(':') + 1);
        const list = t.startsWith('slicer') ? next.slicers : next.timelines;
        if (!list.includes(field)) list.push(field);
        return change(next);
      }
      if (t === 'pchart') return me.config.made ? change({ ...copy(me.config), chart: true }) : draw();
      if (t === 'pclabels' || t === 'pcstyle' || t === 'pcbar' || t === 'pctitle' || t === 'pctitleok') {
        if (!me.config.chart) return draw();
        if (t === 'pctitle') { me.menu = { chartTitle: me.config.look.title || '' }; return draw(); }
        const next = copy(me.config);
        if (t === 'pclabels') next.look.dataLabels = !next.look.dataLabels;
        else if (t === 'pcstyle') next.look.style = next.look.style ? undefined : 3;
        else if (t === 'pcbar') next.look.type = next.look.type === 'bar' ? undefined : 'bar';
        else next.look.title = $('.pv-menu [data-look="title"]').value.trim();
        for (const key of Object.keys(next.look)) if (next.look[key] === undefined) delete next.look[key];
        return change(next);
      }
      if (t === 'details') {
        if (!me.config.made || !me.config.rows.length) return draw();
        me.menu = detailsMenu(data, me.config);
        return draw();
      }
      if (t.startsWith('details:')) {
        me.sheet = 'Detail1';
        return change({ ...copy(me.config), drill: { field: me.config.rows[0], item: t.slice(8) } });
      }
      if (t === 'calc') {
        if (!me.config.made) return draw();
        me.menu = { calc: true };
        return draw();
      }
      if (t === 'calcok') {
        const name = $('.pv-menu [data-calc="name"]').value.trim();
        const formula = $('.pv-menu [data-calc="formula"]').value.trim().replace(/^=/, '');
        if (!name || !formula) return;
        return change({ ...copy(me.config), calc: { name, formula } });
      }
      if (t.startsWith('show:')) {
        const next = copy(me.config);
        if (next.values) { if (t.slice(5) === 'normal') delete next.values.show; else next.values.show = t.slice(5); }
        return change(next);
      }
      if (t.startsWith('group:')) {
        const next = copy(me.config), by = t.slice(6);
        next.group = by === 'none' ? null : { field: me.menu.field, by };
        return change(next);
      }
      if (t.startsWith('to:')) return change(move(data, me.config, me.menu.field, t.slice(3) || null));
      if (t.startsWith('how:')) return change({ ...copy(me.config), values: { field: me.menu.field, how: t.slice(4), ...(me.config.values && me.config.values.show ? { show: me.config.values.show } : {}) } });
      if (t.startsWith('pick:')) {
        const next = copy(me.config);
        if (t.slice(5)) next.pick[me.menu.field] = t.slice(5);
        else delete next.pick[me.menu.field];
        return change(next);
      }
    }

    const xl = $('.xl');
    xl.addEventListener('click', e => {
      const hit = e.target.closest('[data-t]');
      // Fields are handled on release, so that they can be dragged as well as clicked.
      if (hit && !hit.dataset.t.startsWith('field:')) press(hit.dataset.t);
    });
    xl.addEventListener('keydown', e => {
      if (e.key === 'Escape') { me.menu = null; draw(); }
      const hit = (e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-t^="field:"]');
      if (hit) { e.preventDefault(); me.menu = { field: hit.dataset.t.slice(6) }; draw(); }
    });
    xl.addEventListener('pointerdown', e => {
      const hit = e.target.closest('[data-t^="field:"]');
      if (hit) { e.preventDefault(); me.held = hit.dataset.t.slice(6); }
    });
    me.onUp = e => {
      const field = me.held;
      if (!field) return;
      me.held = null;
      const over = document.elementFromPoint(e.clientX, e.clientY);
      const area = over && over.closest('[data-t^="area:"]');
      if (area) return change(move(data, me.config, field, area.dataset.t.slice(5)));
      // A click without dragging offers the same choices as a menu.
      if (over && over.closest(`[data-t="field:${field}"]`)) { me.menu = { field }; draw(); }
    };
    document.addEventListener('pointerup', me.onUp);

    coach.onReset(() => {
      delete saved[task.id];
      me.config = blank();
      data = base;
      me.sheet = mission.dataSheet;
      me.menu = null;
      draw();
      coach.clear();
    });
    draw();
    judge(true);
  }

  // A workbook as the game made it, for explaining a mistake made on the pretend screen.
  const fullBook = mission => {
    const sheets = XQPractice.makeSheets(mission);
    return { sheets, names: {}, tables: {} };
  };

  /* ---------- Pip explains a mistake ---------- */
  // Same arguments as XQExplain.lesson; returns a walkthrough for the tour player.
  function lesson(mission, book, target, issue) {
    const base = dataOf(mission);
    let data = base;
    const want = target.pivot;
    const found = closest(book, { ...mission, allTargets: mission.allTargets || mission.tasks.flatMap(t => t.targets) }, target);
    // Repair their PivotTable if it reads the right records; otherwise start a fresh one.
    const usable = found && !found.wrong.some(w => w.kind === 'source');
    let config = blank();
    if (usable) {
      const p = found.pivot;
      const grouped = Object.keys(p.groups || {})[0], calculated = Object.keys(p.calculated || {})[0];
      config = {
        ...blank(), made: true, rows: [...p.rows], cols: [...p.cols], values: p.data[0] ? { ...p.data[0] } : null,
        group: grouped ? { field: grouped, by: p.groups[grouped][0] } : null,
        calc: calculated ? { name: calculated, formula: p.calculated[calculated] } : null,
        slicers: [...(p.slicers || [])], timelines: [...(p.timelines || [])], chart: !!p.chart,
        look: p.chartLook ? { type: p.chartLook.type, title: p.chartLook.title, dataLabels: p.chartLook.dataLabels, style: p.chartLook.style } : {},
        drill: (p.drills || [])[0] || null
      };
      if (config.values && config.values.show === 'normal') delete config.values.show;
      data = withCalc(base, config.calc);
      for (const [field, shown] of Object.entries(p.visible)) { config.filters.push(field); config.pick[field] = shown[0]; }
    }
    const steps = [];
    const say = (text, point, o = {}) => steps.push({
      say: text, point, happy: !!o.happy,
      show: { sheet: config.made ? 'Report' : mission.dataSheet, pivot: copy(config), menu: o.menu || null }
    });

    say(`Let's look at this one together. ${issue}`, config.made ? 'area:rows' : 'insert');
    if (!usable) {
      say('We start fresh. Click inside the list, then Insert, then PivotTable.', 'insert');
      config = { ...blank(), made: true };
    }
    const drag = (field, area, why) => {
      say(`Drag ${field} into ${AREAS.find(a => a[0] === area)[1]}. ${why}`, `field:${field}`);
      config = move(data, config, field, area);
      say('There it goes. Watch the report change.', `area:${area}`);
    };
    const takeOut = field => {
      say(`${field} does not belong here. Drag it out of the box, or click it and choose Remove field.`, `field:${field}`);
      config = move(data, config, field, null);
    };

    for (const field of [...config.rows, ...config.cols]) if (!want.rows.includes(field) && !want.cols.includes(field)) takeOut(field);
    for (const field of Object.keys(config.pick)) if (!want.filter || field !== want.filter.field) takeOut(field);
    for (const field of want.rows) if (!config.rows.includes(field)) drag(field, 'rows', 'Rows runs down the side.');
    for (const field of want.cols) if (!config.cols.includes(field)) drag(field, 'cols', 'Columns runs across the top.');
    const plain = f => String(f).replace(/\s+/g, '').toUpperCase();
    if (want.calc && !(config.calc && config.calc.name === want.calc.name && plain(config.calc.formula) === plain(want.calc.formula))) {
      say('First make the new field. Press Calculated Field.', 'calc');
      say(`Type ${want.calc.name} as the name and =${want.calc.formula} as the formula, then OK.`, 'calcok', { menu: { calc: true, name: want.calc.name, formula: '=' + want.calc.formula } });
      config.calc = { ...want.calc };
      data = withCalc(base, config.calc);
    }
    const countAnything = want.how === 'count' && config.values;
    if (!countAnything && (!config.values || config.values.field !== want.value)) drag(want.value, 'values', 'Values is where the numbers are worked out.');
    if (config.values.how !== want.how) {
      const field = config.values.field;
      say(`Excel chose ${HOW[config.values.how]}. Click it in the Values box.`, `chip:values:${field}`);
      say(`Pick ${HOW[want.how]}.`, `how:${want.how}`, { menu: { area: 'values', field } });
      config.values.how = want.how;
    }
    if (want.filter && config.pick[want.filter.field] !== want.filter.item) {
      const { field, item } = want.filter;
      if (!config.filters.includes(field)) drag(field, 'filters', 'Filters lets you show just part of the list.');
      say(`Now open the ${field} filter.`, `chip:filters:${field}`);
      say(`Pick ${item}.`, `pick:${item}`, { menu: { area: 'filters', field } });
      config.pick[field] = item;
    }
    const wantShow = want.show || 'normal';
    if ((config.values.show || 'normal') !== wantShow) {
      const field = config.values.field;
      say('Click the number in the Values box. Right-clicking a number in the report finds Show Values As too.', `chip:values:${field}`);
      say(`Pick Show as: ${SHOW.find(s => s[0] === wantShow)[1]}.`, `show:${wantShow}`, { menu: { area: 'values', field } });
      if (wantShow === 'normal') delete config.values.show; else config.values.show = wantShow;
    }
    if (want.group && !(config.group && config.group.by === want.group.by && config.group.field === want.group.field)) {
      const field = want.group.field;
      say(`Click ${field} in the Rows box. (In the report you would right-click a date and choose Group.)`, `chip:rows:${field}`);
      say(`Pick Group by ${BY.find(b => b[0] === want.group.by)[1]}.`, `group:${want.group.by}`, { menu: { area: 'rows', field } });
      config.group = { ...want.group };
    }
    for (const [kind, field] of [['slicer', want.slicer], ['timeline', want.timeline]]) {
      const list = kind === 'slicer' ? config.slicers : config.timelines;
      if (field && !list.includes(field)) {
        say(`Click ${kind === 'slicer' ? 'Slicer' : 'Timeline'} on the Insert tab.`, kind);
        say(`Tick ${field}.`, `${kind}:${field}`, { menu: choose(data, kind) });
        list.push(field);
      }
    }
    if (want.chart && !config.chart) { say('Now Insert > PivotChart.', 'pchart'); config.chart = true; config.look = {}; }
    const look = want.look || {};
    if (look.type && (config.look.type || 'column') !== look.type) { say('Change Chart Type. In Excel: click the chart, then Design > Change Chart Type > Bar.', 'pcbar'); config.look.type = look.type; }
    if (look.title && !config.look.title) {
      const words = `${want.value} by ${want.rows[0]}`;
      say('Now a title. In Excel: Design > Add Chart Element > Chart Title.', 'pctitle');
      say(`Type ${words}, then OK.`, 'pctitleok', { menu: { chartTitle: words } });
      config.look.title = words;
    }
    if (look.labels && !config.look.dataLabels) { say('Press Data Labels. In Excel: Design > Add Chart Element > Data Labels.', 'pclabels'); config.look.dataLabels = true; }
    if (look.style && [undefined, 2, 102, 201].includes(config.look.style)) { say('Pick another style. In Excel: Design > Chart Styles.', 'pcstyle'); config.look.style = 3; }
    if (want.drill && !(config.drill && config.drill.item === want.drill.item)) {
      say('To see the records behind a number, double-click it in Excel. Here, press Show Details.', 'details');
      say(`Pick ${want.drill.item}. Excel puts those records on a new sheet.`, `details:${want.drill.item}`, { menu: detailsMenu(data, config) });
      config.drill = { ...want.drill };
    }
    say('That is the whole answer. Now close this and build it yourself.', 'area:values', { happy: true });

    return {
      pivot: data, more: mission.id.split('|')[0] === 'pivotplus',
      tabs: ['Report', mission.dataSheet],
      sheets: { Report: { cols: [['A', 130]], rows: [1], cells: {} }, [mission.dataSheet]: dataSheet(mission, 8) },
      chapters: [{ id: 'help', title: 'Pip helps with your PivotTable', sheet: steps[0].show.sheet, steps }]
    };
  }

  window.XQPivot = { bar, view, move, describe, report, practice, stop, lesson, blank, withCalc };
})();
