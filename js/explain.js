/*
 * "Pip, show me what went wrong": Pip sits with the player over their own sheet, goes through their
 * formula one piece at a time, points at what each piece reads, and shows what the wrong piece needs.
 * The lesson is built from the mission and the player's cells, then played by the walkthrough player.
 */
(function () {
  'use strict';

  const F = XQFormula;
  const { resolveRange, readCriterion } = XQCheckers.sumifs;
  const ROLES = {
    XLOOKUP: ['what to look for', 'where to look', 'what to bring back', 'what to say if it is not there', 'how close the match must be'],
    SUM: ['the numbers to add'],
    AVERAGE: ['the numbers to average'],
    MAX: ['the numbers to search for the biggest'],
    MIN: ['the numbers to search for the smallest'],
    COUNT: ['the cells to count numbers in'],
    COUNTA: ['the cells to count']
  };
  const roleOf = (fn, i) => fn === 'SUMIFS'
    ? (i === 0 ? 'the numbers to add' : (i % 2 ? 'a list to test' : 'what that list must match'))
    : (ROLES[fn] || [])[i] || 'an extra piece';
  const SIGNS = { add: ['+', 'a plus sign, to add them'], multiply: ['*', 'a star, to multiply them'], left: ['-', 'a minus sign, to take away'], divide: ['/', 'a slash, to divide them'] };
  const OPS = { '>=': 'at least', '<=': 'at most', '>': 'more than', '<': 'less than', '<>': 'not' };

  const lock = ref => {
    const bang = ref.lastIndexOf('!');
    return ref.slice(0, bang + 1) + ref.slice(bang + 1).replace(/\$/g, '').replace(/([A-Z]+)(\d+)/g, '$$$1$$$2');
  };

  // A formula that answers this one cell, as { fn, args, formula } (formula has no leading =).
  function ideal(mission, target) {
    const call = (fn, args) => ({ fn, args, formula: `${fn}(${args.join(',')})` });
    // Missions about copying give the exact formula, with its $ signs.
    if (target.formula) return { fn: null, args: [], formula: target.formula };
    if (target.find) {
      const args = [target.lookup, lock(target.find), lock(target.give)];
      if (target.fallback) args.push(`"${target.fallback}"`);
      if (target.mode) {
        if (!target.fallback) args.push('');
        args.push(String(target.mode));
      }
      return call('XLOOKUP', args);
    }
    if (target.criteria) {
      const column = key => {
        const L = F.numToCol(mission.columns.findIndex(c => c.key === key) + 1);
        return `${mission.dataSheet}!$${L}$2:$${L}$${mission.rows.length + 1}`;
      };
      return call('SUMIFS', [column(target.sum), ...target.criteria.flatMap(c => [column(c.column), c.op === '=' ? c.cell : `"${c.op}"&${c.cell}`])]);
    }
    if (['sum', 'average', 'max', 'min', 'count', 'counta'].includes(target.kind)) return call(target.kind.toUpperCase(), [target.range]);
    if (target.kind === 'spread') return { fn: null, args: [], formula: `MAX(${target.range})-MIN(${target.range})` };
    if (target.kind === 'type' || target.kind === 'text') return { fn: null, args: [], formula: String(target.value) };
    return { fn: null, args: [], formula: target.refs.join(SIGNS[target.kind][0]) };
  }

  // Where each argument of `fn` sits in the text, as [start, end] pairs.
  function spans(text, fn) {
    let at = 0, depth = 0, inside = false, start = 0;
    const out = [];
    for (const t of F.tokenize(text)) {
      const end = at + t.v.length;
      if (!inside) {
        if (t.t === 'func' && t.v.toUpperCase() === fn) inside = true;
      } else if (t.v === '(') {
        if (!depth++) start = end;
      } else if (t.v === ')') {
        if (!--depth) { out.push([start, at]); break; }
      } else if (t.v === ',' && depth === 1) {
        out.push([start, at]);
        start = end;
      }
      at = end;
    }
    return out;
  }

  function lesson(mission, book, target, issue, columns) {
    const task = mission.taskSheet;
    const goal = ideal(mission, target);
    const cell = book.sheets[task][target.cell] || {};
    const mine = cell.f === undefined ? null : cell.f.replace(/_xl(fn|ws)\./g, '');

    /* ---------- the sheets as the player left them ---------- */
    const sheets = {};
    const shown = (sheet, ref) => {
      const c = (book.sheets[sheet] || {})[ref];
      if (!c) return '';
      const style = sheet === task ? (mission.taskCells[ref] || {}).s : (mission.columns[F.parseCell(ref).col - 1] || {}).style;
      return String(XQPractice.display(F.parseCell(ref).row === 1 ? 'plain' : style, c));
    };
    for (const name of [task, mission.dataSheet].filter(Boolean)) {
      const widths = name === task ? columns : mission.columns.map(c => c.width);
      const used = name === task ? Math.max(...Object.keys(mission.taskCells).map(r => F.parseCell(r).row)) : mission.rows.length + 1;
      sheets[name] = {
        header: name !== task,
        cols: widths.map((w, i) => [F.numToCol(i + 1), Math.round(w * 7) + 8]),
        rows: Array.from({ length: used }, (_, i) => i + 1),
        cells: Object.fromEntries(Object.keys(book.sheets[name]).map(ref => [ref, shown(name, ref)])),
        yellow: name === task ? mission.tasks.flatMap(t => t.targets).filter(x => !x.rule && !x.pivot && !x.chart && !x.look && !x.list && !x.page && !x.layout && !x.names && !x.tables2 && !x.charts2 && !x.inspect).map(x => x.cell) : []
      };
    }

    /* ---------- reading one piece of a formula ---------- */
    const rangeIn = text => resolveRange(F.parse(text), book, task);
    const sheetName = name => Object.keys(sheets).find(k => k.toLowerCase() === name.toLowerCase());
    // { sheet, cells, words } for a piece of formula text.
    function describe(text, wanted) {
      const node = F.parse(text);
      const range = text.trim() && node.t !== 'bin' ? resolveRange(node, book, task) : null;
      if (!text.trim()) return { cells: [], words: 'nothing (left empty)' };
      if (node.t === 'bin' && node.op === '&') {
        const c = readCriterion(node, book, { sheet: task, at: F.parseCell(target.cell) });
        if (c.ref) {
          const inner = describe(c.ref.cell);
          return { sheet: inner.sheet, cells: inner.cells, words: `"${OPS[c.op] || c.op}" joined to ${inner.words}` };
        }
      }
      if (!range) {
        const how = wanted ? '' : ', typed in';
        if (node.t === 'str') return { cells: [], words: `the words "${node.v}"${wanted ? ', inside quote marks' : how}` };
        return { cells: [], words: text.trim() === '-1' ? '-1, which means "if nothing matches exactly, take the next smaller one"' : text.trim() + how };
      }
      const name = sheetName(range.sheet);
      if (!name) return { cells: [], words: `${text.trim()}, on a sheet that does not exist` };
      const last = Math.min(range.r2, sheets[name].rows.length);
      const list = [];
      for (let r = range.r1; r <= last; r++) for (let c = range.c1; c <= Math.min(range.c2, 26); c++) list.push(F.numToCol(c) + r);
      const plain = ref => ref.replace(/\$/g, '');
      let words;
      if (list.length === 1) words = `${list[0]}, which ${shown(name, list[0]) ? `holds ${shown(name, list[0])}` : 'is empty'}`;
      else {
        words = `${list[0]} to ${list[list.length - 1]}`;
        const header = name === mission.dataSheet && range.c1 === range.c2 && mission.columns[range.c1 - 1];
        if (name !== task) words += ` on the ${name} sheet`;
        if (header) words += ` (the ${header.header} column)`;
      }
      return { sheet: name, cells: list.map(plain), words };
    }

    // Does the player's piece do the job of the wanted one? A longer list that still covers it is fine.
    function fits(got, want) {
      const bare = s => s.replace(/\s/g, '').toLowerCase();
      if (bare(got) === bare(want)) return true;
      if (/^0?$/.test(bare(got)) && /^0?$/.test(bare(want))) return true;
      const g = F.parse(got), w = F.parse(want);
      if (w.t === 'bin') {
        const ctx = { sheet: task, at: F.parseCell(target.cell) };
        const a = readCriterion(g, book, ctx), b = readCriterion(w, book, ctx);
        return !!a.ref && a.op === b.op && a.ref.cell === b.ref.cell;
      }
      const a = got.trim() && resolveRange(g, book, task), b = want.trim() && resolveRange(w, book, task);
      // COUNTA counts words too, so a longer list is not the same list.
      if (goal.fn === 'COUNTA' && a && b && (a.r1 !== b.r1 || a.r2 !== b.r2)) return false;
      return !!a && !!b && a.sheet.toLowerCase() === b.sheet.toLowerCase() && a.c1 === b.c1 && a.c2 === b.c2 &&
        (b.r1 === b.r2 ? a.r1 === b.r1 && a.r2 === b.r2 : a.r1 <= b.r1 && a.r2 >= b.r2);
    }

    /* ---------- the talk ---------- */
    const steps = [];
    const home = `${task}!${target.cell}`;
    const say = (text, o = {}) => {
      const sheet = o.sheet || task;
      const keys = list => (list || []).map(ref => `${sheet}!${ref}`);
      steps.push({
        say: text,
        happy: !!o.happy,
        point: o.cells && o.cells.length ? `cell:${o.cells[0]}` : 'fbar',
        show: { sheet, active: home, formula: o.formula || '', mark: o.mark || [0, 0], glow: keys(o.good), bad: keys(o.bad), values: o.values || {} }
      });
    };
    const at = (piece, key) => ({ sheet: piece.sheet, cells: piece.cells, [key]: piece.cells });

    const typed = mine === null ? shown(task, target.cell) : '=' + mine;
    const args = mine !== null && goal.fn ? spans(typed, goal.fn) : [];
    const answerText = goal.fn === null && (target.kind === 'type' || target.kind === 'text') ? goal.formula : '=' + goal.formula;
    let found = false;

    if (args.length) {
      // Pair each of the player's pieces with the piece it should be.
      let wanted = goal.args.slice();
      if (goal.fn === 'SUMIFS') {
        // The conditions may be written in any order, so match them up by column.
        const pairs = [];
        for (let i = 1; i < goal.args.length; i += 2) pairs.push([goal.args[i], goal.args[i + 1]]);
        wanted = [goal.args[0]];
        const columnOf = text => { const r = rangeIn(text); return r && r.c1; };
        const picks = [];
        for (let i = 1; i < args.length; i += 2) {
          const column = columnOf(typed.slice(...args[i]));
          const j = pairs.findIndex(p => p && columnOf(p[0]) === column);
          picks.push(j < 0 ? null : pairs[j]);
          if (j >= 0) pairs[j] = null;
        }
        picks.forEach(pick => wanted.push(...(pick || pairs.splice(pairs.findIndex(Boolean), 1)[0] || [undefined, undefined])));
        pairs.filter(Boolean).forEach(p => wanted.push(...p));
      }
      say(`Let's look at ${target.cell} together. Here is what you wrote. We'll go through it one piece at a time.`, { formula: typed });
      for (let i = 0; i < Math.max(args.length, wanted.length); i++) {
        const part = `Piece ${i + 1}, ${roleOf(goal.fn, i)}`;
        const got = args[i] ? typed.slice(...args[i]) : undefined;
        const want = wanted[i];
        if (got === undefined) {
          // An empty piece is only there to hold its comma; the next one explains itself.
          if (!want) continue;
          found = true;
          const need = describe(want, true);
          say(`${part}, is missing. It should be ${need.words}.`, { formula: typed, ...at(need, 'good') });
          continue;
        }
        const have = describe(got);
        const mark = args[i];
        if (want === undefined) {
          if (/^0?$/.test(got.trim())) continue;
          found = true;
          say(`${part}: you have ${have.words}. This task does not need this piece, so take it out.`, { formula: typed, mark, ...at(have, 'bad') });
        } else if (fits(got, want)) {
          say(`${part}: ${have.words}. That one is right.`, { formula: typed, mark, ...at(have, 'good') });
        } else {
          found = true;
          const need = describe(want, true);
          say(`${part}: here's the snag. You have ${have.words}.`, { formula: typed, mark, ...at(have, 'bad') });
          // Only a list that slid needs the $ advice, not a wrong column.
          const slid = want.includes('$') && have.sheet === need.sheet && have.cells.length > 1 && need.cells.length > 1 && have.cells[0].replace(/\d+/, '') === need.cells[0].replace(/\d+/, '');
          const glue = slid ? ' The $ signs glue it in place, so it cannot slide when you copy. Press [[F4]] to add them.' : '';
          say(`What this piece needs is ${need.words}.${glue}`, { formula: typed, mark, ...at(need, 'good') });
        }
      }
      if (!found) say(`Every piece reads the right place, so the trouble is around them. ${issue}`, { formula: typed });
    } else {
      say(`Let's look at ${target.cell} together. ${issue}${target.kind === 'type' || target.kind === 'text' ? '' : " We'll build it one step at a time."}`, { formula: typed, bad: [target.cell], cells: [target.cell] });
      if (goal.fn) {
        const starts = spans(answerText, goal.fn);
        say(`Start with =${goal.fn}( . Then I'll show you what goes inside.`, { formula: `=${goal.fn}(`, mark: [1, goal.fn.length + 1] });
        goal.args.forEach((want, i) => {
          if (!want) return;
          const need = describe(want, true);
          say(`Piece ${i + 1}, ${roleOf(goal.fn, i)}: ${need.words}.`, { formula: answerText, mark: starts[i], ...at(need, 'good') });
        });
      } else if (target.kind === 'spread') {
        const need = describe(target.range, true);
        say(`First the biggest: MAX of ${need.words}.`, { formula: answerText, mark: [1, answerText.indexOf('-')], ...at(need, 'good') });
        say(`Then a minus sign, and the smallest: MIN of the same list.`, { formula: answerText, mark: [answerText.indexOf('-'), answerText.length], ...at(need, 'good') });
      } else if (target.formula || !target.refs) {
        if (target.kind !== 'type' && target.kind !== 'text') say(`Here is the formula. Read it left to right: each cell name is a number it picks up.`, { formula: answerText });
      } else {
        target.refs.forEach(ref => {
          const need = describe(ref);
          // The answer may write the cell with $ signs.
          const written = F.tokenize(answerText).find(t => t.t === 'ref' && t.v.replace(/\$/g, '') === ref);
          const text = written ? written.v : ref;
          const from = answerText.indexOf(text);
          const stays = text.includes('$') ? ` Write it ${text}, so it stays put when you copy.` : '';
          say(`We need ${need.words}.${stays}`, { formula: answerText, mark: [from, from + text.length], ...at(need, 'good') });
        });
        say(`Between them goes ${SIGNS[target.kind][1]}.`, { formula: answerText });
      }
    }

    const typedAnswer = target.kind === 'type' || target.kind === 'text';
    const result = XQPractice.answer(mission, target.cell, goal.formula, typedAnswer);
    say(typedAnswer
      ? `${target.cell} should hold just ${result}. Now close this and type it yourself.`
      : `Put together it reads like this, and ${target.cell} shows ${result}. Now close this and type it yourself.`,
      { formula: answerText, good: [target.cell], values: { [home]: result }, happy: true });

    return { tabs: Object.keys(sheets), scroll: true, sheets, chapters: [{ id: 'help', title: `Pip helps with ${target.cell}`, sheet: task, steps }] };
  }

  // A boss mission mixes skills, so each target says which checker and which kind of lesson it needs.
  const skillOf = (mission, target) => mission.checker === 'dashboard' ? XQCheckers.dashboard.kindOf(target) : mission.checker;

  // The first answer cell of a task that is wrong, preferring one the player filled in.
  function firstProblem(mission, book, task) {
    const cells = book.sheets[mission.taskSheet];
    const order = task.targets.slice().sort((a, b) => Number(!cells[a.cell]) - Number(!cells[b.cell]));
    for (const target of order) {
      const checked = XQCheckers[skillOf(mission, target)].check(book, { ...mission, tasks: [{ ...task, targets: [target] }] });
      if (checked.tasks && !checked.tasks[0].ok) return { target, issue: checked.tasks[0].issues[0].text };
    }
    return null;
  }

  const teacher = skill => ({ cf: window.XQCf, pivot: window.XQPivot, chart: window.XQChart, format: window.XQTools, list: window.XQTools, page: window.XQTools, layout: window.XQTools, names: window.XQTools, tables2: window.XQTools, charts2: window.XQTools, inspect: window.XQTools, moving: window.XQTools, oops: window.XQTools, finishing: window.XQTools, data: window.XQTools, logic: window.XQLogic }[skill] || { lesson });

  /* open({ mission, book, task, columns }) shows the lesson over the current screen. */
  function open({ mission, book, task, columns }) {
    const problem = firstProblem(mission, book, task);
    if (!problem) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'explain';
    dialog.setAttribute('aria-label', 'Pip explains what went wrong');
    dialog.innerHTML = '<button class="explain-close">✕ Back to my work</button><div class="screen"></div>';
    document.body.appendChild(dialog);
    dialog.addEventListener('close', () => { XQTour.stop(); dialog.remove(); });
    dialog.querySelector('.explain-close').addEventListener('click', () => dialog.close());
    dialog.showModal();
    const tour = teacher(skillOf(mission, problem.target)).lesson(mission, book, problem.target, problem.issue, columns);
    tour.chapters[0].goal = task.text;
    XQTour.start({
      container: dialog.querySelector('.screen'),
      tour,
      chapterId: 'help',
      doneLabel: 'Let me fix it',
      onDone: () => dialog.close()
    });
  }

  // "Watch Pip do it" for a button task: the mistake walkthrough's steps, done click by click.
  function demo(level, id, seed) {
    const mission = XQMission.create(level, 'guided', seed);
    const index = mission.tasks.findIndex(t => t.demo === id);
    const task = mission.tasks[index], target = task.targets[0];
    const skill = teacher(skillOf(mission, target));
    // Formula walkthroughs need the sheet's numbers; button walkthroughs draw their own screens.
    const sheets = skill.lesson === lesson ? XQPractice.makeSheets(mission) : { [mission.taskSheet]: {} };
    const tour = skill.lesson({ ...mission }, { charts: [], pivots: [], names: {}, tables: {}, sheets }, target, '', level.guided.colWidths);
    const chapter = tour.chapters[0], steps = chapter.steps;
    chapter.id = id;
    chapter.title = `Task ${index + 1}: ${task.title}`;
    chapter.goal = task.text;
    steps[0].say = `Pip here! Watch me do Task ${index + 1}: ${task.title}. Then you do it.`;
    const more = task.targets.length > 1 ? ` The other yellow cells work the same way, one row or column along.` : '';
    steps[steps.length - 1].say = `That is it.${more} Now you try Task ${index + 1}.`;
    steps.forEach((step, i) => {
      if (!i || i === steps.length - 1 || !step.point) return;
      const range = String((steps[i + 1].show || {}).range || '').split(':');
      step.do = step.point.startsWith('cell:') && range.length === 2 && range[0] !== range[1] ? { drag: range } : { click: step.point };
    });
    return tour;
  }

  window.XQExplain = { open, lesson, ideal, firstProblem, skillOf, teacher, demo };
})();
