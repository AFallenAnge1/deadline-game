/*
 * Conditional Formatting on the pretend Excel: the menu and its little windows, the colouring,
 * the "Try it" round, and Pip's explanation of a mistake.
 */
(function () {
  'use strict';

  const F = XQFormula;
  const { cellsOf, covered, coloured, wanted, rowFormula } = XQCheckers.cf;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const MENU = {
    root: [['highlight', 'Highlight Cells Rules ▸'], ['topmenu', 'Top/Bottom Rules ▸'], ['bars', 'Data Bars ▸'], ['new', 'New Rule…'], ['clear', 'Clear Rules']],
    highlight: [['greater', 'Greater Than…'], ['less', 'Less Than…'], ['dup', 'Duplicate Values…']],
    topmenu: [['top', 'Top 10 Items…']],
    bars: [['bar', 'Blue Data Bar']]
  };
  const DIALOGS = {
    greater: ['Greater Than', 'Format cells that are GREATER THAN:'],
    less: ['Less Than', 'Format cells that are LESS THAN:'],
    dup: ['Duplicate Values', 'Format cells that contain duplicate values.'],
    top: ['Top 10 Items', 'Format cells that rank in the TOP:'],
    new: ['New Formatting Rule', 'Use a formula. Format values where this formula is true:']
  };

  const bar = () => '<div class="xl-cfbar"><span>Styles</span><button type="button" data-t="cf">▤ Conditional Formatting ▾</button></div>';

  // `live` gives the dialog a real input box; Pip's lessons only show what is in it.
  function overlay(menu, dialog, live) {
    if (dialog) {
      const [title, prompt] = DIALOGS[dialog.kind];
      const box = dialog.kind === 'dup' ? '' : (live
        ? `<input data-t="dlg:input" aria-label="${esc(prompt)}" autocomplete="off" spellcheck="false" value="${esc(dialog.value || '')}">`
        : `<span class="cf-input" data-t="dlg:input">${esc(dialog.value || '')}</span>`);
      return `<div class="cf-dialog" role="dialog" aria-label="${title}"><strong>${title}</strong><label>${prompt}${box}</label>
        <small>with Light Red Fill</small><div><button type="button" data-t="dlg:ok">OK</button><button type="button" data-t="dlg:cancel">Cancel</button></div></div>`;
    }
    if (!menu) return '';
    const column = (items, open) => `<div class="cf-column">${items.map(([id, name]) =>
      `<button type="button" data-t="cf:${id}" class="${id === open ? 'on' : ''}">${name}</button>`).join('')}</div>`;
    return `<div class="cf-menu">${column(MENU.root, menu)}${MENU[menu] && menu !== 'root' ? column(MENU[menu]) : ''}</div>`;
  }

  // What the rules do to each cell: { classes, extra } for the grid.
  function paint(rules, cells, sheet) {
    const out = {};
    const at = ref => out[ref] = out[ref] || { classes: '', extra: '' };
    for (const rule of rules) {
      if (rule.type === 'dataBar') {
        const area = covered(rule);
        const max = Math.max(1, ...area.map(ref => Number((cells[ref] || {}).v) || 0));
        for (const ref of area) {
          const v = Number((cells[ref] || {}).v) || 0;
          if (v > 0) at(ref).extra = `<i class="databar" style="width:${Math.round(v / max * 90)}%"></i>`;
        }
      } else for (const ref of coloured(rule, cells, sheet)) at(ref).classes = 'cf';
    }
    return out;
  }

  // The rule a menu choice makes, or null if what was typed makes no sense.
  function makeRule(kind, value, range) {
    const ranges = [range];
    if (kind === 'bar') return { ranges, type: 'dataBar', formulas: [] };
    if (kind === 'dup') return { ranges, type: 'duplicateValues', formulas: [] };
    const text = value.trim().replace(/^=/, '');
    if (kind === 'top') {
      return /^\d+$/.test(text) && Number(text) > 0 ? { ranges, type: 'top10', rank: Number(text), formulas: [] } : null;
    }
    if (!text || (text.match(/"/g) || []).length % 2) return null;
    if (kind === 'new') return value.trim().startsWith('=') ? { ranges, type: 'expression', formulas: [text] } : null;
    const number = Number(text.replace(/[$,]/g, ''));
    const formula = /[A-Za-z]/.test(text) ? text.toUpperCase() : String(number);
    return formula === 'NaN' ? null : { ranges, type: 'cellIs', operator: kind === 'less' ? 'lessThan' : 'greaterThan', formulas: [formula] };
  }

  const blockOf = (from, to) => {
    const a = F.parseCell(from), b = F.parseCell(to);
    const first = F.numToCol(Math.min(a.col, b.col)) + Math.min(a.row, b.row);
    const last = F.numToCol(Math.max(a.col, b.col)) + Math.max(a.row, b.row);
    return first === last ? first : `${first}:${last}`;
  };
  const absolute = ref => ref.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2');

  /* ---------- "Try it" ---------- */
  const books = {}; // the player's rules, kept per mission while the game is open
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
    const rules = books[mission.id] = books[mission.id] || [];
    const sheet = mission.taskSheet;
    const cells = {};
    for (const [ref, c] of Object.entries(mission.taskCells)) if (c.v !== undefined) cells[ref] = { v: c.v, s: c.s };
    const me = live = { from: 'A1', to: 'A1', dragging: null, menu: null, dialog: null, hints: 0 };

    container.innerHTML = `<div class="pip-talk try-talk">
        <div class="try-pip">${options.pip}</div>
        <div class="try-body">
          <div class="pip-count">Your turn · task ${index + 1} of ${mission.tasks.length} · no glowing spots</div>
          <p class="pip-say"><strong>${esc(task.title)}.</strong> ${esc(task.text)}</p>
          <div class="try-feedback" aria-live="polite"></div>
          <div class="try-hints"></div>
          <div class="pip-buttons">
            <button class="try-hint">💡 Hint (free)</button>
            <button class="try-demo">👀 Watch Pip again</button>
            <button class="try-reset">Clear my rules</button>
            <button class="showme try-why" hidden>🧑‍🏫 Pip, show me what went wrong</button>
            <span class="try-next"></span>
          </div>
        </div>
      </div>
      <div class="stage"><div class="xl">${XQXl.frame({
        title: 'Practice.xlsx - Excel (pretend)', banner: bar(),
        formula: '<span class="xl-formula"></span>', grid: '', tabs: [sheet], tab: sheet
      })}<div class="cf-layer"></div></div></div>`;

    const $ = s => container.querySelector(s);
    const box = $('.xl-grid'), layer = $('.cf-layer');
    const cols = options.columns.map((w, i) => [F.numToCol(i + 1), Math.round(w * 7) + 8]);
    const rows = Array.from({ length: Math.max(...Object.keys(cells).map(r => F.parseCell(r).row)) + 1 }, (_, i) => i + 1);

    function draw() {
      const at = [box.scrollTop, box.scrollLeft];
      const look = paint(rules, cells, sheet);
      const picked = cellsOf(blockOf(me.from, me.to));
      XQXl.paint(box, XQXl.grid({
        cols, rows,
        cell: ref => {
          const c = cells[ref];
          const style = c && c.s;
          const classes = [
            style === 'title' || style === 'label' ? 'bold' : '',
            c && typeof c.v === 'number' ? 'num' : '',
            (look[ref] || {}).classes || '',
            picked.includes(ref) ? (picked.length > 1 ? 'range' : 'active') : ''
          ].filter(Boolean).join(' ');
          return { text: c ? XQPractice.display(style, c) : '', classes, extra: (look[ref] || {}).extra };
        }
      }));
      [box.scrollTop, box.scrollLeft] = at;
      $('.xl-name').textContent = blockOf(me.from, me.to);
      $('.xl-formula').textContent = String((cells[me.from] || {}).v ?? '');
    }
    function layers() {
      layer.innerHTML = overlay(me.menu, me.dialog, true);
      const input = layer.querySelector('input');
      if (input) input.focus({ preventScroll: true });
    }

    function tell(html, good) {
      $('.try-why').hidden = true;
      const feedback = $('.try-feedback');
      feedback.innerHTML = html;
      feedback.className = 'try-feedback' + (html ? (good ? ' good' : ' bad') : '');
    }

    function judge(quiet) {
      $('.try-next').innerHTML = '';
      const area = cellsOf(task.targets[0].range);
      if (!rules.some(r => covered(r).some(c => area.includes(c)))) return tell('');
      const book = { sheets: { [sheet]: cells }, formats: { [sheet]: rules }, names: {}, tables: {} };
      const result = XQCheckers.cf.check(book, { ...mission, tasks: [task] }).tasks[0];
      if (result.ok) {
        tell('✓ <strong>You did it!</strong> The right cells light up by themselves.', true);
        for (const b of options.buttons) {
          const el = document.createElement('button');
          el.textContent = b.label;
          if (b.primary) el.className = 'primary';
          el.addEventListener('click', b.go);
          $('.try-next').appendChild(el);
        }
        if (!quiet) XQSound.play('solved');
        return options.onSolved(index);
      }
      if (!quiet) XQSound.play('wrong');
      if (!quiet && options.onMiss) options.onMiss();
      tell(`<div><code>${esc(task.targets[0].range)}</code> ${esc(result.issues[0].text)}</div>`);
      const why = $('.try-why');
      why.hidden = false;
      why.onclick = () => XQExplain.open({ mission, book, task, columns: options.columns });
    }

    function add(kind, value) {
      const rule = makeRule(kind, value || '', blockOf(me.from, me.to));
      if (!rule) {
        XQSound.play('wrong');
        return tell(kind === 'new' ? 'Excel needs a formula that starts with = . Check your quote marks too.' : 'Type a number, or click the cell that holds it.');
      }
      rules.push(rule);
      me.menu = me.dialog = null;
      layers();
      draw();
      judge();
    }

    function choose(id) {
      if (id === 'cf') me.menu = me.menu ? null : 'root';
      else if (id.startsWith('cf:')) {
        const choice = id.slice(3);
        if (MENU[choice]) me.menu = choice;
        else if (choice === 'bar') return add('bar');
        else if (choice === 'clear') {
          const picked = cellsOf(blockOf(me.from, me.to));
          for (let i = rules.length - 1; i >= 0; i--) if (covered(rules[i]).some(c => picked.includes(c))) rules.splice(i, 1);
          me.menu = null;
          draw();
          judge(true);
        } else {
          me.menu = null;
          me.dialog = { kind: choice, value: choice === 'top' ? '10' : '' };
        }
      } else if (id === 'dlg:ok') {
        const input = layer.querySelector('input');
        return add(me.dialog.kind, input ? input.value : '');
      } else if (id === 'dlg:cancel') me.dialog = null;
      else return;
      layers();
    }

    $('.xl').addEventListener('click', e => {
      const hit = e.target.closest('button[data-t]');
      if (hit) choose(hit.dataset.t);
    });
    $('.xl').addEventListener('keydown', e => {
      if (e.key === 'Enter' && me.dialog && e.target.tagName === 'INPUT') choose('dlg:ok');
      if (e.key === 'Escape') { me.menu = me.dialog = null; layers(); }
    });
    box.addEventListener('pointerdown', e => {
      const hit = e.target.closest('[data-t^="cell:"]');
      if (!hit) return;
      e.preventDefault();
      const ref = hit.dataset.t.slice(5);
      // With a rule window open, clicking a cell writes its address into the box, as in Excel.
      const input = layer.querySelector('input');
      if (me.dialog && input) {
        input.value = me.dialog.kind === 'new' ? (input.value || '=') + ref : '=' + absolute(ref);
        input.focus({ preventScroll: true });
        return;
      }
      me.menu = null;
      layers();
      me.dragging = ref;
      me.from = me.to = ref;
      draw();
    });
    box.addEventListener('pointerover', e => {
      const cell = me.dragging && e.target.closest('[data-t^="cell:"]');
      if (!cell || cell.dataset.t.slice(5) === me.to) return;
      me.to = cell.dataset.t.slice(5);
      draw();
    });
    me.onUp = () => { me.dragging = null; };
    document.addEventListener('pointerup', me.onUp);

    $('.try-hint').addEventListener('click', () => {
      me.hints = Math.min(task.hints.length, me.hints + 1);
      $('.try-hints').innerHTML = `<p class="hint">💡 ${esc(task.hints[me.hints - 1])}</p>`;
      $('.try-hint').disabled = me.hints === task.hints.length;
    });
    $('.try-demo').addEventListener('click', () => options.onDemo(task.demo));
    $('.try-reset').addEventListener('click', () => {
      const area = cellsOf(task.targets[0].range);
      for (let i = rules.length - 1; i >= 0; i--) if (covered(rules[i]).some(c => area.includes(c))) rules.splice(i, 1);
      me.menu = me.dialog = null;
      layers();
      draw();
      judge(true);
    });

    draw();
    const heading = Object.keys(cells).find(r => String(cells[r].v).startsWith(`Task ${index + 1}:`));
    // A task can format cells that sit above its own heading.
    const first = Math.min(F.parseCell(heading).row, F.parseCell(task.targets[0].range.split(':')[0]).row - 1);
    box.scrollTop = Math.max(0, box.querySelector(`[data-t="row:${first}"]`).offsetTop - box.querySelector('th.corner').offsetHeight);
    judge(true);
  }

  /* ---------- Pip explains a mistake ---------- */
  // Same arguments as XQExplain.lesson; returns a walkthrough for the tour player.
  function lesson(mission, book, target, issue, columns) {
    const sheet = mission.taskSheet;
    const cells = book.sheets[sheet];
    const area = cellsOf(target.range);
    const rules = (book.formats || {})[sheet] || [];
    const others = rules.filter(r => !covered(r).some(c => area.includes(c)));
    const mine = rules.filter(r => !others.includes(r));
    const { kind, ref } = target.rule;
    const steps = [];
    const keys = list => list.map(r => `${sheet}!${r}`);
    const say = (text, o = {}) => steps.push({
      say: text,
      point: o.point,
      happy: !!o.happy,
      show: { sheet, rules: o.rules || others, range: o.range || null, menu: o.menu || null, dialog: o.dialog || null, glow: keys(o.glow || []), bad: keys(o.bad || []) }
    });

    const does = new Set(mine.flatMap(r => coloured(r, cells, sheet)));
    const should = kind === 'bars' ? [] : wanted(mission, target);
    const extra = [...does].filter(c => !should.includes(c));
    const missed = should.filter(c => !does.has(c));
    say(`Let's look at ${target.range} together. ${issue}`, { rules: others.concat(mine), range: target.range, point: `cell:${area[0]}` });
    if (mine.length && kind !== 'bars' && (extra.length || missed.length)) {
      say(`${extra.length ? 'The red ones are coloured but should stay plain. ' : ''}${missed.length ? 'The yellow ones should be coloured and are not.' : ''}`,
        { rules: others.concat(mine), bad: extra, glow: missed, point: `cell:${extra[0] || missed[0]}` });
    }
    if (mine.length) say('First we sweep away the old rule, so the two do not pile up: Conditional Formatting, then Clear Rules.', { rules: others.concat(mine), range: target.range, menu: 'root', point: 'cf:clear' });

    say(`Now select ${target.range}: hold the mouse on ${area[0]} and drag to ${area[area.length - 1]}.`, { range: target.range, point: `cell:${area[0]}` });
    say('Open Conditional Formatting, on the Home tab.', { range: target.range, point: 'cf' });

    let value = '';
    if (kind === 'bars') {
      say('Go to Data Bars, and pick the blue one.', { range: target.range, menu: 'bars', point: 'cf:bar' });
    } else {
      const path = { less: ['highlight', 'less'], greater: ['highlight', 'greater'], duplicates: ['highlight', 'dup'], top: ['topmenu', 'top'], row: ['root', 'new'] }[kind];
      const choice = path[1];
      const dialogKind = { dup: 'dup' }[choice] || choice;
      const name = MENU[path[0]].find(m => m[0] === choice)[1].replace('…', '');
      say(path[0] === 'root' ? 'Choose New Rule, so we can write our own test.' : `Go to ${MENU.root.find(m => m[0] === path[0])[1].replace(' ▸', '')}, then ${name}.`,
        { range: target.range, menu: path[0], point: `cf:${choice}` });
      if (kind === 'less' || kind === 'greater') value = '=' + absolute(ref);
      if (kind === 'top') value = '3';
      if (kind === 'row') value = '=' + rowFormula(mission, target);
      const why = {
        less: `Do not type the number. Click ${ref}, which holds it, so the rule follows if it changes.`,
        greater: `Do not type the number. Click ${ref}, which holds it, so the rule follows if it changes.`,
        top: 'Change the 10 to a 3, because we only want the top three.',
        duplicates: 'Nothing to type. Excel finds the repeats by itself.',
        row: `Type this formula. The $ holds the column still, while the row number moves down with each row. In real Excel, also click Format and pick a fill colour.`
      }[kind];
      say(why, { range: target.range, dialog: { kind: dialogKind, value }, point: 'dlg:input' });
      say('Press OK.', { range: target.range, dialog: { kind: dialogKind, value }, point: 'dlg:ok' });
    }
    const made = makeRule(kind === 'duplicates' ? 'dup' : (kind === 'bars' ? 'bar' : (kind === 'row' ? 'new' : kind)), value, target.range);
    say('See how the right cells light up by themselves. Now close this and do it yourself.', { rules: others.concat(made), happy: true, point: `cell:${area[0]}` });

    const tour = {
      cf: true, scroll: true, tabs: [sheet],
      sheets: {
        [sheet]: {
          cols: columns.map((w, i) => [F.numToCol(i + 1), Math.round(w * 7) + 8]),
          rows: Array.from({ length: Math.max(...Object.keys(mission.taskCells).map(r => F.parseCell(r).row)) }, (_, i) => i + 1),
          cells: Object.fromEntries(Object.entries(cells).map(([r, c]) => [r, c.v])),
          styles: Object.fromEntries(Object.entries(mission.taskCells).map(([r, c]) => [r, c.s]))
        }
      },
      chapters: [{ id: 'help', title: `Pip helps with ${target.range}`, sheet, steps }]
    };
    return tour;
  }

  window.XQCf = { bar, overlay, paint, makeRule, practice, stop, lesson };
})();
