/* A small Excel formula tokenizer and parser: enough to inspect what a player wrote. */
(function () {
  'use strict';

  const colToNum = s => s.toUpperCase().split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
  function numToCol(n) {
    let s = '';
    while (n > 0) { s = String.fromCharCode(65 + ((n - 1) % 26)) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function parseCell(ref) {
    const m = /^\$?([A-Z]+)\$?(\d+)$/i.exec(ref);
    return m ? { col: colToNum(m[1]), row: Number(m[2]) } : null;
  }

  const SHEET = String.raw`(?:(?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!)?`;
  const CELL = String.raw`\$?[A-Za-z]{1,3}\$?\d+`;
  const REF = new RegExp('^' + SHEET + '(?:' + CELL + '(?::' + CELL + ')?|' +
    String.raw`\$?[A-Za-z]{1,3}:\$?[A-Za-z]{1,3}|\$?\d+:\$?\d+)(?![\w(\[!])`);

  function tokenize(src) {
    const out = [];
    let i = 0;
    const rest = () => src.slice(i);
    const push = (t, v) => { out.push({ t, v }); i += v.length; };
    while (i < src.length) {
      let m;
      if ((m = /^\s+/.exec(rest()))) { push('ws', m[0]); continue; }
      if ((m = /^"(?:[^"]|"")*"/.exec(rest()))) { push('str', m[0]); continue; }
      if ((m = REF.exec(rest()))) { push('ref', m[0]); continue; }
      // Structured reference: Table[Column] or Table[[#Data],[Column]]
      if ((m = /^[A-Za-z_\\][\w.]*\[/.exec(rest()))) {
        let depth = 1, j = i + m[0].length;
        while (j < src.length && depth) {
          if (src[j] === "'") j++;
          else if (src[j] === '[') depth++;
          else if (src[j] === ']') depth--;
          j++;
        }
        push('struct', src.slice(i, j)); continue;
      }
      if ((m = /^#(?:N\/A|NAME\?|VALUE!|REF!|DIV\/0!|NUM!|NULL!|SPILL!|CALC!)/.exec(rest()))) { push('err', m[0]); continue; }
      if ((m = /^(?:\d+(?:\.\d+)?(?:E[+-]?\d+)?|\.\d+)/i.exec(rest()))) { push('num', m[0]); continue; }
      if ((m = /^[A-Za-z_\\@][\w.]*(?=\()/.exec(rest()))) { push('func', m[0]); continue; }
      if ((m = /^[A-Za-z_\\][\w.]*/.exec(rest()))) { push('name', m[0]); continue; }
      if ((m = /^(?:<=|>=|<>|[-+*/^&=<>%(),:{};@#])/.exec(rest()))) { push('op', m[0]); continue; }
      push('op', src[i]);
    }
    return out;
  }

  // Move the relative parts of every reference (used to expand Excel's "shared" formulas).
  function shift(src, dRow, dCol) {
    return tokenize(src).map(tk => {
      if (tk.t !== 'ref') return tk.v;
      const bang = tk.v.lastIndexOf('!');
      const prefix = tk.v.slice(0, bang + 1);
      return prefix + tk.v.slice(bang + 1).split(':').map(part => {
        const m = /^(\$?)([A-Za-z]*)(\$?)(\d*)$/.exec(part);
        let [, a1, col, a2, row] = m;
        if (col) {
          if (!a1) col = numToCol(colToNum(col) + dCol);
          if (row && !a2) row = String(Number(row) + dRow);
          return a1 + col + a2 + row;
        }
        // Row-only part such as "$3": the "$" was captured as a1.
        return a1 + (a1 || a2 ? row : String(Number(row) + dRow));
      }).join(':');
    }).join('');
  }

  const PREC = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '&': 2, '+': 3, '-': 3, '*': 4, '/': 4, '^': 5 };

  function parse(src) {
    const tokens = tokenize(src.replace(/^=/, '')).filter(t => t.t !== 'ws');
    let p = 0;
    const peek = () => tokens[p];
    const isOp = v => peek() && peek().t === 'op' && peek().v === v;

    function primary() {
      const t = tokens[p++];
      if (!t) return { t: 'missing' };
      if (t.t === 'num') return { t: 'num', v: Number(t.v) };
      if (t.t === 'str') return { t: 'str', v: t.v.slice(1, -1).replace(/""/g, '"') };
      if (t.t === 'ref') return { t: 'ref', v: t.v };
      if (t.t === 'struct') return { t: 'struct', v: t.v };
      if (t.t === 'name') return { t: 'name', v: t.v };
      if (t.t === 'err') return { t: 'err', v: t.v };
      if (t.t === 'func') {
        const name = t.v.toUpperCase().replace(/^@?(_XLFN\.|_XLWS\.)*/, '');
        p++; // "("
        const args = [];
        if (!isOp(')')) {
          for (;;) {
            args.push(isOp(',') || isOp(')') ? { t: 'missing' } : expr(0));
            if (isOp(',')) { p++; continue; }
            break;
          }
        }
        p++; // ")"
        return { t: 'call', name, args };
      }
      if (t.v === '(') { const e = expr(0); p++; return e; }
      if (t.v === '-' || t.v === '+' || t.v === '@') return { t: 'un', op: t.v, a: primary() };
      return { t: 'other', v: t.v };
    }

    // A percent sign after a number means "divided by 100".
    const percent = node => { while (isOp('%')) { p++; node = { t: 'bin', op: '/', a: node, b: { t: 'num', v: 100 } }; } return node; };
    function expr(min) {
      let left = percent(primary());
      while (peek() && peek().t === 'op' && PREC[peek().v] && PREC[peek().v] > min) {
        const op = tokens[p++].v;
        left = { t: 'bin', op, a: left, b: percent(expr(PREC[op])) };
      }
      return left;
    }
    return expr(0);
  }

  function findCalls(node, name, found = []) {
    if (!node || typeof node !== 'object') return found;
    if (node.t === 'call') {
      if (node.name === name) found.push(node);
      node.args.forEach(a => findCalls(a, name, found));
    } else {
      findCalls(node.a, name, found);
      findCalls(node.b, name, found);
    }
    return found;
  }

  window.XQFormula = { tokenize, shift, parse, findCalls, parseCell, colToNum, numToCol };
})();
