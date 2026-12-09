/*
 * Checker for PivotTable missions. It reads how each PivotTable is laid out, not where it sits.
 * Any PivotTable in the workbook can answer a task.
 *
 * target = { cell, pivot: { rows:[header], cols:[header], value: header, how: 'sum'|'count'|'average', filter?: {field, item} } }
 * pivot (from the file or the pretend Excel) = { rows:[header], cols:[header], data:[{field, how}], visible:{header:[items]}, source:{sheet, ref} }
 */
(function () {
  'use strict';

  const F = XQFormula;
  const HOW = { sum: 'Sum', count: 'Count', average: 'Average', max: 'Max', min: 'Min' };
  const same = (a, b) => a.length === b.length && a.every((x, i) => x.toLowerCase() === b[i].toLowerCase());
  const list = names => names.length ? names.join(' and ') : 'nothing';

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

    for (const [field, items] of Object.entries(pivot.visible)) {
      if (!want.filter || field !== want.filter.field) out.push({ kind: 'extrafilter', field, text: `You filtered ${field} (showing only ${items.join(', ')}). Clear that filter: this task wants everything.` });
    }
    if (want.filter) {
      const shown = pivot.visible[want.filter.field];
      if (!shown || !same(shown, [want.filter.item])) {
        out.push({ kind: 'filter', text: `Drag ${want.filter.field} into Filters, then pick just ${want.filter.item} from its drop-down.${shown ? ` Yours shows ${shown.join(', ')}.` : ''}` });
      }
    }
    return out;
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

  function check(book, mission) {
    // The same sheet and record checks as the other missions.
    const basic = XQCheckers.sumifs.check(book, mission, () => []);
    if (basic.fatal) return basic;
    const full = { ...mission, allTargets: mission.allTargets || mission.tasks.flatMap(t => t.targets) };
    return {
      tasks: mission.tasks.map(task => {
        const found = closest(book, full, task.targets[0]);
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
