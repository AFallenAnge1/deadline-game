/*
 * Checker for the "buttons and dialogs" of data work: custom number formats, rules for what may be typed
 * (data validation), removing duplicates, grouping rows and filling a series.
 *
 * target = { cell, look: { kind, range, ... }, fix: [ops] } with kind one of
 *   custom   { shows: [text each cell must display] }
 *   validate { rule: { kind: 'whole'|'decimal'|'length'|'list', a, b } }
 *   dedupe   { keep: [[values of each row that must stay]] }
 *   group    { rows: [first, last], not?: [[first, last]] }
 *   series   { values: [numbers the cells must hold, in order] }
 *   comment  { mention?: word the note must contain }   (range is the cell)
 *   calc     {}   calculation set to Manual
 *   structure {}  workbook structure locked
 *   protect  { password?: true }   sheet protected, the cells in range unlocked and every other cell locked
 */
(function () {
  'use strict';

  const F = XQFormula;

  /* ---------- how a number format shows a number ---------- */
  // Splits at ; but not inside quotes.
  function sections(code) {
    const out = [''];
    let quoted = false;
    for (let i = 0; i < code.length; i++) {
      const ch = code[i];
      if (ch === '"') quoted = !quoted;
      if (ch === '\\' && !quoted) { out[out.length - 1] += ch + (code[++i] || ''); continue; }
      if (ch === ';' && !quoted) out.push(''); else out[out.length - 1] += ch;
    }
    return out;
  }

  const commas = digits => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  function render(code, value) {
    if (value === undefined || value === null || value === '') return '';
    if (typeof value !== 'number') return String(value);
    code = String(code || 'General');
    if (code.toLowerCase() === 'general') return String(Math.round(value * 1e9) / 1e9);
    const parts = sections(code);
    let part = parts[0], v = value, minus = '';
    if (value < 0) { if (parts.length > 1) { part = parts[1]; v = -value; } else { v = -value; minus = '-'; } }
    else if (value === 0 && parts.length > 2) part = parts[2];
    if (part.trim() === '') return '';
    part = part.replace(/\[[^\]]*\]/g, '');

    // Pieces: literal text, and one run of digit placeholders.
    const tokens = [];
    let percents = 0;
    for (let i = 0; i < part.length; i++) {
      const ch = part[i];
      if (ch === '"') { const end = part.indexOf('"', i + 1); tokens.push({ lit: part.slice(i + 1, end < 0 ? part.length : end) }); i = end < 0 ? part.length : end; }
      else if (ch === '\\') tokens.push({ lit: part[++i] || '' });
      else if (ch === '_') { i++; tokens.push({ lit: ' ' }); }
      else if (ch === '*') i++;
      else if (ch === '%') { percents++; tokens.push({ lit: '%' }); }
      else if ('0#?.,'.includes(ch)) {
        const last = tokens[tokens.length - 1];
        if (last && last.num !== undefined) last.num += ch; else tokens.push({ num: ch });
      } else tokens.push({ lit: ch });
    }
    v *= 100 ** percents;
    return minus + tokens.map(t => {
      if (t.lit !== undefined) return t.lit;
      let [whole, decimals] = t.num.split('.');
      const trailing = (whole.match(/,+$/) || [''])[0].length;
      const thousands = /,/.test(whole.replace(/,+$/, ''));
      const places = decimals === undefined ? 0 : decimals.replace(/,/g, '').length;
      const scaled = v / 1000 ** trailing;
      const fixed = (Math.round((scaled + Number.EPSILON) * 10 ** places) / 10 ** places).toFixed(places);
      let [intPart, decPart = ''] = fixed.split('.');
      const minInt = (whole.match(/0/g) || []).length;
      intPart = intPart.padStart(minInt, '0');
      if (intPart === '0' && minInt === 0 && places) intPart = '';
      if (thousands) intPart = commas(intPart);
      // Optional decimals (#) drop their trailing zeros.
      const keep = (decimals || '').replace(/,/g, '').split('').reduce((n, c, i) => c === '0' ? i + 1 : n, 0);
      decPart = decPart.replace(/0+$/, '').padEnd(keep, '0');
      return intPart + (decPart ? '.' + decPart : '');
    }).join('');
  }

  /* ---------- the checks ---------- */
  const same = (a, b) => typeof b === 'number' ? typeof a === 'number' && Math.abs(a - b) < 1e-9 : String(a ?? '') === String(b ?? '');
  const covers = (rule, refs) => {
    const [a, b] = rule.split(':').map(F.parseCell), z = b || a;
    return refs.every(r => { const p = F.parseCell(r); return p.row >= a.row && p.row <= z.row && p.col >= a.col && p.col <= z.col; });
  };
  const rowsOf = refs => [...new Set(refs.map(r => F.parseCell(r).row))];

  const KIND = { whole: 'Whole number', decimal: 'Decimal', length: 'Text length', list: 'List' };

  function problem(book, mission, look) {
    const sheet = mission.taskSheet;
    const cells = book.sheets[sheet] || {};
    const styles = (book.styles && book.styles[sheet]) || {};
    const refs = XQMission.cellsOfRange(look.range);

    if (look.kind === 'custom') {
      const changed = refs.find(r => mission.fixed[r] !== undefined && !same((cells[r] || {}).v, mission.fixed[r]));
      if (changed) return `${changed} no longer holds what it started with. A number format only changes how a number looks, so don't retype it. Press Ctrl+Z.`;
      for (const [i, ref] of refs.entries()) {
        const got = render((styles[ref] || {}).numFmt, (cells[ref] || {}).v);
        if (got !== look.shows[i]) return `${ref} shows "${got}" but should show "${look.shows[i]}". Select ${look.range}, press Ctrl+1, pick Custom and type a format code.`;
      }
    } else if (look.kind === 'validate') {
      const rules = (book.validations && book.validations[sheet]) || [];
      const rule = rules.find(r => r.range && covers(r.range, refs));
      const want = look.rule;
      if (!rule) return `There is no rule on ${look.range} yet. Select those cells, then Data > Data Validation.`;
      if (rule.kind !== want.kind) return `The rule on ${look.range} allows the wrong thing. Under Allow, pick "${KIND[want.kind]}".`;
      if (want.kind === 'list') {
        const items = s => String(s).split(',').map(x => x.trim().toLowerCase()).filter(Boolean).sort().join(',');
        if (items(rule.a) !== items(want.a)) return `The list should hold exactly: ${want.a}. Type the items in the Source box, separated by commas.`;
      } else if (!same(rule.a, Number(want.a)) || !same(rule.b, Number(want.b)) || rule.op !== 'between') {
        return `The limits should be between ${want.a} and ${want.b}. Set Data to "between", then Minimum ${want.a} and Maximum ${want.b}.`;
      }
    } else if (look.kind === 'dedupe') {
      const width = look.keep[0].length, first = F.parseCell(look.range.split(':')[0]), last = F.parseCell(look.range.split(':')[1]);
      for (let r = first.row; r <= last.row; r++) {
        const row = look.keep[r - first.row];
        for (let c = 0; c < width; c++) {
          const got = (cells[F.numToCol(first.col + c) + r] || {}).v;
          if (row ? !same(got, row[c]) : got !== undefined && got !== '') {
            return row ? `Row ${r} should hold ${row.join(', ')}, but it holds ${Array.from({ length: width }, (_, k) => (cells[F.numToCol(first.col + k) + r] || {}).v ?? '').join(', ')}. Select the list, then Data > Remove Duplicates.`
              : `Row ${r} should be empty now: there are still repeated entries. Select the list, then Data > Remove Duplicates.`;
          }
        }
      }
    } else if (look.kind === 'group') {
      const level = r => ((book.outline && book.outline[sheet]) || {})[r] || 0;
      const [a, b] = look.rows;
      for (let r = a; r <= b; r++) if (!level(r)) return `Row ${r} is not grouped. Select rows ${a} to ${b}, then Data > Group.`;
      for (const [x, y] of look.not || []) for (let r = x; r <= y; r++) if (level(r)) return `Row ${r} should stay visible on its own, not inside the group. Group only rows ${a} to ${b}.`;
    } else if (look.kind === 'comment') {
      const notes = (book.comments && book.comments[sheet]) || {};
      const text = notes[look.range];
      if (text === undefined) return `${look.range} has no comment yet. Right-click it, choose New Note (or New Comment), type your words and click away.`;
      if (look.mention && !text.toLowerCase().includes(look.mention.toLowerCase())) return `The comment on ${look.range} should mention "${look.mention}". Right-click the cell and choose Edit Note.`;
    } else if (look.kind === 'calc') {
      if ((book.calcMode || 'auto') !== 'manual') return 'Calculation is still Automatic. On the Formulas tab choose Calculation Options, then Manual, and save.';
    } else if (look.kind === 'structure') {
      if (!book.structureLocked) return 'The workbook structure is not locked. On the Review tab choose Protect Workbook, keep Structure ticked and press OK.';
    } else if (look.kind === 'protect') {
      const guard = (book.protection || {})[sheet];
      if (!guard) return `The ${sheet} sheet is not protected yet. On the Review tab choose Protect Sheet and press OK.`;
      if (look.password && !guard.password) return 'Protect the sheet again with a password: type one in the password box before you press OK.';
      const open = refs.find(r => !(styles[r] || {}).unlocked);
      if (open) return `${open} is still locked, so nobody can type in it. Select ${look.range}, press Ctrl+1, open the Protection tab and untick Locked. (Unprotect the sheet first if needed.)`;
      const loose = Object.keys(styles).find(r => (styles[r] || {}).unlocked && !refs.includes(r) && cells[r] !== undefined);
      if (loose) return `${loose} is unlocked but should stay locked. Only ${look.range} may be left open for typing.`;
    } else if (look.kind === 'series') {
      for (const [i, ref] of refs.entries()) {
        const want = look.values[i], got = (cells[ref] || {}).v;
        if (want === undefined ? got !== undefined && got !== '' : !same(got, want)) {
          return want === undefined ? `${ref} should stay empty: the series stops at ${look.values[look.values.length - 1]}.` : `${ref} should hold ${want}. Type the first number, select the cells, then Home > Fill > Series and set the Step and Stop values.`;
        }
      }
    }
    return null;
  }

  const result = (task, text, place) => ({ id: task.id, ok: !text, right: text ? 0 : 1, total: 1, issues: text ? [{ text, cells: [place] }] : [] });

  function check(book, mission) {
    if (!book.sheets[mission.taskSheet]) return { fatal: `The ${mission.taskSheet} sheet is missing. Download a fresh workbook and try again.` };
    return { tasks: mission.tasks.map(task => { const look = task.targets[0].look; return result(task, problem(book, mission, look), look.range); }) };
  }

  window.XQCheckers = window.XQCheckers || {};
  window.XQCheckers.data = { check, render };
})();
