/*
 * "Pip shows you": a guide character on a pretend Excel screen. The player does each click.
 * The words and steps live in /levels (see level1-tour.js).
 *
 * step = { say, point?, show?:effects, do?:{click|key|type|fill|drag|move|edit}, then?:effects }
 * edit: [ref, text] opens the cell for real (F2, double-click or typing) until it reads text.
 * effects = { sheet, active, edit, formula, range, values, glow, bar, saved }
 */
(function () {
  'use strict';

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // "[[F4]]" in any instruction becomes a keyboard key.
  const rich = s => esc(s).replace(/\[\[(.+?)\]\]/g, '<kbd>$1</kbd>');
  const VOICE_KEY = 'excelQuest.voice';

  const PIP = `<svg viewBox="0 0 64 84" width="60" height="79" aria-hidden="true">
    <g class="leg left"><path d="M24 62v14" /><path d="M24 77h-7" /></g>
    <g class="leg right"><path d="M40 62v14" /><path d="M40 77h7" /></g>
    <path class="arm" d="M11 40 L2 24" /><circle class="hand" cx="2" cy="23" r="3.5" />
    <path class="arm" d="M53 42 L61 52" />
    <rect class="body" x="10" y="14" width="44" height="50" rx="10" />
    <path class="shine" d="M10 30h44M10 47h44M32 47v17" />
    <circle cx="24" cy="31" r="7" fill="#fff" /><circle cx="42" cy="31" r="7" fill="#fff" />
    <circle class="eye" cx="22.5" cy="30" r="3.2" /><circle class="eye" cx="40.5" cy="30" r="3.2" />
    <path class="mouth" d="M24 45q9 8 18 0" />
    <path class="arm" d="M32 14V6" /><circle cx="32" cy="5" r="4" fill="#ffe66d" stroke="#14213d" stroke-width="2" />
  </svg>`;

  let session = null;

  function stop() {
    if (!session) return;
    document.removeEventListener('keydown', session.onKey, true);
    document.removeEventListener('pointerup', session.onUp);
    document.removeEventListener('pointercancel', session.onCancel);
    window.removeEventListener('resize', session.onResize);
    clearTimeout(session.timer);
    clearTimeout(session.walkTimer);
    if (window.speechSynthesis) {
      hush();
      speechSynthesis.removeEventListener('voiceschanged', session.onVoices);
    }
    session = null;
  }

  // A cartoon sound comes from raising the pitch of an ordinary voice.
  const STYLES = {
    cartoon: { name: 'Cartoon guide', pitch: 1.35, rate: 0.9 },
    bubbly: { name: 'Extra bubbly', pitch: 1.65, rate: 0.95 },
    teacher: { name: 'Calm teacher', pitch: 1.1, rate: 0.85 },
    natural: { name: 'No effect', pitch: 1, rate: 0.9 }
  };
  const NAME_KEY = 'excelQuest.voiceName';
  const STYLE_KEY = 'excelQuest.voiceStyle';
  const read = key => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* storage blocked */ } };

  const englishVoices = () => speechSynthesis.getVoices().filter(v => v.lang.startsWith('en'));

  // The voices chosen for Pip. All are Microsoft Edge online voices.
  const KEEP = ['Brian', 'Andrew', 'Christopher'];
  const online = first => englishVoices().find(v => v.name.startsWith(`Microsoft ${first} Online`));
  const firstName = voice => voice.name.split(' ')[1];

  // Brian unless the player picked another. Offline, or outside Edge, a voice on this computer stands in.
  function chosenVoice() {
    if (navigator.onLine) {
      const picked = KEEP.map(online).find(v => v && v.name === read(NAME_KEY));
      const voice = picked || online('Brian');
      if (voice) return voice;
    }
    const local = englishVoices().filter(v => v.localService);
    return local.find(v => /\bmark\b/i.test(v.name)) || local[0] || null;
  }

  const TEST_LINE = 'Hi, I\'m Pip! Let\'s add up some numbers, one cell at a time.';

  // What is actually said: symbols turned into words. Audio files are named after this text.
  const spoken = text => text.replace(/\[\[|\]\]/g, '')
    .replace(/SUMIFS/g, 'sum ifs')
    .replace(/XLOOKUP/g, 'X lookup')
    .replace(/>=/g, ' greater than or equal to ')
    .replace(/<=/g, ' less than or equal to ')
    .replace(/ = \./g, ' an equals sign.')
    .replace(/ \) \./g, ' a closing bracket.')
    .replace(/&/g, ' the and sign ')
    .replace(/\*/g, ' star ')
    .replace(/↓/g, 'down arrow')
    .replace(/\$/g, ' dollar ')
    .replace(/\s+/g, ' ').trim();

  function lineId(text) {
    let hash = 2166136261;
    for (const ch of spoken(text)) hash = Math.imul(hash ^ ch.codePointAt(0), 16777619) >>> 0;
    return hash.toString(16).padStart(8, '0');
  }

  // Audio made ahead of time by tools/make-pip-voice.ps1 (see audio/pip/lines.js).
  const recordings = () => ((window.XQ_PIP_AUDIO && window.XQ_PIP_AUDIO.voices) || []).filter(v => v.files.length);
  const recordedValue = v => `recorded:${v.name}`;
  const brian = () => recordings().find(v => v.name === 'Brian');
  function pickedRecording() {
    const saved = read(NAME_KEY);
    // Nothing chosen yet, or the browser's own Brian chosen before there was a recording.
    if (!saved || /^Microsoft Brian /.test(saved)) return brian();
    return recordings().find(v => recordedValue(v) === saved);
  }
  // Playback speed for each recorded voice (1 = as recorded), aiming at about 150 words a minute.
  // The pitch stays the same. A voice not listed here gets 0.9.
  const RECORDED_SPEED = { Brian: 0.82, Jessica: 0.93, Alice: 0.9, 'Veda Sky': 0.8, Hope: 0.8 };
  let player = null;

  function hush() {
    if (player) { player.pause(); player = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
  }

  function speak(text, test) {
    hush();
    if (!test && (!session || !session.voice)) return;
    const audio = pickedRecording();
    if (audio && audio.files.includes(lineId(text))) {
      if (session) session.waiting = false;
      player = new Audio(`${audio.folder}/${lineId(text)}.mp3`);
      player.playbackRate = RECORDED_SPEED[audio.name] || 0.9;
      player.play().catch(() => { /* the browser blocks sound until the first click */ });
      return;
    }
    // No recording for this line (its wording changed, say): a browser voice reads it instead.
    if (!window.speechSynthesis) return;
    const voice = chosenVoice();
    // The online voices can arrive after the first line; remember to say it again if so.
    if (session) session.waiting = !voice || (voice.localService && navigator.onLine);
    if (!voice) return;
    const style = STYLES[read(STYLE_KEY)] || STYLES.cartoon;
    const line = new SpeechSynthesisUtterance(spoken(text));
    line.voice = voice;
    line.lang = voice.lang;
    line.pitch = style.pitch;
    line.rate = style.rate;
    speechSynthesis.speak(line);
  }

  function fillVoicePanel(panel) {
    const picked = pickedRecording();
    const useRecording = !!picked;
    const current = useRecording ? null : chosenVoice();
    const option = (value, label, on) => `<option value="${esc(value)}"${on ? ' selected' : ''}>${esc(label)}</option>`;
    const list = navigator.onLine ? KEEP.filter(n => !(n === 'Brian' && brian())).map(online).filter(Boolean) : [];
    const options = recordings().slice().sort((a, b) => Number(b === brian()) - Number(a === brian())).map(v => option(recordedValue(v), `${v.name} (recorded)`, v === picked)).join('') +
      list.map(v => option(v.name, firstName(v), current && v.name === current.name)).join('');
    const style = STYLES[read(STYLE_KEY)] ? read(STYLE_KEY) : 'cartoon';
    let note = 'Pip\'s lines are sent over the internet to be spoken. Your workbooks are never sent.';
    if (useRecording) note = 'Recorded voice: plays from files on your computer. Style has no effect on it.';
    else if (!list.length) note = 'Pip\'s online voices need Microsoft Edge and the internet. A voice on this computer is standing in.';
    panel.innerHTML = `<label>Voice <select class="pip-voice-name">${options || option('', 'Computer voice', true)}</select></label>
      <label>Style <select class="pip-voice-style"${useRecording ? ' disabled' : ''}>${Object.entries(STYLES).map(([id, s]) => option(id, s.name, id === style)).join('')}</select></label>
      <button class="pip-voice-test">▶ Test</button>
      <small>${note}</small>`;
  }

  function stateAt(chapter, index) {
    const state = { sheet: chapter.sheet, active: null, edit: null, formula: '', range: null, values: {}, glow: [], bar: false, saved: false, mark: null, bad: [], menu: null, dialog: null, rules: [], pivot: null, chart: null, ops: [], panel: null };
    const apply = fx => {
      if (!fx) return;
      for (const [k, v] of Object.entries(fx)) {
        if (k === 'values') Object.assign(state.values, v); else if (k === 'op') state.ops = [...state.ops, v]; else state[k] = v;
      }
    };
    chapter.steps.slice(0, index).forEach(s => { apply(s.show); apply(s.then); });
    apply(chapter.steps[index].show);
    return { state, apply };
  }

  const parse = ref => XQFormula.parseCell(ref);
  function inRange(ref, range) {
    if (!range) return false;
    const [a, b] = range.split(':').map(parse);
    const c = parse(ref), z = b || a;
    return c.row >= a.row && c.row <= z.row && c.col >= a.col && c.col <= z.col;
  }

  const sheetOf = (tour, chapter, name) => (chapter.sheets && chapter.sheets[name]) || tour.sheets[name];

  function screenHtml(tour, chapter, state, step) {
    const sheet = sheetOf(tour, chapter, state.sheet);
    // A whole walkthrough, or just one chapter of it, can be about formatting or charts.
    const formatting = tour.cf || chapter.cf;
    const charting = tour.chart || chapter.chart;
    // Formatting lessons colour cells by rule, so they need the values as numbers.
    const look = formatting ? XQCf.paint(state.rules, Object.fromEntries(Object.entries(sheet.cells).map(([r, v]) => [r, { v }])), state.sheet) : {};
    const onReport = tour.pivot && state.sheet === 'Report';
    // Formatting and table walkthroughs replay their button presses on the starting sheet.
    const worked = tour.tools && XQTools.run(sheet.state || XQTools.from(sheet.cells, sheet.cols), state.ops);
    const grid = tour.tools ? XQTools.view(worked, { range: state.range, active: (state.active || '').split('!')[1] }) : onReport ? XQPivot.view(tour.pivot, state.pivot || XQPivot.blank(), state.menu) : XQXl.grid({
      cols: sheet.cols,
      rows: sheet.rows,
      cell: (ref, row) => {
        const key = state.sheet + '!' + ref;
        const editing = state.edit === key;
        let text = key in state.values ? state.values[key] : (sheet.cells[ref] || '');
        if (editing) text = state.formula;
        else if (sheet.styles && typeof text === 'number') text = XQPractice.display(sheet.styles[ref], { v: text });
        const classes = [
          (sheet.yellow || []).includes(ref) ? 'yellow' : '',
          row === 1 && sheet.header && sheet.cells[ref] ? 'head' : '',
          state.active === key ? 'active' : '',
          editing ? 'editing' : '',
          state.sheet !== (state.edit || '').split('!')[0] || !editing ? (inRange(ref, state.range) ? 'range' : '') : '',
          state.glow.includes(key) ? 'glow' : '',
          state.bad.includes(key) ? 'wrong' : '',
          (look[ref] || {}).classes || '',
          typeof sheet.cells[ref] === 'number' && (formatting || charting) ? 'num' : ''
        ].filter(Boolean).join(' ');
        const extra = step.do && step.do.fill && state.active === key ? '<span class="handle" data-t="handle"></span>' : '';
        return { text, classes, extra: extra + ((look[ref] || {}).extra || '') };
      }
    });

    const activeRef = (state.edit || state.active || '').split('!')[1] || '';
    // `mark` shows a formula in the bar with one piece highlighted, without putting the cell into editing.
    const bar = state.edit || state.mark ? state.formula : (state.active ? (state.values[state.active] || sheet.cells[activeRef] || '') : '');
    const [from, to] = state.mark || [0, 0];
    const barHtml = to > from ? `${esc(bar.slice(0, from))}<mark>${esc(bar.slice(from, to))}</mark>${esc(bar.slice(to))}` : esc(bar);
    return XQXl.frame({
      title: 'Practice.xlsx - Excel (pretend)',
      save: `<span data-t="save" class="xl-save">${state.saved ? '✓ Saved' : '💾 Not saved'}</span>`,
      banner: (state.bar ? '<div class="xl-protected">⚠ PROTECTED VIEW &nbsp; Files from the internet open read-only. <span class="xl-enable" data-t="bar">Enable Editing</span></div>' : '') + (formatting ? XQCf.bar() : '') + (tour.pivot ? XQPivot.bar(tour.more) : '') + (charting ? XQChart.bar(tour.more) : '') + (tour.tools ? XQTools.bar(tour.tools, state.panel, worked) : ''),
      name: activeRef,
      formula: `<span class="xl-formula" data-t="fbar">${barHtml}</span>`,
      grid,
      tabs: tour.tabs,
      tab: state.sheet
    }) + (formatting ? XQCf.overlay(state.menu, state.dialog) : '') + (charting && state.chart ? XQChart.box(state.chart) : '');
  }
  function controlsHtml(step) {
    const d = step.do || {};
    if (d.key) {
      const keys = d.key.split('+').map(k => `<kbd>${esc(k)}</kbd>`).join(' + ');
      return `<button class="keys" data-act="key">${keys}</button> <small>Press it on your keyboard, or click this button.</small>`;
    }
    if (d.type) {
      return `<label class="typing">Type <code>${esc(d.type)}</code> <input id="pip-type" autocomplete="off" spellcheck="false" size="${Math.max(8, d.type.length + 3)}"></label>`;
    }
    if (d.edit) return `<span class="turn">✍️ Your turn: double-click ${esc(d.edit[0])} (or press <kbd>F2</kbd>), fix it, then press <kbd>Enter</kbd>.</span>`;
    if (d.click) return '<span class="turn">👆 Your turn: click the glowing spot.</span>';
    if (d.fill) return `<span class="turn">✊ Your turn: hold the little square, drag ${d.across ? 'right' : 'down'}, let go.</span>`;
    if (d.move) return `<span class="turn">✊ Your turn: hold ${esc(d.move[0].split(':')[1])}, drag it into the ${esc({ rows: 'Rows', cols: 'Columns', values: 'Values', filters: 'Filters' }[d.move[1].split(':')[1]])} box, let go.</span>`;
    if (d.drag) return `<span class="turn">✊ Your turn: hold on ${esc(d.drag[0])}, drag to ${esc(d.drag[1])}, let go.</span>`;
    return '';
  }

  /*
   * start({ container, tour, chapterId, onDone(chapterId), doneLabel })
   */
  function start(options) {
    stop();
    const { container, tour, chapterId, onDone, doneLabel } = options;
    const chapter = tour.chapters.find(c => c.id === chapterId);
    let voice = false;
    try { voice = localStorage.getItem(VOICE_KEY) === '1'; } catch (e) { /* storage blocked */ }
    session = { voice, index: 0, busy: false };

    container.innerHTML = `<div class="pip-talk">
        <div class="pip-count"></div>
        <button class="link pip-voice-open">⚙ Change voice</button>
        <button class="link pip-voice"></button>
        <div class="pip-voice-panel" hidden></div>
        <p class="pip-goal" hidden></p>
        <p class="pip-say" aria-live="polite"></p>
        <div class="pip-controls"></div>
        <p class="pip-note" aria-live="polite"></p>
        <div class="pip-buttons"><button class="pip-back">← Back</button><button class="pip-help">Do it for me</button><button class="primary pip-next"></button></div>
      </div>
      <div class="stage"><div class="xl"></div><div class="pip">${PIP}</div></div>`;

    const $ = s => container.querySelector(s);
    const stage = $('.stage'), screen = $('.xl'), pip = $('.pip');
    const current = () => chapter.steps[session.index];
    const targetOf = step => {
      const d = step.do || {};
      if (d.edit) return `cell:${d.edit[0]}`;
      return d.click || (d.fill ? 'handle' : (d.move ? d.move[0] : (d.drag ? `cell:${d.drag[0]}` : step.point)));
    };
    const find = t => t && screen.querySelector(`[data-t="${t}"]`);

    const mine = session;
    function walk() {
      // A late resize event can arrive after the player has left this walkthrough.
      if (session !== mine) return;
      const step = current();
      const target = find(targetOf(step));
      const box = stage.getBoundingClientRect();
      // Pip keeps to his own lane beside the pretend window (.stage padding), level with what
      // he points at, so he never covers any words.
      let y = box.height - 130;
      if (target) {
        const r = target.getBoundingClientRect();
        y = targetOf(step) === 'fbar' || targetOf(step) === 'save' ? r.bottom - box.top + 4 : r.top + r.height / 2 - box.top - 30;
      }
      // Toolbar buttons sit above the sheet: wait just under them instead of on top of the others.
      if (target && target.closest('.xl-cfbar')) y = screen.querySelector('.xl-bar').getBoundingClientRect().bottom - box.top + 28;
      y = Math.max(0, Math.min(y, box.height - 106));
      pip.style.transform = `translateY(${y}px)`;
      pip.classList.add('walking');
      clearTimeout(session.walkTimer);
      session.walkTimer = setTimeout(() => pip.classList.remove('walking'), 750);
    }

    let shown = chapter.sheet;
    function draw(state) {
      shown = state.sheet;
      screen.innerHTML = screenHtml(tour, chapter, state, current());
      const target = find(targetOf(current()));
      if (target) target.classList.add('target');
      const landing = current().do && current().do.move && find(current().do.move[1]);
      if (landing) landing.classList.add('target');
      // Long sheets: bring what is being talked about into view.
      const focus = tour.scroll && (screen.querySelector('td.target') || screen.querySelector('td.wrong, td.glow, td.range, td.active'));
      if (focus) screen.querySelector('.xl-grid').scrollTop = Math.max(0, focus.parentNode.offsetTop - 72);
    }
    function show(index) {
      clearTimeout(session.timer);
      session.index = index;
      session.busy = false;
      const step = current();
      draw(stateAt(chapter, index).state);
      $('.pip-count').textContent = `${chapter.title} · step ${index + 1} of ${chapter.steps.length}`;
      const goal = step.goal || chapter.goal;
      $('.pip-goal').hidden = !goal;
      $('.pip-goal').innerHTML = goal ? '<strong>Your task:</strong> ' + rich(goal) : '';
      $('.pip-say').innerHTML = rich(step.say);
      $('.pip-controls').innerHTML = controlsHtml(step);
      $('.pip-note').textContent = '';
      $('.pip-back').disabled = index === 0;
      $('.pip-help').hidden = !step.do;
      const last = index === chapter.steps.length - 1;
      $('.pip-next').hidden = !!step.do;
      $('.pip-next').textContent = last ? doneLabel : 'Next →';
      pip.classList.toggle('happy', !!step.happy);
      walk();
      const input = $('#pip-type');
      if (input) {
        input.focus({ preventScroll: true });
        input.addEventListener('input', () => {
          const clean = s => s.replace(/\s/g, '').replace(/[“”]/g, '"').toUpperCase();
          const typed = clean(input.value), wanted = clean(step.do.type);
          if (typed === wanted) succeed();
          else {
            // Sound once when the typing first goes wrong, not on every further letter.
            if (!wanted.startsWith(typed) && !$('.pip-note').textContent) XQSound.play('wrong');
            note(wanted.startsWith(typed) ? '' : 'Not quite. Compare it letter by letter, or press "Do it for me".');
          }
        });
      }
      speak(step.say);
    }

    function note(text, good) {
      const el = $('.pip-note');
      el.textContent = text;
      el.classList.toggle('good', !!good);
    }

    function oops(text) {
      XQSound.play('wrong');
      note(text);
      pip.classList.remove('shake');
      void pip.offsetWidth;
      pip.classList.add('shake');
    }

    function advance() {
      if (session.index < chapter.steps.length - 1) show(session.index + 1);
      else { stop(); onDone(chapterId); }
    }

    function succeed() {
      if (session.busy) return;
      session.busy = true;
      const step = current();
      const { state, apply } = stateAt(chapter, session.index);
      apply(step.then);
      draw(state);
      note('✓ Nice!', true);
      XQSound.play('good');
      session.timer = setTimeout(() => {
        if (session.index < chapter.steps.length - 1) show(session.index + 1);
        else { $('.pip-next').hidden = false; $('.pip-next').textContent = doneLabel; $('.pip-help').hidden = true; }
      }, 800);
    }

    // Editing inside a cell, as in Excel. `text` is what the box starts with.
    function openEdit(text) {
      const [ref, wanted] = current().do.edit;
      const td = find(`cell:${ref}`);
      if (!td || session.busy || td.querySelector('.xl-edit')) return;
      const index = session.index, before = td.textContent;
      const box = document.createElement('input');
      box.className = 'xl-edit';
      box.setAttribute('aria-label', `Editing ${ref}`);
      box.setAttribute('spellcheck', 'false');
      box.autocomplete = 'off';
      box.value = text === undefined ? before : text;
      td.textContent = '';
      td.appendChild(box);
      box.focus({ preventScroll: true });
      box.setSelectionRange(box.value.length, box.value.length);
      const bar = screen.querySelector('.xl-formula');
      bar.textContent = box.value;
      let done = false;
      const finish = keep => {
        if (done || session !== mine || session.index !== index) return;
        done = true;
        if (keep && box.value.trim() === wanted) return succeed();
        td.textContent = before;
        bar.textContent = before;
        if (keep) oops(`That reads "${box.value}". It should read "${wanted}". Open ${ref} and try again.`);
      };
      box.addEventListener('input', () => { bar.textContent = box.value; });
      box.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); finish(true); }
        else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
      });
      box.addEventListener('blur', () => { if (box.isConnected) finish(box.value !== before); });
    }
    let lastPress = -1000;
    screen.addEventListener('pointerdown', e => {
      const d = current().do;
      if (!d || !d.edit || session.busy || e.target.closest('.xl-edit')) return;
      const hit = e.target.closest('[data-t^="cell:"]');
      if (!hit) return;
      e.preventDefault();
      const open = screen.querySelector('.xl-edit');
      if (open) open.blur();
      if (hit.dataset.t !== `cell:${d.edit[0]}`) return oops(`Not that one. Double-click ${d.edit[0]}.`);
      // Two quick presses on the cell open it, like a double-click.
      if (e.timeStamp - lastPress < 500) openEdit();
      lastPress = e.timeStamp;
    });

    screen.addEventListener('click', e => {
      const d = current().do;
      if (!d || !d.click || session.busy) return;
      const hit = e.target.closest('[data-t]');
      if (hit && hit.dataset.t === d.click) succeed();
      else oops('Not that one. Click the glowing spot.');
    });
    // A mouse press counts straight away, so one click is enough even if the hand moves a little before letting go.
    screen.addEventListener('pointerdown', e => {
      const d = current().do;
      if (!d || !d.click || session.busy || e.pointerType === 'touch') return;
      const hit = e.target.closest('[data-t]');
      if (hit && hit.dataset.t === d.click) succeed();
    });
    screen.addEventListener('pointerdown', e => {
      const d = current().do || {};
      const hit = e.target.closest('[data-t]');
      // Touch screens keep sending events to the spot first touched; let them follow the finger instead.
      if (e.target.releasePointerCapture) { try { e.target.releasePointerCapture(e.pointerId); } catch (err) { /* nothing held */ } }
      if (d.fill && !session.busy) {
        // The fill square is tiny: anything pressed close to it counts, and a miss is explained.
        const square = screen.querySelector('[data-t="handle"]');
        const box = square && square.getBoundingClientRect();
        const near = box && Math.hypot(e.clientX - (box.left + box.width / 2), e.clientY - (box.top + box.height / 2)) <= 22;
        e.preventDefault();
        if (near) session.dragging = true;
        else if (!session.dragging) oops('Press and HOLD on the small green square in the corner of the glowing cell, then drag.');
      }
      else if (e.target.dataset.t === 'handle') { session.dragging = true; e.preventDefault(); }
      else if (d.move && !session.busy) {
        e.preventDefault();
        if (hit && hit.dataset.t === d.move[0]) session.dragging = true;
        else oops(`Hold the mouse button on ${d.move[0].split(':')[1]}.`);
      }
      else if (d.drag && !session.busy) {
        e.preventDefault();
        if (hit && hit.dataset.t === `cell:${d.drag[0]}`) session.dragging = true;
        else oops(`Start on ${d.drag[0]}: hold the mouse button down there.`);
      }
    });
    // Shade the cells being swept over, as Excel does.
    screen.addEventListener('pointerover', e => {
      const d = current().do || {};
      const cell = session.dragging && d.drag && e.target.closest('[data-t^="cell:"]');
      if (!cell) return;
      const block = `${d.drag[0]}:${cell.dataset.t.slice(5)}`;
      screen.querySelectorAll('td[data-t^="cell:"]').forEach(td => td.classList.toggle('range', inRange(td.dataset.t.slice(5), block)));
    });
    session.onUp = e => {
      if (!session.dragging) return;
      session.dragging = false;
      const d = current().do;
      const over = document.elementFromPoint(e.clientX, e.clientY);
      if (d.move) {
        if (over && over.closest(`[data-t="${d.move[1]}"]`)) return succeed();
        return oops('Keep holding until you are over the glowing box, then let go.');
      }
      const cell = over && over.closest('[data-t^="cell:"]');
      const end = parse(d.drag ? d.drag[1] : d.fill);
      const at = cell && parse(cell.dataset.t.slice(5));
      if (d.drag) {
        if (at && at.col === end.col && at.row === end.row) return succeed();
        screen.querySelectorAll('td.range').forEach(td => td.classList.remove('range'));
        return oops(`Hold the button on ${d.drag[0]} and let go exactly on ${d.drag[1]}.`);
      }
      const reached = at && (d.across ? at.row === end.row && at.col >= end.col : at.col === end.col && at.row >= end.row);
      if (reached) succeed();
      else oops(`Keep holding the mouse button until you reach ${d.fill}, then let go.`);
    };
    session.onKey = e => {
      if (e.repeat || ['Shift', 'Control', 'Alt', 'Meta', 'Fn'].includes(e.key)) return;
      const d = current().do;
      if (d && d.edit) {
        if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('input, textarea, select'))) return;
        if (e.key === 'F2') openEdit();
        else if (e.key === 'Backspace') openEdit('');
        else if (e.key.length === 1) openEdit(e.key);
        else return;
        e.preventDefault();
        return;
      }
      if (!d || !d.key) return;
      const parts = [];
      if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
      if (e.shiftKey) parts.push('Shift');
      parts.push(e.key === 'ArrowDown' ? '↓' : (e.key.length === 1 ? e.key.toUpperCase() : e.key));
      if (parts.join('+') === d.key) { e.preventDefault(); e.stopPropagation(); succeed(); }
    };
    // If the browser cancels a drag (a touch screen starting to scroll, say), do not stay stuck in it.
    session.onCancel = () => {
      if (!session.dragging) return;
      session.dragging = false;
      screen.querySelectorAll('td.range').forEach(td => td.classList.remove('range'));
      oops('That drag was interrupted. Try again: press, hold, drag, let go.');
    };
    session.onResize = walk;
    document.addEventListener('keydown', session.onKey, true);
    document.addEventListener('pointerup', session.onUp);
    document.addEventListener('pointercancel', session.onCancel);
    window.addEventListener('resize', session.onResize);

    container.addEventListener('click', e => {
      if (e.target.closest('[data-act="key"]') && current().do) succeed();
    });
    $('.pip-back').addEventListener('click', () => show(Math.max(0, session.index - 1)));
    $('.pip-help').addEventListener('click', () => succeed());
    $('.pip-next').addEventListener('click', advance);

    const voiceButton = $('.pip-voice');
    const label = () => { voiceButton.textContent = session.voice ? '🔊 Reading aloud (turn off)' : '🔈 Read to me'; };
    voiceButton.hidden = !window.speechSynthesis && !recordings().length;
    label();
    voiceButton.addEventListener('click', () => {
      session.voice = !session.voice;
      try { localStorage.setItem(VOICE_KEY, session.voice ? '1' : '0'); } catch (e) { /* storage blocked */ }
      label();
      speak(current().say);
    });

    const panel = $('.pip-voice-panel');
    const openButton = $('.pip-voice-open');
    openButton.hidden = !window.speechSynthesis && !recordings().length;
    openButton.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) fillVoicePanel(panel);
    });
    panel.addEventListener('change', e => {
      if (e.target.matches('.pip-voice-name')) write(NAME_KEY, e.target.value);
      if (e.target.matches('.pip-voice-style')) write(STYLE_KEY, e.target.value);
      fillVoicePanel(panel);
    });
    panel.addEventListener('click', e => {
      if (e.target.closest('.pip-voice-test')) speak('Hi, I\'m Pip! Let\'s add up some numbers, one cell at a time.', true);
    });
    // Browsers load their voice list late, so refresh the panel when it arrives.
    if (window.speechSynthesis) {
      session.onVoices = () => {
        if (!panel.hidden) fillVoicePanel(panel);
        if (session.waiting && online('Brian')) speak(current().say);
      };
      speechSynthesis.addEventListener('voiceschanged', session.onVoices);
    }

    show(0);
  }

  window.XQTour = { start, stop, rich, spoken, lineId, TEST_LINE, PIP };
})();
