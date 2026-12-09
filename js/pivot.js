/*
 * PivotTables on the pretend Excel: the Fields pane you drag from, the report it builds,
 * the "Try it" round, and Pip's explanation of a mistake.
 */
(function () {
  'use strict';

  const { problems, closest, HOW } = XQCheckers.pivot;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const AREAS = [['filters', 'Filters'], ['cols', 'Columns'], ['rows', 'Rows'], ['values', 'Values']];

  const blank = () => ({ made: false, rows: [], cols: [], filters: [], values: null, pick: {} });
  const copy = c => ({ made: c.made, rows: [...c.rows], cols: [...c.cols], filters: [...c.filters], values: c.values && { ...c.values }, pick: { ...c.pick } });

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
    data: config.values ? [config.values] : [],
    visible: Object.fromEntries(Object.entries(config.pick).map(([field, item]) => [field, [item]]))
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
    const label = (r, fields) => fields.map(f => String(r[f])).join(' / ');
    const keys = fields => [...new Set(records.map(r => label(r, fields)))].sort();
    const rowKeys = config.rows.length ? keys(config.rows) : [];
    const colKeys = config.cols.length ? keys(config.cols) : [];
    const values = config.values;
    const title = values ? `${HOW[values.how]} of ${values.field}` : '';
    const cell = list => values && list.length ? Number(figure(list, values).toFixed(2)).toLocaleString('en-US') : '';

    if (colKeys.length) out.push([title, 'Column Labels']);
    out.push([config.rows.length ? 'Row Labels' : '', ...(colKeys.length ? [...colKeys, 'Grand Total'] : [title])]);
    const line = (name, list) => [name, ...colKeys.map(k => cell(list.filter(r => label(r, config.cols) === k))), cell(list)];
    for (const key of rowKeys) out.push(line(key, records.filter(r => label(r, config.rows) === key)));
    if (values) out.push(line(rowKeys.length ? 'Grand Total' : 'Total', records));
    return out;
  }

  /* ---------- the screen ---------- */
  const bar = () => '<div class="xl-cfbar"><span>Insert</span><button type="button" data-t="insert">▦ PivotTable</button></div>';

  function pane(data, config, menu) {
    const where = field => config.rows.includes(field) || config.cols.includes(field) || config.filters.includes(field) || (config.values && config.values.field === field);
    const button = (t, text, extra = '') => `<button type="button" data-t="${esc(t)}" ${extra}>${text}</button>`;
    const chip = (area, field, text) => button(`chip:${area}:${field}`, `${esc(text)} ▾`, 'class="pv-chip"');
    const content = area => {
      if (area === 'values') return config.values ? chip('values', config.values.field, `${HOW[config.values.how]} of ${config.values.field}`) : '';
      return config[area].map(f => chip(area, f, config.pick[f] ? `${f}: ${config.pick[f]}` : f)).join('');
    };
    let popup = '';
    if (menu) {
      const options = menu.area
        ? [
          ...(menu.area === 'values' ? ['sum', 'count', 'average'].map(how => [`how:${how}`, `${HOW[how]}`]) : []),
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
    return `<div class="pv-wrap"><div class="pv-report">${grid}</div>${pane(data, config, menu)}</div>`;
  }

  const dataOf = mission => ({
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
    const data = dataOf(mission);
    const saved = books[mission.id] = books[mission.id] || {};
    const me = live = { config: saved[task.id] || blank(), sheet: saved[task.id] ? 'Report' : mission.dataSheet, menu: null, held: null };
    const coach = XQPractice.coach(options, 'Start this PivotTable over', XQXl.frame({
      title: 'Practice.xlsx - Excel (pretend)', banner: bar(),
      formula: '<span class="xl-formula"></span>', grid: '', tabs: [mission.dataSheet], tab: me.sheet
    }));
    const $ = coach.$;
    const box = $('.xl-grid');
    const list = dataSheet(mission, mission.rows.length);

    function draw() {
      const tabs = me.config.made ? ['Report', mission.dataSheet] : [mission.dataSheet];
      $('.xl-tabs').innerHTML = XQXl.tabs(tabs, me.sheet);
      if (me.sheet === 'Report') box.innerHTML = view(data, me.config, me.menu);
      else {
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
        coach.solved('✓ <strong>You did it!</strong> Sixty rows, summed up in a few drags.', quiet);
        return options.onSolved(index);
      }
      // Say nothing harsh while the PivotTable is still being filled in.
      const building = !me.config.values;
      coach.wrong(`<div>${esc(wrong[0].text)}</div>`, quiet || building, building ? null : () => XQExplain.open({
        mission, task, columns: options.columns,
        book: { ...fullBook(mission), pivots: [describe(me.config)] }
      }));
    }

    function change(config) {
      me.config = saved[task.id] = config;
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
      if (t.startsWith('to:')) return change(move(data, me.config, me.menu.field, t.slice(3) || null));
      if (t.startsWith('how:')) return change({ ...copy(me.config), values: { field: me.menu.field, how: t.slice(4) } });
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
    const data = dataOf(mission);
    const want = target.pivot;
    const found = closest(book, { ...mission, allTargets: mission.allTargets || mission.tasks.flatMap(t => t.targets) }, target);
    // Repair their PivotTable if it reads the right records; otherwise start a fresh one.
    const usable = found && !found.wrong.some(w => w.kind === 'source');
    let config = blank();
    if (usable) {
      const p = found.pivot;
      config = { made: true, rows: [...p.rows], cols: [...p.cols], filters: [], values: p.data[0] ? { ...p.data[0] } : null, pick: {} };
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
    say('That is the whole answer. Now close this and build it yourself.', 'area:values', { happy: true });

    return {
      pivot: data,
      tabs: ['Report', mission.dataSheet],
      sheets: { Report: { cols: [['A', 130]], rows: [1], cells: {} }, [mission.dataSheet]: dataSheet(mission, 8) },
      chapters: [{ id: 'help', title: 'Pip helps with your PivotTable', sheet: steps[0].show.sheet, steps }]
    };
  }

  window.XQPivot = { bar, view, move, describe, report, practice, stop, lesson, blank };
})();
