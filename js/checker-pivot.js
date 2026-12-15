/*
 * Checker for PivotTable missions. It reads how each PivotTable is laid out, not where it sits.
 * Any PivotTable in the workbook can answer a task.
 *
 * target = { cell, pivot: { rows:[header], cols:[header], value: header, how: 'sum'|'count'|'average', filter?: {field, item},
 *             show?: 'percentOfTotal'|'percentOfCol'|'percentOfRow'|'runTotal', group?: {field, by: 'months'}, calc?: {name, formula},
 *             slicer?: header, timeline?: header, chart?: true, look?: {type?, title?, labels?, style?}, drill?: {field, item} } }
 * pivot (from the file or the pretend Excel) = { rows:[header], cols:[header], data:[{field, how, show?}], visible:{header:[items]}, source:{sheet, ref},
 *             groups?: {header:[by]}, calculated?: {name: formula}, slicers?: [header], timelines?: [header], chart?: boolean, chartLook?: {type, title, dataLabels, style}, drills?: [{field, item}] }
 */
(function () {
  'use strict';

  const F = XQFormula;
  const HOW = { sum: 'Sum', count: 'Count', average: 'Average', max: 'Max', min: 'Min' };
  const same = (a, b) => a.length === b.length && a.every((x, i) => x.toLowerCase() === b[i].toLowerCase());
  const list = names => names.length ? names.join(' and ') : 'nothing';
  const SHOW = { normal: 'No Calculation', percentOfTotal: '% of Grand Total', percentOfCol: '% of Column Total', percentOfRow: '% of Row Total', runTotal: 'Running Total In' };
  const BY = { months: 'Months', years: 'Years', quarters: 'Quarters', days: 'Days' };
  const plain = formula => String(formula || '').replace(/^=/, '').replace(/\s+/g, '').toUpperCase();

  // Everything that differs from what the task asks, most basic first. An empty list means it is right.
  function problems(pivot, want, mission) {
    const out = [];
    const last = mission.rows.length + 1;
    if (pivot.source) {
      const ends = pivot.source.ref && pivot.source.ref.replace(/\$/g, '').split(':').map(F.parseCell);
      if (pivot.source.sheet.toLowerCase() !== mission.dataSheet.toLowerCase() || !ends || ends[1].row < last || ends[1].col < mission.columns.length) {
        out.push({ kind: 'source', text: `Your PivotTable does not read all the records. Make it again from the whole list on the ${mission.dataSheet} sheet (click any cell in the list, then Insert > PivotTable).` });
      }
    }
    if (!same(pivot.rows, want.rows)) {
      const swapped = same(pivot.cols, want.rows);
      out.push({ kind: 'rows', text: swapped ? `${list(want.rows)} is in Columns. Drag it into Rows, so it runs down the side.` : `The Rows area should hold ${list(want.rows)}, and yours holds ${list(pivot.rows)}.` });
    }
    if (!same(pivot.cols, want.cols)) {
      out.push({ kind: 'cols', text: want.cols.length ? `The Columns area should hold ${list(want.cols)}, so it runs across the top. Yours holds ${list(pivot.cols)}.` : `Take ${list(pivot.cols)} out of Columns: this one needs nothing across the top.` });
    }
    const data = pivot.data[0];
    if (!data) out.push({ kind: 'value', text: `The Values area is empty. Drag ${want.value} into Values.` });
    else if (pivot.data.length > 1) out.push({ kind: 'value', text: `There are ${pivot.data.length} things in Values. This one needs only ${HOW[want.how]} of ${want.value}.` });
    // Counting any column gives the same count of orders.
    else if (want.how !== 'count' && data.field !== want.value) out.push({ kind: 'value', text: `Values holds ${data.field}, but this one adds up ${want.value}.` });
    else if (data.how !== want.how) out.push({ kind: 'how', text: `Values shows ${HOW[data.how] || data.how} of ${data.field}, but this task wants the ${HOW[want.how]}. Click it, then Value Field Settings, and pick ${HOW[want.how]}.` });

    // The newer PivotTable features, only when the task asks for them (or the Values were reshaped by mistake).
    if (want.calc) {
      const formula = (pivot.calculated || {})[want.calc.name];
      if (formula === undefined) out.push({ kind: 'calc', text: `There is no calculated field named ${want.calc.name}. On the PivotTable Analyze tab choose Fields, Items & Sets, then Calculated Field, name it ${want.calc.name} and type =${want.calc.formula}.` });
      else if (plain(formula) !== plain(want.calc.formula)) out.push({ kind: 'calc', text: `Your calculated field ${want.calc.name} works out =${formula}, but it should work out =${want.calc.formula}.` });
    }
    if (data && (data.show || 'normal') !== (want.show || 'normal')) {
      out.push({ kind: 'show', text: want.show
        ? `Values shows ${SHOW[data.show || 'normal'] || data.show}. This task wants ${SHOW[want.show]}. Right-click a number, choose Show Values As, and pick ${SHOW[want.show]}.`
        : `Values is showing ${SHOW[data.show] || data.show} but this task wants the plain numbers. Right-click a number, choose Show Values As, then No Calculation.` });
    }
    if (want.group) {
      const by = (pivot.groups || {})[want.group.field];
      if (!by || !by.length) out.push({ kind: 'group', text: `${want.group.field} is not grouped yet. Right-click a ${want.group.field} in the PivotTable, choose Group, pick ${BY[want.group.by]} and press OK.` });
      else if (by.length !== 1 || by[0] !== want.group.by) out.push({ kind: 'group', text: `${want.group.field} is grouped by ${by.map(b => BY[b] || b).join(' and ')}, but this task wants ${BY[want.group.by]} only. Right-click it, choose Group, and untick the others.` });
    }
    if (want.slicer && !(pivot.slicers || []).includes(want.slicer)) out.push({ kind: 'slicer', text: `This PivotTable has no slicer for ${want.slicer}. Click inside it, then Insert > Slicer, tick ${want.slicer} and press OK.` });
    if (want.timeline && !(pivot.timelines || []).includes(want.timeline)) out.push({ kind: 'timeline', text: `This PivotTable has no timeline for ${want.timeline}. Click inside it, then Insert > Timeline, tick ${want.timeline} and press OK.` });
    if (want.chart && !pivot.chart) out.push({ kind: 'chart', text: 'There is no PivotChart for this PivotTable. Click inside it, then Insert > PivotChart and pick a column chart.' });

    if (want.look && pivot.chart) {
      const has = pivot.chartLook || {};
      const named = { column: 'a column chart', bar: 'a bar chart', line: 'a line chart', pie: 'a pie chart' };
      if (want.look.type && has.type !== want.look.type) out.push({ kind: 'chart', text: `The PivotChart should be ${named[want.look.type]}. Click it, then Design > Change Chart Type.` });
      if (want.look.title && !has.title) out.push({ kind: 'chart', text: 'The PivotChart needs a title of your own: click it, then Design > Add Chart Element > Chart Title, and type one.' });
      if (want.look.labels && !has.dataLabels) out.push({ kind: 'chart', text: 'The PivotChart shows no numbers: click it, then Design > Add Chart Element > Data Labels.' });
      if (want.look.style && [undefined, 2, 102, 201].includes(has.style)) out.push({ kind: 'chart', text: 'The PivotChart still has its first style: click it, then pick another on Design > Chart Styles.' });
    }
    if (want.drill && !(pivot.drills || []).some(d => d.field === want.drill.field && d.item === want.drill.item)) {
      out.push({ kind: 'drill', text: `There is no list of the ${want.drill.item} records yet. Double-click the ${want.drill.item} number in the PivotTable, and Excel puts the records behind it on a new sheet.` });
    }

    for (const [field, items] of Object.entries(pivot.visible)) {
      if (!want.filter || field !== want.filter.field) out.push({ kind: 'extrafilter', field, text: `You filtered ${field} (showing only ${items.join(', ')}). Clear that filter: this task wants everything.` });
    }
    if (want.filter) {
      const shown = pivot.visible[want.filter.field];
      if (!shown || !same(shown, [want.filter.item])) {
        out.push({ kind: 'filter', text: `Drag ${want.filter.field} into Filters, then pick just ${want.filter.item} from its drop-down.${shown ? ` Yours shows ${shown.join(', ')}.` : ''}` });
      }
    }
    // A missing calculated field comes first: Values cannot hold it until it exists.
    return out.sort((x, y) => (y.kind === 'calc') - (x.kind === 'calc'));
  }

  // The PivotTable that answers this task, or the nearest attempt at it.
  function closest(book, mission, target) {
    const all = book.pivots || [];
    const right = all.find(p => !problems(p, target.pivot, mission).length);
    if (right) return { pivot: right, wrong: [] };
    // A PivotTable that already answers another task is not an attempt at this one.
    const others = mission.allTargets.filter(t => t.pivot && t.cell !== target.cell);
    const free = all.filter(p => !others.some(t => !problems(p, t.pivot, mission).length));
    // The attempt that uses the most similar columns is the likeliest one meant for this task.
    const wanted = [...target.pivot.rows, ...target.pivot.cols];
    const unlike = p => [...p.rows, ...p.cols].filter(f => !wanted.includes(f)).length + wanted.filter(f => !p.rows.includes(f) && !p.cols.includes(f)).length;
    const scored = free.map(p => ({ pivot: p, wrong: problems(p, target.pivot, mission) })).sort((a, b) => unlike(a.pivot) - unlike(b.pivot) || a.wrong.length - b.wrong.length);
    return scored[0] || null;
  }

  // Is there a sheet holding exactly the records behind one number (what double-clicking it makes)?
  function detailed(book, mission, drill) {
    const key = mission.columns.find(c => c.header === drill.field).key;
    const count = mission.rows.filter(r => r[key] === drill.item).length;
    return Object.entries(book.sheets).some(([name, cells]) => {
      if (name === mission.dataSheet || name === mission.taskSheet) return false;
      const head = Object.entries(cells).find(([ref, c]) => /^[A-Z]+1$/.test(ref) && c.v === drill.field);
      if (!head) return false;
      const col = head[0].replace('1', '');
      const found = Object.entries(cells).filter(([ref, c]) => ref.replace(/\d+/, '') === col && ref !== head[0] && c.v !== undefined && c.v !== '');
      return found.length === count && found.every(([, c]) => c.v === drill.item);
    });
  }

  function check(book, mission) {
    // The same sheet and record checks as the other missions.
    const basic = XQCheckers.sumifs.check(book, mission, () => []);
    if (basic.fatal) return basic;
    const full = { ...mission, allTargets: mission.allTargets || mission.tasks.flatMap(t => t.targets) };
    const drilled = full.allTargets.map(t => t.pivot && t.pivot.drill).filter(d => d && detailed(book, full, d));
    const seen = { ...book, pivots: (book.pivots || []).map(p => ({ ...p, drills: [...(p.drills || []), ...drilled] })) };
    return {
      tasks: mission.tasks.map(task => {
        const found = closest(seen, full, task.targets[0]);
        const text = !found
          ? 'No PivotTable for this task yet. Make a new one: click inside the list, then Insert > PivotTable > New Worksheet.'
          : (found.wrong[0] && found.wrong[0].text);
        const issues = text ? [{ text, cells: [task.place] }] : [];
        return { id: task.id, ok: !text, right: text ? 0 : 1, total: 1, issues };
      })
    };
  }

  window.XQCheckers = window.XQCheckers || {};
  window.XQCheckers.pivot = { check, problems, closest, HOW };
})();
