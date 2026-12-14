/* BUILDING BLOCKS for missions that are checked by the logic checker (a formula is graded by what it does).
   A mission file describes its lists and formulas; this file lays them out on the sheet.

   XQKit.table(o)  inputs on top, a list below, one formula copied down the last column
   XQKit.calc(o)   inputs on top (and maybe a short list), one answer cell under them
   XQKit.tour(id, o) a short walkthrough for Pip: an overview chapter, the real file, and tips */
(function () {
  'use strict';

  const L = n => XQFormula.numToCol(n);
  const label = v => ({ v, s: 'label' });
  const input = (v, s = 'input') => ({ v, s });
  const pick = (random, list) => random.pick(list);

  // Single numbers at the top: a label in A and the value in B. Each comes back with its address.
  function placeInputs(top, specs, random, cells) {
    return specs.map(([name, make, style], i) => {
      const row = top + 1 + i, v = make(random);
      cells['A' + row] = label(name);
      cells['B' + row] = input(v, style || 'input');
      return { ref: 'B' + row, fixed: `$B$${row}`, v, name };
    });
  }

  /* o = { inputs: [[name, make(random), style]], heads: [...], rows(random, inputValues) => [[...cells of one row]], styles: [style per column],
           formula(r, ctx), need?(r, ctx), reads?: ['B'], lockInputs?: false, tries?(r, ctx), parts(r, ctx), format?, text(ctx), hints(ctx), steps?(ctx) }
     ctx = { first, last, ans, inputs: [{ref, fixed, v}], data, col(letter), lock(letter) } */
  const table = o => ({ top, random }) => {
    const cells = {};
    const inputs = placeInputs(top, o.inputs || [], random, cells);
    const head = top + (o.inputs || []).length + 1;
    const data = o.rows(random, inputs.map(i => i.v));
    o.heads.forEach((h, i) => { cells[L(i + 1) + head] = label(h); });
    const first = head + 1, last = head + data.length, ans = L(o.heads.length);
    data.forEach((row, i) => row.forEach((v, c) => { cells[L(c + 1) + (first + i)] = input(v, (o.styles && o.styles[c]) || 'input'); }));
    const ctx = { first, last, ans, inputs, data, col: l => `${l}${first}:${l}${last}`, lock: l => `$${l}$${first}:$${l}$${last}` };
    const targets = data.map((_, i) => {
      const r = first + i;
      return {
        cell: ans + r, kind: 'logic', format: o.format,
        formula: o.formula(r, ctx),
        refs: o.need ? o.need(r, ctx) : [...(o.reads || []).map(c => c + r), ...inputs.map(x => x.ref)],
        lock: o.lockInputs === false ? [] : inputs.map(x => x.ref),
        parts: o.parts(r, ctx),
        tries: o.tries ? o.tries(r, ctx) : [],
        ...(o.extra ? o.extra(ctx) : {})
      };
    });
    const where = data.length > 1 ? ` Write one formula in ${ans}${first} and copy it down to ${ans}${last}.` : ` Write the formula in ${ans}${first}.`;
    return {
      cells, targets, place: `yellow cells ${ans}${first}${data.length > 1 ? ':' + ans + last : ''}`,
      text: o.text(ctx) + where, hints: o.hints(ctx), steps: o.steps && o.steps(ctx)
    };
  };

  /* o = { inputs: [[name, make(random), style]], list?: { labels(i), values(random, inputValues), style }, answer: 'label', format?,
           formula(ctx), need?(ctx), tries?(ctx), parts(ctx), text(ctx), hints(ctx), steps?(ctx) }
     ctx = { cell, row, ref(i), fixed(i), v(i), list: { refs, range, vals } | null } */
  const calc = o => ({ top, random }) => {
    const cells = {};
    const inputs = placeInputs(top, o.inputs || [], random, cells);
    let at = top + (o.inputs || []).length + 1, list = null;
    if (o.list) {
      const vals = o.list.values(random, inputs.map(i => i.v));
      const refs = vals.map((v, i) => {
        cells['A' + (at + i)] = label(o.list.labels(i));
        cells['B' + (at + i)] = input(v, o.list.style || 'inputMoney');
        return 'B' + (at + i);
      });
      list = { refs, vals, range: `${refs[0]}:${refs[refs.length - 1]}` };
      at += vals.length;
    }
    cells['A' + at] = label(o.answer);
    const cell = 'B' + at;
    const ctx = { cell, row: at, inputs, list, ref: i => inputs[i].ref, fixed: i => inputs[i].fixed, v: i => inputs[i].v };
    return {
      cells, place: 'yellow cell ' + cell,
      targets: [{
        cell, kind: 'logic', format: o.format,
        formula: o.formula(ctx),
        refs: o.need ? o.need(ctx) : [...inputs.map(i => i.ref), ...(list ? list.refs : [])],
        lock: [],
        parts: o.parts(ctx),
        tries: o.tries ? o.tries(ctx) : [],
        ...(o.extra ? o.extra(ctx) : {})
      }],
      text: o.text(ctx), hints: o.hints(ctx), steps: o.steps && o.steps(ctx)
    };
  };

  /* o = { cols: [['A', 190], ...], rows: [1..n], cells: { A1: 'text' }, say: [[text, glow cells?]], tips: [[text, glow cells?]] }
     Gives the mission an overview chapter, the real-file chapter and a few tips. */
  function tour(id, o) {
    const at = ref => 'Warm-up!' + ref;
    const steps = list => list.map(([say, glow], i) => ({ say, happy: i === list.length - 1, show: { glow: (glow || []).map(at) } }));
    // o.build = [[cell, formula, result or { cell: value }, what Pip says]], typed one by one on the o.practice sheet.
    const build = !o.build ? [] : [{
      id: 'build', title: 'Build each one', sheet: 'Warm-up',
      sheets: { 'Warm-up': { ...o.practice, yellow: o.build.map(b => b[0]) } },
      steps: o.build.flatMap(([cell, formula, result, say]) => {
        const values = typeof result === 'object' ? result : { [cell]: result };
        return [
          { say: `Click ${cell}.`, do: { click: 'cell:' + cell }, then: { active: at(cell), edit: at(cell) } },
          { say, point: 'cell:' + cell, do: { type: formula }, then: { formula } },
          { say: 'Press [[Enter]].', point: 'fbar', do: { key: 'Enter' }, then: { edit: null, formula: '', values: Object.fromEntries(Object.entries(values).map(([r, v]) => [at(r), v])) } }
        ];
      })
    }];
    window.XQ_TOURS = window.XQ_TOURS || {};
    window.XQ_TOURS[id] = {
      tabs: ['Warm-up'],
      sheets: { 'Warm-up': { cols: o.cols, rows: o.rows, cells: o.cells, yellow: o.yellow || [] } },
      chapters: [
        { id: 'basics', title: o.title || 'How it works', sheet: 'Warm-up', steps: steps(o.say) },
        ...build,
        {
          id: 'file', title: 'Using your real file', sheet: 'Warm-up',
          steps: [
            { say: 'Now the real file. When you open it, Excel may show a yellow warning bar. Click Enable Editing.', show: { bar: true, active: null }, do: { click: 'bar' }, then: { bar: false } },
            { say: 'Fill the yellow cells with formulas, pointing at cells instead of typing their numbers. Then ALWAYS save: hold [[Ctrl]] and tap [[S]].', point: 'save', do: { key: 'Ctrl+S' }, then: { saved: true } },
            { say: 'Come back to the game and drop your file in the green box. I\'ll check it. Your turn for real!', happy: true }
          ]
        },
        { id: 'tricks', title: o.tipsTitle || 'Tips for the challenge', sheet: 'Warm-up', steps: steps(o.tips) }
      ]
    };
  }

  // A whole mission from a compact description. tasks are [title, build] pairs.
  function level(o) {
    const make = (prefix, list) => list.map(([title, build], i) => ({ id: prefix + (i + 1), title, build, ...(o.demos && o.demos[prefix + (i + 1)] ? { demo: o.demos[prefix + (i + 1)] } : {}) }));
    window.XQ_LEVELS = window.XQ_LEVELS || [];
    window.XQ_LEVELS.push({
      id: o.id, topic: o.topic, icon: o.icon, title: o.title, exams: o.exams, objective: o.objective,
      checker: o.checker || 'logic', fileName: o.fileName,
      note: o.note || 'Fill the yellow cells with formulas. Point at the cells instead of typing their numbers. Save (Ctrl+S), then upload in the game.',
      story: o.story, lesson: o.lesson, data: o.data,
      guided: { sheetName: 'Warm-up', sheetTitle: o.warmTitle || 'Warm-up: four jobs, no clock', colWidths: o.colWidths || [24, 14, 14, 14, 16], tasks: make('g', o.guided) },
      challenge: { timeLimit: o.timeLimit || 720, heading: o.heading, sheetName: o.sheet, sheetTitle: o.sheetTitle, colWidths: o.colWidths || [24, 14, 14, 14, 16], tasks: make('c', o.challenge) },
      reactions: o.reactions
    });
  }

  window.XQKit = { table, calc, tour, level, label, input, pick };
})();
