/*
 * "Try it": the player solves a task on the pretend Excel with no glowing spots and no click-by-click
 * steps, and hears straight away whether it is right. Answers are judged by the same checker as uploads.
 */
(function () {
  'use strict';

  const F = XQFormula;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const books = {}; // what the player typed, kept per mission while the game is open
  let live = null;

  /* ---------- working out formulas ---------- */
  class CellError { constructor(code) { this.code = code; } }
  const fail = code => { throw new CellError(code); };

  function makeSheets(mission) {
    const task = {};
    for (const [ref, c] of Object.entries(mission.taskCells)) if (c.v !== undefined) task[ref] = { v: c.v, s: c.s };
    const data = {};
    mission.columns.forEach((col, i) => {
      const L = F.numToCol(i + 1);
      data[L + 1] = { v: col.header, s: 'header' };
      mission.rows.forEach((r, n) => { data[L + (n + 2)] = { v: r[col.key], s: col.style }; });
    });
    return mission.dataSheet ? { [mission.taskSheet]: task, [mission.dataSheet]: data } : { [mission.taskSheet]: task };
  }

  function sheetNamed(sheets, name) {
    const found = Object.keys(sheets).find(k => k.toLowerCase() === name.toLowerCase());
    return found || fail('#REF!');
  }

  function valueOf(sheets, sheet, ref, seen) {
    const cell = sheets[sheet][ref];
    if (!cell) return null;
    if (cell.f === undefined) return cell.v;
    const key = sheet + '!' + ref;
    if (seen.has(key)) fail('#REF!');
    seen.add(key);
    const raw = evaluate(F.parse(cell.f), { sheets, sheet, at: F.parseCell(ref), seen });
    // A formula that answers with a whole list shows its first item here; arrayOf gives the rest.
    const result = raw && raw.spill ? raw.values[0] : scalar(raw, F.parseCell(ref));
    seen.delete(key);
    return result;
  }

  function rangeOf(node, env) {
    const bang = node.v.lastIndexOf('!');
    const sheet = bang >= 0 ? sheetNamed(env.sheets, node.v.slice(0, bang).replace(/^'|'$/g, '')) : env.sheet;
    const [a, b = a] = node.v.slice(bang + 1).replace(/\$/g, '').toUpperCase().split(':');
    const pa = /^([A-Z]*)(\d*)$/.exec(a), pb = /^([A-Z]*)(\d*)$/.exec(b);
    const used = Math.max(1, ...Object.keys(env.sheets[sheet]).map(r => F.parseCell(r).row));
    const c1 = pa[1] ? F.colToNum(pa[1]) : 1, c2 = pb[1] ? F.colToNum(pb[1]) : 26;
    const r1 = pa[2] ? Number(pa[2]) : 1, r2 = pb[2] ? Number(pb[2]) : used;
    const range = { sheet, c1: Math.min(c1, c2), c2: Math.max(c1, c2), r1: Math.min(r1, r2), r2: Math.max(r1, r2) };
    if ((range.r2 - range.r1 + 1) * (range.c2 - range.c1 + 1) > 20000) fail('#VALUE!');
    range.values = [];
    for (let r = range.r1; r <= range.r2; r++) {
      for (let c = range.c1; c <= range.c2; c++) range.values.push(valueOf(env.sheets, sheet, F.numToCol(c) + r, env.seen));
    }
    return range;
  }

  // A block of cells where one value is wanted: Excel takes the one on the same row or column.
  function scalar(value, at) {
    if (!value || !value.values) return value;
    if (value.values.length === 1) return value.values[0];
    if (value.c1 === value.c2 && at.row >= value.r1 && at.row <= value.r2) return value.values[at.row - value.r1];
    if (value.r1 === value.r2 && at.col >= value.c1 && at.col <= value.c2) return value.values[at.col - value.c1];
    return fail('#VALUE!');
  }

  // A list worked out by a formula, shaped like a range so SUM and friends read it the same way.
  const arr = (values, cols = 1) => ({ values, c1: 1, c2: cols, r1: 1, r2: values.length / cols, spill: true });
  const widthOf = a => a.c2 - a.c1 + 1;
  const rowsOf = a => Array.from({ length: a.values.length / widthOf(a) }, (_, r) => a.values.slice(r * widthOf(a), (r + 1) * widthOf(a)));
  const low = v => typeof v === 'string' ? v.toLowerCase() : v;
  // Excel puts numbers before words, and empty boxes last.
  const order = (a, b) => (a === null) - (b === null) || (typeof a === 'string') - (typeof b === 'string') || (low(a) < low(b) ? -1 : low(a) > low(b) ? 1 : 0);

  function matches(value, criterion) {
    if (typeof criterion === 'number') return value === criterion;
    const m = /^(>=|<=|<>|>|<|=)?([\s\S]*)$/.exec(String(criterion ?? ''));
    const op = m[1] || '=', want = m[2];
    const number = want.trim() !== '' && !isNaN(Number(want)) ? Number(want) : null;
    if (number !== null && typeof value === 'number') {
      return { '=': value === number, '>=': value >= number, '<=': value <= number, '>': value > number, '<': value < number, '<>': value !== number }[op];
    }
    const same = String(value ?? '').toLowerCase() === want.toLowerCase();
    if (op === '=') return same;
    if (op === '<>') return !same;
    return false;
  }

  const total = list => Math.round(list.reduce((s, v) => s + (typeof v === 'number' ? v : 0), 0) * 100) / 100;

  function evaluate(node, env) {
    const one = n => scalar(evaluate(n, env), env.at);
    const range = n => { const v = evaluate(n, env); return v && v.values ? v : fail('#VALUE!'); };
    const toNumber = x => { const v = x === 'TRUE' ? 1 : x === 'FALSE' ? 0 : Number(x ?? 0); return isNaN(v) ? fail('#VALUE!') : v; };
    const number = n => toNumber(one(n));

    if (node.t === 'num' || node.t === 'str') return node.v;
    if (node.t === 'ref') return rangeOf(node, env);
    if (node.t === 'un') return node.op === '-' ? -number(node.a) : evaluate(node.a, env);
    if (node.t === 'name') {
      const key = node.v.toLowerCase().replace(/^_xlpm\./, '');
      if (env.vars && key in env.vars) return env.vars[key];
      return /^(TRUE|FALSE)$/i.test(node.v) ? node.v.toUpperCase() : fail('#NAME?');
    }
    if (node.t === 'bin') {
      const pair = (x, y) => {
        if (node.op === '&') return String(x ?? '') + String(y ?? '');
        if ('+-*/^'.includes(node.op)) {
          const a = toNumber(x), b = toNumber(y);
          if (node.op === '/' && b === 0) fail('#DIV/0!');
          return { '+': a + b, '-': a - b, '*': a * b, '/': a / b, '^': a ** b }[node.op];
        }
        // Excel compares words without caring about capital letters.
        const a = low(x), b = low(y);
        return String({ '=': a === b, '<>': a !== b, '<': a < b, '>': a > b, '<=': a <= b, '>=': a >= b }[node.op]).toUpperCase();
      };
      const x = evaluate(node.a, env), y = evaluate(node.b, env);
      const many = v => v && v.values && v.values.length > 1;
      if (!many(x) && !many(y)) return pair(scalar(x, env.at), scalar(y, env.at));
      const shape = many(x) ? x : y;
      if (many(x) && many(y) && x.values.length !== y.values.length) fail('#N/A');
      return arr(shape.values.map((_, k) => pair(many(x) ? x.values[k] : scalar(x, env.at), many(y) ? y.values[k] : scalar(y, env.at))), widthOf(shape));
    }
    if (node.t === 'call') {
      if (node.name === 'SUM') return total(node.args.flatMap(a => { const v = evaluate(a, env); return v && v.values ? v.values : [v]; }));
      if (node.name === 'SUMIFS') {
        if (node.args.length < 3 || node.args.length % 2 === 0) fail('#VALUE!');
        const sum = range(node.args[0]);
        let keep = sum.values.map(() => true);
        for (let i = 1; i < node.args.length; i += 2) {
          const look = range(node.args[i]);
          if (look.values.length !== sum.values.length) fail('#VALUE!');
          const wanted = one(node.args[i + 1]);
          keep = keep.map((k, j) => k && matches(look.values[j], wanted));
        }
        return total(sum.values.filter((_, j) => keep[j]));
      }
      if (node.name === 'XLOOKUP') {
        const [value, look, give, fallback, mode] = node.args;
        if (!give) fail('#VALUE!');
        const wanted = one(value), from = range(look), to = range(give);
        if (from.values.length !== to.values.length) fail('#VALUE!');
        const lower = v => typeof v === 'string' ? v.toLowerCase() : v;
        let found = from.values.findIndex(v => lower(v) === lower(wanted));
        const way = mode && mode.t !== 'missing' ? number(mode) : 0;
        // Next smaller (-1) or next larger (1) when nothing matches exactly.
        if (found < 0 && way) {
          from.values.forEach((v, i) => {
            if (typeof v === 'number' && (way < 0 ? v < wanted : v > wanted) && (found < 0 || (way < 0 ? v > from.values[found] : v < from.values[found]))) found = i;
          });
        }
        if (found >= 0) return to.values[found];
        return fallback && fallback.t !== 'missing' ? one(fallback) : fail('#N/A');
      }
      if (node.name === 'SUMIF') {
        const look = range(node.args[0] || { t: 'missing' });
        const wanted = one(node.args[1] || { t: 'missing' });
        const sum = node.args[2] ? range(node.args[2]) : look;
        return total(look.values.map((v, j) => matches(v, wanted) ? sum.values[j] : 0));
      }
      const numbers = () => node.args.flatMap(a => { const v = evaluate(a, env); return v && v.values ? v.values : [v]; }).filter(v => typeof v === 'number');
      if (node.name === 'AVERAGE') { const n = numbers(); return n.length ? n.reduce((a, b) => a + b, 0) / n.length : fail('#DIV/0!'); }
      // Like Excel, MIN and MAX of a list with no numbers answer 0.
      if (node.name === 'MIN') { const n = numbers(); return n.length ? Math.min(...n) : 0; }
      if (node.name === 'MAX') { const n = numbers(); return n.length ? Math.max(...n) : 0; }
      if (node.name === 'COUNTA') return node.args.flatMap(a => { const v = evaluate(a, env); return v && v.values ? v.values : [v]; }).filter(v => v !== null && v !== undefined && v !== '').length;
      if (node.name === 'COUNT') return numbers().length;
      if (node.name === 'PRODUCT') return numbers().reduce((a, b) => a * b, 1);

      // Decisions. Only the branch that is chosen gets worked out, as in Excel.
      const arg = i => node.args[i] || { t: 'missing' };
      const given = i => !!node.args[i] && node.args[i].t !== 'missing';
      const truth = v => {
        if (v === 'TRUE' || v === true) return true;
        if (v === 'FALSE' || v === false || v === null || v === undefined) return false;
        return typeof v === 'number' ? v !== 0 : fail('#VALUE!');
      };
      const either = i => given(i) ? one(arg(i)) : 0;
      if (node.name === 'IF') {
        if (node.args.length < 2) fail('#VALUE!');
        if (truth(one(arg(0)))) return either(1);
        return node.args.length > 2 ? either(2) : 'FALSE';
      }
      if (node.name === 'IFS') {
        for (let i = 0; i + 1 < node.args.length; i += 2) if (truth(one(arg(i)))) return one(arg(i + 1));
        return fail('#N/A');
      }
      if (node.name === 'AND' || node.name === 'OR') {
        const tests = node.args.map(a => truth(one(a)));
        return String(node.name === 'AND' ? tests.every(Boolean) : tests.some(Boolean)).toUpperCase();
      }
      if (node.name === 'NOT') return String(!truth(one(arg(0)))).toUpperCase();

      // Rounding, counting and the money functions.
      const listOf = i => { const v = evaluate(arg(i), env); return (v && v.values ? v.values : [v]).filter(x => typeof x === 'number'); };
      const rounded = how => { const k = 10 ** (given(1) ? number(arg(1)) : 0), x = number(arg(0)); return Math.sign(x) * how(Math.abs(x) * k) / k; };
      if (node.name === 'ROUND') return rounded(x => Math.round(x + 1e-9));
      if (node.name === 'ROUNDUP') return rounded(x => Math.ceil(x - 1e-9));
      if (node.name === 'ROUNDDOWN') return rounded(x => Math.floor(x + 1e-9));
      if (['YEAR', 'MONTH', 'DAY'].includes(node.name)) {
        const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(number(arg(0))) * 86400000);
        return node.name === 'YEAR' ? d.getUTCFullYear() : node.name === 'MONTH' ? d.getUTCMonth() + 1 : d.getUTCDate();
      }
      if (node.name === 'ABS') return Math.abs(number(arg(0)));
      if (node.name === 'INT') return Math.floor(number(arg(0)));
      if (node.name === 'SQRT') return number(arg(0)) < 0 ? fail('#NUM!') : Math.sqrt(number(arg(0)));
      if (node.name === 'POWER') return number(arg(0)) ** number(arg(1));
      if (node.name === 'IFERROR') {
        try { return one(arg(0)); } catch (e) { if (e instanceof CellError) return one(arg(1)); throw e; }
      }
      if (node.name === 'COUNTIF') { const wanted = one(arg(1)); return range(arg(0)).values.filter(v => matches(v, wanted)).length; }
      if (node.name === 'AVERAGEIF') {
        const look = range(arg(0)), wanted = one(arg(1)), from = given(2) ? range(arg(2)) : look;
        const n = from.values.filter((v, j) => matches(look.values[j], wanted) && typeof v === 'number');
        return n.length ? n.reduce((a, b) => a + b, 0) / n.length : fail('#DIV/0!');
      }
      if (node.name === 'SUMPRODUCT') {
        const lists = node.args.map(a => { const v = evaluate(a, env); return v && v.values ? v.values : [v]; });
        if (lists.some(l => l.length !== lists[0].length)) fail('#VALUE!');
        return lists[0].reduce((s, _, j) => s + lists.reduce((p, l) => p * (typeof l[j] === 'number' ? l[j] : 0), 1), 0);
      }
      if (['PMT', 'FV', 'PV'].includes(node.name)) {
        const r = number(arg(0)), n = number(arg(1)), a = number(arg(2)), b = given(3) ? number(arg(3)) : 0, type = given(4) ? number(arg(4)) : 0;
        const g = (1 + r) ** n;
        if (node.name === 'PMT') return n === 0 ? fail('#NUM!') : r === 0 ? -(a + b) / n : -(b + a * g) * r / ((1 + r * type) * (g - 1));
        if (node.name === 'FV') return r === 0 ? -(b + a * n) : -(b * g + a * (1 + r * type) * (g - 1) / r);
        return r === 0 ? -(b + a * n) : -(b + a * (1 + r * type) * (g - 1) / r) / g;
      }
      if (node.name === 'NPV') {
        const r = number(arg(0)), flows = node.args.slice(1).flatMap((_, i) => listOf(i + 1));
        return flows.length ? flows.reduce((s, v, i) => s + v / (1 + r) ** (i + 1), 0) : fail('#VALUE!');
      }
      if (node.name === 'IRR') {
        const flows = listOf(0), at = r => flows.reduce((s, v, i) => s + v / (1 + r) ** i, 0);
        let lo = -0.99, hi = 10;
        if (flows.length < 2 || at(lo) * at(hi) > 0) fail('#NUM!');
        for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (at(lo) * at(mid) <= 0) hi = mid; else lo = mid; }
        return (lo + hi) / 2;
      }
      if (['SLOPE', 'INTERCEPT', 'FORECAST', 'FORECAST.LINEAR'].includes(node.name)) {
        const forecast = node.name.startsWith('FORECAST');
        const ys = range(arg(forecast ? 1 : 0)).values, xs = range(arg(forecast ? 2 : 1)).values;
        if (ys.length !== xs.length || ys.length < 2) fail('#N/A');
        const n = ys.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
        const sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
        if (!sxx) fail('#DIV/0!');
        const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / sxx, intercept = my - slope * mx;
        return node.name === 'SLOPE' ? slope : node.name === 'INTERCEPT' ? intercept : intercept + slope * number(arg(0));
      }

      // Several conditions at once, and the biggest or smallest that pass them.
      if (['COUNTIFS', 'AVERAGEIFS', 'MINIFS', 'MAXIFS'].includes(node.name)) {
        const counting = node.name === 'COUNTIFS', from = counting ? 0 : 1;
        const pick = counting ? null : range(arg(0));
        if (node.args.length < from + 2 || (node.args.length - from) % 2) fail('#VALUE!');
        let keep = null;
        for (let i = from; i < node.args.length; i += 2) {
          const look = range(arg(i)), wanted = one(arg(i + 1));
          if (pick && look.values.length !== pick.values.length) fail('#VALUE!');
          keep = (keep || look.values.map(() => true)).map((k, j) => k && matches(look.values[j], wanted));
        }
        if (counting) return keep.filter(Boolean).length;
        const n = pick.values.filter((v, j) => keep[j] && typeof v === 'number');
        if (node.name === 'AVERAGEIFS') return n.length ? n.reduce((a, b) => a + b, 0) / n.length : fail('#DIV/0!');
        return n.length ? (node.name === 'MINIFS' ? Math.min(...n) : Math.max(...n)) : 0;
      }
      // SUBTOTAL(function number, ranges...): the pretend sheet hides nothing, so 1 and 101 act alike.
      if (node.name === 'SUBTOTAL') {
        const code = number(arg(0)) % 100;
        const n = node.args.slice(1).flatMap(a => { const v = evaluate(a, env); return (v && v.values ? v.values : [v]).filter(x => typeof x === 'number'); });
        const all = node.args.slice(1).flatMap(a => { const v = evaluate(a, env); return (v && v.values ? v.values : [v]).filter(x => x !== null && x !== undefined && x !== ''); });
        if (code === 1) return n.length ? n.reduce((a, b) => a + b, 0) / n.length : fail('#DIV/0!');
        if (code === 2) return n.length;
        if (code === 3) return all.length;
        if (code === 4) return n.length ? Math.max(...n) : 0;
        if (code === 5) return n.length ? Math.min(...n) : 0;
        if (code === 6) return n.reduce((a, b) => a * b, 1);
        if (code === 9) return n.reduce((a, b) => a + b, 0);
        return fail('#VALUE!');
      }
      if (node.name === 'SWITCH') {
        const value = one(arg(0)), lower = v => typeof v === 'string' ? v.toLowerCase() : v;
        const pairs = Math.floor((node.args.length - 1) / 2);
        for (let i = 0; i < pairs; i++) if (lower(one(arg(1 + 2 * i))) === lower(value)) return one(arg(2 + 2 * i));
        return node.args.length % 2 === 0 ? one(arg(node.args.length - 1)) : fail('#N/A');
      }
      // Looking things up in a table.
      if (['VLOOKUP', 'HLOOKUP'].includes(node.name)) {
        const down = node.name === 'VLOOKUP', wanted = one(arg(0)), table = range(arg(1)), at = number(arg(2));
        const width = table.c2 - table.c1 + 1, height = table.r2 - table.r1 + 1;
        if (at < 1 || at > (down ? width : height)) fail('#REF!');
        const keys = down ? Array.from({ length: height }, (_, r) => table.values[r * width]) : table.values.slice(0, width);
        const lower = v => typeof v === 'string' ? v.toLowerCase() : v;
        let found = -1;
        if (given(3) && !truth(one(arg(3)))) found = keys.findIndex(k => lower(k) === lower(wanted));
        else keys.forEach((k, i) => { if (typeof k === typeof wanted && k <= wanted && (found < 0 || k >= keys[found])) found = i; });
        if (found < 0) fail('#N/A');
        return down ? table.values[found * width + at - 1] : table.values[(at - 1) * width + found];
      }
      if (node.name === 'MATCH') {
        const wanted = one(arg(0)), look = range(arg(1)), way = given(2) ? number(arg(2)) : 1;
        const lower = v => typeof v === 'string' ? v.toLowerCase() : v;
        let found = -1;
        if (way === 0) found = look.values.findIndex(k => lower(k) === lower(wanted));
        else look.values.forEach((k, i) => {
          if (typeof k !== typeof wanted) return;
          if (way > 0 ? k <= wanted && (found < 0 || k >= look.values[found]) : k >= wanted && (found < 0 || k <= look.values[found])) found = i;
        });
        return found < 0 ? fail('#N/A') : found + 1;
      }
      if (node.name === 'INDEX') {
        const table = range(arg(0)), row = given(1) ? number(arg(1)) : 0, col = given(2) ? number(arg(2)) : 0;
        const width = table.c2 - table.c1 + 1, height = table.r2 - table.r1 + 1;
        // One row of cells takes its position along the row.
        const r = height === 1 && !col ? 1 : row, c = height === 1 && !col ? row : col || 1;
        if (r < 1 || r > height || c < 1 || c > width) fail('#REF!');
        return table.values[(r - 1) * width + c - 1];
      }
      if (node.name === 'NPER') {
        const r = number(arg(0)), pay = number(arg(1)), a = number(arg(2)), b = given(3) ? number(arg(3)) : 0;
        if (r === 0) return pay === 0 ? fail('#NUM!') : -(a + b) / pay;
        const top = pay - b * r, bottom = pay + a * r;
        return top / bottom <= 0 ? fail('#NUM!') : Math.log(top / bottom) / Math.log(1 + r);
      }
      // Dates are counted in days from 1900, as in Excel.
      const base = Date.UTC(1899, 11, 30), DAY = 86400000;
      const serial = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - base) / DAY);
      const when = i => new Date(base + Math.floor(number(arg(i))) * DAY);
      if (node.name === 'DATE') return serial(number(arg(0)), number(arg(1)), number(arg(2)));
      if (node.name === 'DATEVALUE') {
        const text = String(one(arg(0)) ?? '');
        const m = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/.exec(text) || /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(text);
        if (!m) return fail('#VALUE!');
        return /^\d{4}$/.test(m[1]) ? serial(+m[1], +m[2], +m[3]) : serial(+m[3], +m[1], +m[2]);
      }
      if (node.name === 'TODAY' || node.name === 'NOW') {
        const t = new Date(), days = (Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - base) / DAY;
        return node.name === 'TODAY' ? days : days + (t.getHours() * 3600 + t.getMinutes() * 60 + t.getSeconds()) / 86400;
      }
      if (['HOUR', 'MINUTE', 'SECOND'].includes(node.name)) {
        const secs = Math.round((number(arg(0)) % 1) * 86400);
        return node.name === 'HOUR' ? Math.floor(secs / 3600) % 24 : node.name === 'MINUTE' ? Math.floor(secs / 60) % 60 : secs % 60;
      }
      if (node.name === 'WEEKDAY') {
        const sun = when(0).getUTCDay(), kind = given(1) ? number(arg(1)) : 1;
        return kind === 2 ? (sun + 6) % 7 + 1 : kind === 3 ? (sun + 6) % 7 : sun + 1;
      }
      if (node.name === 'WORKDAY' || node.name === 'NETWORKDAYS') {
        const off = new Set(given(2) ? range(arg(2)).values.filter(v => typeof v === 'number').map(Math.floor) : []);
        const open = d => { const w = new Date(base + d * DAY).getUTCDay(); return w !== 0 && w !== 6 && !off.has(d); };
        if (node.name === 'WORKDAY') {
          let d = Math.floor(number(arg(0))), left = Math.abs(Math.trunc(number(arg(1)))); const step = number(arg(1)) < 0 ? -1 : 1;
          while (left) { d += step; if (open(d)) left--; }
          return d;
        }
        const a = Math.floor(number(arg(0))), b = Math.floor(number(arg(1))), lo = Math.min(a, b), hi = Math.max(a, b);
        let n = 0; for (let d = lo; d <= hi; d++) if (open(d)) n++;
        return a <= b ? n : -n;
      }

      // Naming parts of a formula.
      if (node.name === 'LET') {
        if (node.args.length < 3 || node.args.length % 2 === 0) fail('#VALUE!');
        const inner = { ...env, vars: { ...env.vars } };
        for (let i = 0; i + 1 < node.args.length; i += 2) {
          if (node.args[i].t !== 'name') fail('#NAME?');
          inner.vars[node.args[i].v.toLowerCase().replace(/^_xlpm\./, '')] = evaluate(node.args[i + 1], inner);
        }
        return evaluate(node.args[node.args.length - 1], inner);
      }
      // Formulas that answer with a whole list.
      const whole = i => { const v = evaluate(arg(i), env); return v && v.values ? v : arr([v]); };
      const sorted = (rows, keys) => arr(rows.map((row, i) => i).sort((a, b) => keys.reduce((d, [list, way]) => d || order(list[a], list[b]) * way, 0) || a - b).flatMap(i => rows[i]), rows[0].length);
      if (node.name === 'FILTER') {
        const from = whole(0), keep = whole(1).values.map(v => v === 'TRUE' || (typeof v === 'number' && v !== 0));
        const rows = rowsOf(from);
        if (keep.length !== rows.length) fail('#VALUE!');
        const out = rows.filter((_, i) => keep[i]);
        if (out.length) return arr(out.flat(), widthOf(from));
        return given(2) ? one(arg(2)) : fail('#CALC!');
      }
      if (node.name === 'SORT') {
        const rows = rowsOf(whole(0)), by = given(1) ? number(arg(1)) : 1, way = given(2) ? number(arg(2)) : 1;
        if (by < 1 || by > rows[0].length) fail('#VALUE!');
        return sorted(rows, [[rows.map(r => r[by - 1]), way]]);
      }
      if (node.name === 'SORTBY') {
        const rows = rowsOf(whole(0)), keys = [];
        for (let i = 1; i < node.args.length; i += 2) {
          const list = whole(i).values;
          if (list.length !== rows.length) fail('#VALUE!');
          keys.push([list, given(i + 1) ? number(arg(i + 1)) : 1]);
        }
        return keys.length ? sorted(rows, keys) : fail('#VALUE!');
      }
      if (node.name === 'UNIQUE') {
        const from = whole(0), seen = new Set();
        return arr(rowsOf(from).filter(r => { const k = JSON.stringify(r.map(low)); return !seen.has(k) && seen.add(k); }).flat(), widthOf(from));
      }
      if (node.name === 'RANDBETWEEN') {
        const min = number(arg(0)), max = number(arg(1));
        if (min > max) fail('#NUM!');
        const x = Math.sin(env.at.row * 78.233 + env.at.col * 12.9898) * 43758.5453;
        return Math.floor(min + (x - Math.floor(x)) * (max - min + 1));
      }
      if (node.name === 'SEQUENCE' || node.name === 'RANDARRAY') {
        const rows = given(0) ? Math.floor(number(arg(0))) : 1, cols = given(1) ? Math.floor(number(arg(1))) : 1;
        if (rows < 1 || cols < 1 || rows * cols > 2000) fail('#VALUE!');
        const n = Array.from({ length: rows * cols }, (_, i) => i);
        if (node.name === 'SEQUENCE') {
          const start = given(2) ? number(arg(2)) : 1, step = given(3) ? number(arg(3)) : 1;
          return arr(n.map(i => start + i * step), cols);
        }
        const min = given(2) ? number(arg(2)) : 0, max = given(3) ? number(arg(3)) : 1, int = given(4) && truth(one(arg(4)));
        if (min > max) fail('#VALUE!');
        // Stays put while the pretend sheet redraws; real Excel rolls new numbers each time.
        const roll = i => { const x = Math.sin((i + 1) * 12.9898 + env.at.row * 78.233) * 43758.5453; return x - Math.floor(x); };
        return arr(n.map(i => int ? Math.floor(min + roll(i) * (max - min + 1)) : min + roll(i) * (max - min)), cols);
      }
      if (node.name === 'COUNTBLANK') return whole(0).values.filter(v => v === null || v === '').length;

      // Text.
      const words = i => String(one(arg(i)) ?? '');
      const count = (i, otherwise) => { const n = given(i) ? number(arg(i)) : otherwise; return n < 0 ? fail('#VALUE!') : Math.floor(n); };
      const list = from => node.args.slice(from).flatMap(a => { const v = evaluate(a, env); return v && v.values ? v.values : [v]; }).map(v => String(v ?? ''));
      if (node.name === 'TRIM') return words(0).replace(/ +/g, ' ').replace(/^ | $/g, '');
      if (node.name === 'PROPER') return words(0).toLowerCase().replace(/(^|[^a-z])([a-z])/g, (m, before, letter) => before + letter.toUpperCase());
      if (node.name === 'UPPER') return words(0).toUpperCase();
      if (node.name === 'LOWER') return words(0).toLowerCase();
      if (node.name === 'LEN') return words(0).length;
      if (node.name === 'LEFT') return words(0).slice(0, count(1, 1));
      if (node.name === 'RIGHT') { const s = words(0); return s.slice(Math.max(0, s.length - count(1, 1))); }
      if (node.name === 'MID') {
        const start = count(1, 0);
        return start < 1 ? fail('#VALUE!') : words(0).substr(start - 1, count(2, 0));
      }
      if (node.name === 'FIND' || node.name === 'SEARCH') {
        const plain = node.name === 'FIND' ? s => s : s => s.toLowerCase();
        const found = plain(words(1)).indexOf(plain(words(0)), count(2, 1) - 1);
        return found < 0 ? fail('#VALUE!') : found + 1;
      }
      if (node.name === 'TEXTBEFORE' || node.name === 'TEXTAFTER') {
        const s = words(0), mark = words(1), found = s.indexOf(mark);
        if (found < 0) return fail('#N/A');
        return node.name === 'TEXTBEFORE' ? s.slice(0, found) : s.slice(found + mark.length);
      }
      if (node.name === 'SUBSTITUTE') return words(1) ? words(0).split(words(1)).join(words(2)) : words(0);
      if (node.name === 'CONCAT' || node.name === 'CONCATENATE') return list(0).join('');
      if (node.name === 'TEXTJOIN') return list(2).filter(s => s !== '' || !truth(one(arg(1)))).join(words(0));
      return fail('#NAME?');
    }
    return fail('#VALUE!');
  }

  // What a cell shows, as {v} or {err}.
  function resultOf(sheets, sheet, ref) {
    try { return { v: valueOf(sheets, sheet, ref, new Set()) }; }
    catch (e) { return { err: e instanceof CellError ? e.code : '#VALUE!' }; }
  }

  // Every item a formula answers with, and the shape of the block it fills.
  function arrayOf(sheets, sheet, ref) {
    try {
      const raw = evaluate(F.parse(sheets[sheet][ref].f), { sheets, sheet, at: F.parseCell(ref), seen: new Set([sheet + '!' + ref]) });
      const a = raw && raw.values ? raw : arr([raw]);
      return { rows: a.values.length / widthOf(a), cols: widthOf(a), values: a.values, spill: !!a.spill };
    } catch (e) { return { err: e instanceof CellError ? e.code : '#VALUE!' }; }
  }

  // The cells a list spills into, keyed by address.
  function spills(sheets, sheet) {
    const out = {};
    for (const [ref, c] of Object.entries(sheets[sheet])) {
      if (c.f === undefined) continue;
      const a = arrayOf(sheets, sheet, ref);
      if (a.err || !a.spill) continue;
      const at = F.parseCell(ref);
      a.values.forEach((v, i) => { if (i) out[F.numToCol(at.col + i % a.cols) + (at.row + Math.floor(i / a.cols))] = { v, from: ref }; });
    }
    return out;
  }

  const money = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const date = n => new Date(Date.UTC(1899, 11, 30) + n * 86400000).toLocaleDateString('en-US', { timeZone: 'UTC' });
  const plain = n => String(Math.round(n * 100) / 100);
  // `style` is the cell's number format, as in the downloaded workbook.
  function display(style, result) {
    if (result.err) return result.err;
    const v = result.v;
    if (v === null || v === undefined) return '';
    if (typeof v !== 'number') return v;
    if (['inputPct', 'answerPct'].includes(style)) return Math.round(v * 10000) / 100 + '%';
    if (['money', 'inputMoney', 'answer'].includes(style)) return money(v);
    if (['date', 'inputDate', 'answerDate'].includes(style)) return date(v);
    return plain(v);
  }

  /* ---------- typing like Excel ---------- */
  // Excel capitalizes names and references, and closes brackets you forgot at the end.
  function tidy(text) {
    if ((text.match(/"/g) || []).length % 2) return null;
    const tokens = F.tokenize(text.slice(1));
    let open = 0;
    for (const t of tokens) {
      if (t.t === 'func' || t.t === 'op') open += t.v === '(' ? 1 : (t.v === ')' ? -1 : 0);
      if (open < 0) return null;
      if (t.t === 'func') t.v = t.v.toUpperCase();
      if (t.t === 'ref') {
        const bang = t.v.lastIndexOf('!');
        t.v = t.v.slice(0, bang + 1) + t.v.slice(bang + 1).toUpperCase();
      }
    }
    return tokens.map(t => t.v).join('') + ')'.repeat(open);
  }

  // The F4 key: A1 → $A$1 → A$1 → $A1 → A1
  function cycleLock(ref) {
    const bang = ref.lastIndexOf('!');
    const next = part => {
      const m = /^(\$?)([A-Za-z]+)(\$?)(\d+)$/.exec(part);
      if (!m) return part;
      const state = (m[1] ? 2 : 0) + (m[3] ? 1 : 0);
      const [a, b] = { 0: ['$', '$'], 3: ['', '$'], 1: ['$', ''], 2: ['', ''] }[state];
      return a + m[2] + b + m[4];
    };
    return ref.slice(0, bang + 1) + ref.slice(bang + 1).split(':').map(next).join(':');
  }

  // The panel with Pip, hints and feedback above a pretend Excel that is not about typing formulas.
  function coach(options, resetLabel, frame) {
    const { container, mission, index } = options;
    const task = mission.tasks[index];
    container.innerHTML = `<div class="pip-talk try-talk">
        <div class="try-pip">${options.pip}</div>
        <div class="try-body">
          <div class="pip-count">Your turn · task ${index + 1} of ${mission.tasks.length} · no glowing spots</div>
          <p class="pip-say"><strong>${esc(task.title)}${/[.?!]$/.test(task.title) ? '' : '.'}</strong> ${esc(task.text)}</p>
          <div class="try-feedback" aria-live="polite"></div>
          <div class="try-hints"></div>
          <div class="pip-buttons">
            <button class="try-hint">💡 Hint (free)</button>
            <button class="try-demo">👀 Watch Pip again</button>
            <button class="try-reset">${esc(resetLabel)}</button>
            <button class="showme try-why" hidden>🧑‍🏫 Pip, show me what went wrong</button>
            <span class="try-next"></span>
          </div>
        </div>
      </div>
      <div class="stage"><div class="xl">${frame}</div></div>`;
    const $ = s => container.querySelector(s);
    let hints = 0;
    $('.try-hint').addEventListener('click', () => {
      hints = Math.min(task.hints.length, hints + 1);
      $('.try-hints').innerHTML = `<p class="hint">💡 ${esc(task.hints[hints - 1])}</p>`;
      $('.try-hint').disabled = hints === task.hints.length;
    });
    $('.try-demo').addEventListener('click', () => options.onDemo(task.demo));

    function tell(html, good) {
      $('.try-next').innerHTML = '';
      $('.try-why').hidden = true;
      $('.try-feedback').innerHTML = html;
      $('.try-feedback').className = 'try-feedback' + (html ? (good ? ' good' : ' bad') : '');
    }
    return {
      $,
      clear: () => tell(''),
      onReset: go => $('.try-reset').addEventListener('click', go),
      solved(html, quiet) {
        tell(html, true);
        for (const b of options.buttons) {
          const el = document.createElement('button');
          el.textContent = b.label;
          if (b.primary) el.className = 'primary';
          el.addEventListener('click', b.go);
          $('.try-next').appendChild(el);
        }
        if (!quiet) XQSound.play('solved');
      },
      // A plain message, not a mistake.
      note(html) { tell(html, true); },
      wrong(html, quiet, explain) {
        tell(html);
        if (!quiet) XQSound.play('wrong');
        $('.try-why').hidden = !explain;
        $('.try-why').onclick = explain;
      }
    };
  }

  function stop() {
    if (!live) return;
    document.removeEventListener('pointerup', live.onUp);
    document.removeEventListener('pointercancel', live.onCancel);
    live = null;
  }

  /*
   * start({ container, mission, index, columns:[chars], pip, onSolved(index), buttons:[{label, primary, go}] , onDemo })
   */
  function start(options) {
    stop();
    const { container, mission, index } = options;
    const task = mission.tasks[index];
    const sheets = books[mission.id] = books[mission.id] || makeSheets(mission);
    const me = live = { view: mission.taskSheet, selected: task.targets[0].cell, editing: null, pending: null, drag: null, clip: null, hints: 0 };
    // Start on a neutral cell, so choosing the answer cell is up to the player.
    me.selected = 'A1';

    container.innerHTML = `<div class="pip-talk try-talk">
        <div class="try-pip">${options.pip}</div>
        <div class="try-body">
          <div class="pip-count">Your turn · task ${index + 1} of ${mission.tasks.length} · no glowing spots</div>
          <p class="pip-say"><strong>${esc(task.title)}${/[.?!]$/.test(task.title) ? '' : '.'}</strong> ${esc(task.text)} Put the answer in the yellow ${task.targets.length > 1 ? 'cells' : 'cell'}.</p>
          <div class="try-feedback" aria-live="polite"></div>
          <div class="try-hints"></div>
          <div class="pip-buttons">
            <button class="try-hint">💡 Hint (free)</button>
            ${task.demo ? '<button class="try-demo">👀 Watch Pip again</button>' : ''}
            <button class="try-reset">Clear my answers</button>
            <button class="showme try-why" hidden>🧑‍🏫 Pip, show me what went wrong</button>
            <span class="try-next"></span>
          </div>
        </div>
      </div>
      <div class="stage"><div class="xl">${XQXl.frame({
        title: 'Practice.xlsx - Excel (pretend)',
        formula: '<input class="xl-formula" aria-label="Formula bar" autocomplete="off" spellcheck="false">',
        grid: '', tabs: Object.keys(sheets), tab: me.view
      })}</div></div>`;

    const $ = s => container.querySelector(s);
    const box = $('.xl-grid'), input = $('input.xl-formula'), feedback = $('.try-feedback');
    const scroll = {};
    const widths = {
      [mission.taskSheet]: options.columns.map(w => Math.round(w * 7) + 8),
      [mission.dataSheet]: mission.columns.map(c => Math.round(c.width * 7) + 8)
    };
    const lastRow = {
      [mission.taskSheet]: Math.max(...Object.keys(mission.taskCells).map(r => F.parseCell(r).row)) + 1,
      [mission.dataSheet]: mission.rows.length + 1
    };
    const yellow = new Set(mission.tasks.flatMap(t => t.targets).filter(x => !x.rule && !x.pivot && !x.chart).flatMap(XQMission.spillCells));
    const content = ref => {
      const c = sheets[mission.taskSheet][ref];
      return !c ? '' : (c.f !== undefined ? '=' + c.f : String(c.v));
    };

    function inBlock(ref, block) {
      if (!block) return false;
      const c = F.parseCell(ref), a = F.parseCell(block.from), b = F.parseCell(block.to);
      return c.col >= Math.min(a.col, b.col) && c.col <= Math.max(a.col, b.col) && c.row >= Math.min(a.row, b.row) && c.row <= Math.max(a.row, b.row);
    }

    function draw() {
      const view = me.view, onTask = view === mission.taskSheet;
      const cols = widths[view].map((w, i) => [F.numToCol(i + 1), w]);
      const rows = Array.from({ length: lastRow[view] }, (_, i) => i + 1);
      const block = me.drag && me.drag.sheet === view ? me.drag : (me.pending && me.pending.sheet === view ? me.pending : null);
      const spilled = spills(sheets, view);
      XQXl.paint(box, XQXl.grid({
        cols, rows,
        cell: ref => {
          const c = sheets[view][ref];
          const selected = onTask && me.selected === ref;
          const editing = onTask && me.editing === ref;
          const style = onTask ? (mission.taskCells[ref] || {}).s : (c && c.s);
          let text = c ? display(style, resultOf(sheets, view, ref)) : '';
          const s = spilled[ref];
          if (s && !c) text = display((mission.taskCells[s.from] || {}).s, { v: s.v });
          if (editing) text = input.value;
          const classes = [
            onTask && yellow.has(ref) ? 'yellow' : '',
            c && c.s === 'header' ? 'head' : '',
            c && (c.s === 'title' || c.s === 'label') ? 'bold' : '',
            c && typeof resultOf(sheets, view, ref).v === 'number' && !editing ? 'num' : '',
            selected && !me.editing ? 'active' : '',
            editing ? 'editing' : '',
            inBlock(ref, block) ? 'range' : ''
          ].filter(Boolean).join(' ');
          const extra = selected && !me.editing && content(ref) !== '' ? '<span class="handle" data-t="handle"></span>' : '';
          return { text, classes, extra };
        }
      }));
      $('.xl-name').textContent = me.editing || (onTask ? me.selected : '');
      $('.xl-tabs').innerHTML = XQXl.tabs(Object.keys(sheets), view);
    }

    function switchTo(sheet) {
      scroll[me.view] = [box.scrollTop, box.scrollLeft];
      me.view = sheet;
      me.pending = null;
      draw();
      [box.scrollTop, box.scrollLeft] = scroll[sheet] || [0, 0];
    }

    const PARTS = {
      XLOOKUP: ['lookup_value', 'lookup_array', 'return_array', '[if_not_found]', '[match_mode]'],
      SUMIFS: ['sum_range', 'criteria_range1', 'criteria1', '[criteria_range2]', '[criteria2]'],
      IF: ['logical_test', '[value_if_true]', '[value_if_false]'],
      AND: ['logical1', '[logical2]'], OR: ['logical1', '[logical2]'],
      TRIM: ['text'], PROPER: ['text'], UPPER: ['text'], LOWER: ['text'],
      LEFT: ['text', '[num_chars]'], RIGHT: ['text', '[num_chars]'],
      MID: ['text', 'start_num', 'num_chars'], FIND: ['find_text', 'within_text', '[start_num]']
    };
    function tip() {
      const typed = me.editing ? input.value.slice(0, input.selectionStart).replace(/"[^"]*"?/g, '') : '';
      const call = /(?<![A-Z])(XLOOKUP|SUMIFS|IF|AND|OR|TRIM|PROPER|UPPER|LOWER|LEFT|RIGHT|MID|FIND)\(([^()]*)$/i.exec(typed);
      const bar = $('.xl-tip');
      bar.hidden = !call;
      if (!call) return;
      const name = call[1].toUpperCase(), now = call[2].split(',').length - 1;
      bar.innerHTML = `${name}(${PARTS[name].map((part, i) => i === now ? `<b>${part}</b>` : part).join(', ')})`;
    }

    let want = [0, 0], settling = 0, redraws = 0;
    function redraw() {
      // While a lost position is still being put back, keep aiming at the position before it was lost.
      if (!settling) want = [box.scrollTop, box.scrollLeft];
      draw();
      const put = () => { box.scrollTop = want[0]; box.scrollLeft = want[1]; };
      const lost = () => Math.abs(box.scrollTop - want[0]) > 1 || Math.abs(box.scrollLeft - want[1]) > 1;
      put();
      // Some browsers drop the scroll position a moment after the grid is rebuilt, which sends the sheet back to row 1.
      // Check over the next two frames and put it back, so the cells being worked on never leave the screen.
      if (want[0] > 0 || want[1] > 0) {
        const token = settling = ++redraws;
        const check = left => requestAnimationFrame(() => {
          if (lost()) put();
          if (left && token === redraws) check(left - 1);
          else if (token === redraws) settling = 0;
        });
        check(2);
      } else settling = 0;
      tip();
    }

    // As in Excel, moving to a cell brings it into view if it is off screen or hidden under the headings.
    function showCell(ref) {
      const cell = box.querySelector(`[data-t="cell:${ref}"]`), corner = box.querySelector('th.corner');
      if (!cell) return;
      const view = box.getBoundingClientRect(), r = cell.getBoundingClientRect();
      const top = view.top + (corner ? corner.offsetHeight : 0), left = view.left + (corner ? corner.offsetWidth : 0);
      if (r.top < top) box.scrollTop -= top - r.top;
      else if (r.bottom > view.bottom) box.scrollTop += r.bottom - view.bottom;
      if (r.left < left) box.scrollLeft -= left - r.left;
      else if (r.right > view.right) box.scrollLeft += r.right - view.right;
      want = [box.scrollTop, box.scrollLeft];
    }

    function select(ref) {
      me.selected = ref;
      me.editing = null;
      me.pending = null;
      input.value = content(ref);
      redraw();
      showCell(ref);
      input.focus({ preventScroll: true });
      input.select();
    }

    // F2 or a double-click opens what the cell already holds, with the cursor at the end.
    function openCell() {
      if (me.editing || me.view !== mission.taskSheet) return;
      if (given(me.selected)) return tell('That cell is already filled in for you. Click a yellow cell.');
      me.editing = me.selected;
      input.focus({ preventScroll: true });
      input.setSelectionRange(input.value.length, input.value.length);
      tell('');
      showNext(false);
      redraw();
    }

    function tell(html, good) {
      $('.try-why').hidden = true;
      feedback.innerHTML = html;
      feedback.className = 'try-feedback' + (html ? (good ? ' good' : ' bad') : '');
    }

    function showNext(solved) {
      const area = $('.try-next');
      area.innerHTML = '';
      if (!solved) return;
      for (const b of options.buttons) {
        const el = document.createElement('button');
        el.textContent = b.label;
        if (b.primary) el.className = 'primary';
        el.addEventListener('click', b.go);
        area.appendChild(el);
      }
    }

    function judge(quiet) {
      const book = { sheets: {}, names: {}, tables: {} };
      for (const [name, cells] of Object.entries(sheets)) {
        book.sheets[name] = {};
        for (const [ref, c] of Object.entries(cells)) {
          book.sheets[name][ref] = c.f === undefined ? { v: c.v } : { f: c.f, ...resultOf(sheets, name, ref) };
        }
      }
      const checked = XQCheckers[mission.checker].check(book, { ...mission, tasks: [task] });
      const sound = name => { if (!quiet) XQSound.play(name); };
      if (checked.fatal) { showNext(false); sound('wrong'); return tell(esc(checked.fatal)); }
      const result = checked.tasks[0];
      const filled = task.targets.filter(t => content(t.cell) !== '');
      if (!filled.length) { showNext(false); return tell(''); }
      if (result.ok) {
        const only = task.targets[0];
        const answer = task.targets.length > 1 ? 'Every yellow cell is right.' : `${only.cell} shows ${esc(display((mission.taskCells[only.cell] || {}).s, { v: book.sheets[mission.taskSheet][only.cell].v }))}.`;
        tell(`✓ <strong>You did it!</strong> ${answer}`, true);
        showNext(true);
        sound('solved');
        return options.onSolved(index);
      }
      showNext(false);
      const wrong = result.issues
        .map(s => ({ text: s.text, cells: s.cells.filter(c => content(c) !== '') }))
        .filter(s => s.cells.length);
      sound(wrong.length ? 'wrong' : 'good');
      if (wrong.length && !quiet && options.onMiss) options.onMiss();
      if (!wrong.length) {
        const typedOnly = task.targets.every(t => t.kind === 'type' || t.kind === 'text');
        return tell(typedOnly ? `✓ ${esc(filled.map(t => t.cell).join(', '))} is right. Keep going: the other yellow boxes are still empty.` : `✓ ${esc(filled.map(t => t.cell).join(', '))} is right. Now copy it: click ${esc(filled[0].cell)} again, then drag the little green square in its corner down over the other yellow cells.`, true);
      }
      tell(wrong.slice(0, 2).map(s => `<div><code>${esc(s.cells.join(', '))}</code> ${esc(s.text)}</div>`).join(''));
      const why = $('.try-why');
      why.hidden = false;
      why.onclick = () => XQExplain.open({ mission, book, task, columns: options.columns });
    }

    function store(ref, text) {
      const cells = sheets[mission.taskSheet];
      me.span = null;
      if (text === '') { delete cells[ref]; return true; }
      if (text.startsWith('=')) {
        const formula = tidy(text);
        if (formula === null) return false;
        cells[ref] = { f: formula };
      } else {
        const plain = text.replace(/[$,\s]/g, '');
        cells[ref] = { v: plain !== '' && !isNaN(Number(plain)) ? Number(plain) : text };
      }
      return true;
    }

    const given = ref => !!(mission.taskCells[ref] && mission.taskCells[ref].v !== undefined);

    function commit(move) {
      const ref = me.editing;
      if (!ref) return true;
      if (!store(ref, input.value.trim())) {
        XQSound.play('wrong');
        tell('Excel would say "There\'s a problem with this formula". Check your brackets and quote marks.');
        return false;
      }
      if (me.view !== mission.taskSheet) switchTo(mission.taskSheet);
      const at = F.parseCell(ref);
      // As in Excel: Tab moves right, and Enter after a run of Tabs drops to the row below where the run began.
      if (move === 'right') {
        me.returnCol = me.returnCol || at.col;
        select(F.numToCol(at.col + 1) + at.row);
      } else if (move) {
        select(F.numToCol(me.returnCol || at.col) + (at.row + 1));
        me.returnCol = null;
      } else select(ref);
      judge();
      return true;
    }

    // While a formula waits for a reference, clicking a cell writes its address, as in Excel.
    function wantsReference() {
      if (!me.editing || !input.value.startsWith('=')) return false;
      if (me.pending && input.selectionStart === me.pending.end) return true;
      return /[=(,&+\-*/<>^:]\s*$/.test(input.value.slice(0, input.selectionStart));
    }

    function writeReference(from, to) {
      const p = me.pending;
      const start = p && input.selectionStart === p.end ? p.start : input.selectionStart;
      const end = p && input.selectionStart === p.end ? p.end : input.selectionEnd;
      const sheet = me.view === mission.taskSheet ? '' : me.view + '!';
      const text = sheet + from + (to === from ? '' : ':' + to);
      input.value = input.value.slice(0, start) + text + input.value.slice(end);
      input.setSelectionRange(start + text.length, start + text.length);
      me.pending = { start, end: start + text.length, from, to, sheet: me.view };
      redraw();
    }

    box.addEventListener('pointerdown', e => {
      const hit = e.target.closest('[data-t]');
      e.preventDefault();
      input.focus({ preventScroll: true });
      // Touch screens keep sending events to the spot first touched; let them follow the finger instead.
      if (e.target.releasePointerCapture) { try { e.target.releasePointerCapture(e.pointerId); } catch (err) { /* nothing held */ } }
      // The fill square is tiny: a press close to it counts as grabbing it, even a little outside its cell.
      const square = box.querySelector('[data-t="handle"]');
      if (square) {
        const r = square.getBoundingClientRect();
        if (Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) <= 18) { me.drag = { fill: true, from: me.selected, to: me.selected, sheet: me.view }; return; }
      }
      if (!hit) return;
      if (hit.dataset.t === 'handle') { me.drag = { fill: true, from: me.selected, to: me.selected, sheet: me.view }; return; }
      if (!hit.dataset.t.startsWith('cell:')) return;
      const ref = hit.dataset.t.slice(5);
      if (wantsReference()) {
        me.drag = { point: true, from: ref, to: ref, sheet: me.view };
        if (!me.toldPoint) { me.toldPoint = true; tell('You are writing a formula, so clicking a cell adds it to the formula. Press Enter to finish, then click where you want to go.'); }
        return redraw();
      }
      me.toldPoint = false;
      const twice = me.press && me.press.ref === ref && e.timeStamp - me.press.time < 450;
      me.press = { ref, time: e.timeStamp };
      if (twice && ref === me.selected) return openCell();
      if (me.editing && !commit(false)) return;
      me.returnCol = null;
      if (me.view === mission.taskSheet) select(ref);
    });
    box.addEventListener('pointerover', e => {
      const cell = me.drag && e.target.closest('[data-t^="cell:"]');
      if (!cell || cell.dataset.t.slice(5) === me.drag.to) return;
      me.drag.to = cell.dataset.t.slice(5);
      redraw();
    });
    me.onUp = () => {
      const d = me.drag;
      if (!d) return;
      me.drag = null;
      if (d.point) return writeReference(d.from, d.to);
      const a = F.parseCell(d.from), b = F.parseCell(d.to);
      const source = sheets[mission.taskSheet][d.from];
      const down = a.col === b.col && b.row !== a.row, across = a.row === b.row && b.col !== a.col;
      if (source && (down || across)) {
        // As in Excel, copying down and then across (or the other way round) fills the whole block.
        const kept = me.span && me.span.from === d.from ? me.span : { rows: 0, cols: 0 };
        const span = { from: d.from, rows: down ? b.row - a.row : kept.rows, cols: across ? b.col - a.col : kept.cols };
        const upTo = n => Array.from({ length: Math.abs(n) + 1 }, (_, i) => i * Math.sign(n));
        for (const dr of upTo(span.rows)) for (const dc of upTo(span.cols)) {
          const ref = F.numToCol(a.col + dc) + (a.row + dr);
          if ((!dr && !dc) || given(ref)) continue;
          sheets[mission.taskSheet][ref] = source.f === undefined ? { ...source } : { f: F.shift(source.f, dr, dc) };
        }
        me.span = span;
      }
      redraw();
      judge();
    };
    // If the browser cancels a drag (a touch screen starting to scroll, say), do not stay stuck in it.
    me.onCancel = () => { if (me.drag) { me.drag = null; redraw(); } };
    document.addEventListener('pointercancel', me.onCancel);
    document.addEventListener('pointerup', me.onUp);

    $('.xl-tabs').addEventListener('mousedown', e => e.preventDefault());
    $('.xl-tabs').addEventListener('click', e => {
      const tab = e.target.closest('[data-t^="tab:"]');
      if (tab) switchTo(tab.dataset.t.slice(4));
      input.focus({ preventScroll: true });
    });

    input.addEventListener('input', () => {
      me.pending = null;
      if (!me.editing) {
        if (given(me.selected)) {
          input.value = content(me.selected);
          return tell('That cell is already filled in for you. Click a yellow cell.');
        }
        me.editing = me.selected;
        tell('');
        showNext(false);
      }
      redraw();
    });

    input.addEventListener('keydown', e => {
      const arrows = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        if (me.editing) commit(e.key === 'Enter' ? true : 'right');
        else if (me.view === mission.taskSheet) {
          const at = F.parseCell(me.selected);
          select(F.numToCol(at.col + (e.key === 'Tab' ? 1 : 0)) + (at.row + (e.key === 'Enter' ? 1 : 0)));
        }
      } else if (e.key === 'Escape') {
        if (me.view !== mission.taskSheet) switchTo(mission.taskSheet);
        select(me.editing || me.selected);
      } else if (e.key === 'F2') {
        e.preventDefault();
        openCell();
      } else if (e.key === 'F4') {
        e.preventDefault();
        let at = 0;
        const caret = input.selectionStart;
        for (const t of F.tokenize(input.value)) {
          if (t.t === 'ref' && caret > at && caret <= at + t.v.length) {
            const locked = cycleLock(t.v);
            input.value = input.value.slice(0, at) + locked + input.value.slice(at + t.v.length);
            input.setSelectionRange(at + locked.length, at + locked.length);
            if (me.pending) me.pending = { ...me.pending, start: at, end: at + locked.length };
            redraw();
            break;
          }
          at += t.v.length;
        }
      } else if (e.ctrlKey && e.shiftKey && e.key === 'ArrowDown' && me.pending) {
        e.preventDefault();
        const from = F.parseCell(me.pending.from);
        let row = from.row;
        while (sheets[me.pending.sheet][F.numToCol(from.col) + (row + 1)]) row++;
        writeReference(me.pending.from, F.numToCol(from.col) + row);
      } else if (!me.editing && arrows[e.key] && me.view === mission.taskSheet) {
        e.preventDefault();
        const at = F.parseCell(me.selected), [dr, dc] = arrows[e.key];
        select(F.numToCol(Math.max(1, at.col + dc)) + Math.max(1, at.row + dr));
      } else if (!me.editing && (e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault();
        if (!given(me.selected)) { store(me.selected, ''); select(me.selected); judge(); }
      } else if (!me.editing && e.ctrlKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        me.clip = me.selected;
      } else if (!me.editing && e.ctrlKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        const source = me.clip && sheets[mission.taskSheet][me.clip];
        if (!source || given(me.selected)) return;
        const a = F.parseCell(me.clip), b = F.parseCell(me.selected);
        sheets[mission.taskSheet][me.selected] = source.f === undefined ? { ...source } : { f: F.shift(source.f, b.row - a.row, b.col - a.col) };
        select(me.selected);
        judge();
      }
    });

    $('.try-hint').addEventListener('click', () => {
      me.hints = Math.min(task.hints.length, me.hints + 1);
      $('.try-hints').innerHTML = `<p class="hint">💡 ${esc(task.hints[me.hints - 1])}</p>`;
      $('.try-hint').disabled = me.hints === task.hints.length;
    });
    const demo = $('.try-demo');
    if (demo) demo.addEventListener('click', () => options.onDemo(task.demo));
    $('.try-reset').addEventListener('click', () => {
      for (const t of task.targets) delete sheets[mission.taskSheet][t.cell];
      me.span = null;
      switchTo(mission.taskSheet);
      select('A1');
      tell('');
      showNext(false);
    });

    $('.xl-bar').insertAdjacentHTML('afterend', '<div class="xl-tip" hidden></div>');
    draw();
    // Open on this task's heading, so its numbers are in view. A short window shows the answer cell instead.
    const heading = Object.keys(mission.taskCells).find(r => String(mission.taskCells[r].v).startsWith(`Task ${index + 1}:`));
    const row = n => box.querySelector(`[data-t="row:${n}"]`);
    const top = row(F.parseCell(heading).row), answer = row(F.parseCell(task.targets[0].cell).row), header = box.querySelector('th.corner');
    box.scrollTop = Math.max(top.offsetTop - header.offsetHeight, answer.offsetTop + 2 * answer.offsetHeight - box.clientHeight);
    input.value = content(me.selected);
    input.focus({ preventScroll: true });
    input.select();
    judge(true);
  }

  // What a cell would show with this formula, on an untouched copy of the mission.
  function answer(mission, ref, formula, typed) {
    const sheets = makeSheets(mission);
    sheets[mission.taskSheet][ref] = typed ? { v: formula !== '' && !isNaN(Number(formula)) ? Number(formula) : formula } : { f: formula };
    return String(display((mission.taskCells[ref] || {}).s, resultOf(sheets, mission.taskSheet, ref)));
  }

  window.XQPractice = { start, stop, display: (style, cell) => display(style, cell), answer, makeSheets, resultOf, arrayOf, coach, forget: id => { delete books[id]; } };
})();
