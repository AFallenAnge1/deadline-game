/* Draws the pretend Excel window used by Pip's lessons and the "Try it" round. */
(function () {
  'use strict';

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const MENU = ['File', 'Home', 'Insert', 'Page Layout', 'Formulas', 'Data', 'Review', 'View'];
  const group = (name, inner) => `<div class="xl-group"><div>${inner}</div><small>${name}</small></div>`;
  // Only there to look familiar: the ribbon buttons do nothing.
  const RIBBON = `<div class="xl-ribbon" aria-hidden="true">
    ${group('Clipboard', '<b class="big">📋</b><span>✂</span><span>⧉</span>')}
    ${group('Font', '<span class="box">Aptos ▾</span><span class="box">11 ▾</span><b>B</b><i>I</i><u>U</u>')}
    ${group('Alignment', '<span>⯇≡</span><span>≡</span><span>≡⯈</span><span class="box">Wrap Text</span>')}
    ${group('Number', '<span class="box">General ▾</span><span>$</span><span>%</span><span>,</span>')}
    ${group('Editing', '<span>Σ AutoSum</span><span>⇅ Sort</span><span>🔍 Find</span>')}
  </div>`;

  /* o = { title, save, banner, name, formula, grid, tabs, tab }. save, banner, formula and grid are HTML. */
  const frame = o => `<div class="xl-title"><span>${esc(o.title)}</span>${o.save || ''}<span aria-hidden="true">—&ensp;▢&ensp;✕</span></div>
    <div class="xl-menu" aria-hidden="true">${MENU.map(m => `<span class="${m === 'Home' ? 'on' : ''}">${m}</span>`).join('')}</div>
    ${RIBBON}
    ${o.banner || ''}
    <div class="xl-bar"><span class="xl-name">${esc(o.name || '')}</span><span class="xl-fx">fx</span>${o.formula}</div>
    <div class="xl-grid">${o.grid}</div>
    <div class="xl-tabs">${tabs(o.tabs, o.tab)}</div>
    <div class="xl-status" aria-hidden="true"><span>Ready</span><span>− ───●─── + 100%</span></div>`;

  const tabs = (list, active) => list.map(t => `<span data-t="tab:${esc(t)}" class="${t === active ? 'on' : ''}">${esc(t)}</span>`).join('');

  /*
   * grid({ cols:[[letter, px]], rows:[number | '…'], cell(ref, row) => { text, classes, extra } })
   * Empty columns and rows are added around the sheet so it fills the window like real Excel.
   */
  function grid({ cols, rows, cell }) {
    const all = cols.slice();
    let n = XQFormula.colToNum(cols[cols.length - 1][0]);
    for (let i = 0; i < 14; i++) all.push([XQFormula.numToCol(++n), 78]);
    const list = rows.slice();
    let last = rows[rows.length - 1];
    for (let i = 0; i < 14; i++) list.push(++last);

    const head = '<tr><th class="corner"></th>' + all.map(([L, w]) => `<th data-t="col:${L}" style="width:${w}px;min-width:${w}px">${L}</th>`).join('') + '</tr>';
    const body = list.map(row => {
      if (row === '…') return `<tr class="gap"><th>⋮</th><td colspan="${cols.length}">more rows, tucked away to fit the screen</td></tr>`;
      const line = all.map(([L]) => cell(L + row, row) || {});
      return `<tr><th data-t="row:${row}">${row}</th>` + all.map(([L, w], i) => {
        const c = line[i];
        if (c.skip) return '';
        // Like Excel, long words run on into the next cell when that one is empty.
        const next = line[i + 1];
        const spill = typeof c.text === 'string' && c.text.length * 7 > w && next && (next.text === undefined || next.text === '') && !/(head|yellow|editing|clip|boxed|filled)/.test(c.classes || '');
        return `<td data-t="cell:${L + row}" class="${c.classes || ''}${spill ? ' spill' : ''}" ${c.span ? `colspan="${c.span}"` : `style="max-width:${w}px"`}><span>${esc(c.text === undefined ? '' : c.text)}</span>${c.extra || ''}</td>`;
      }).join('') + '</tr>';
    }).join('');
    return `<table>${head}${body}</table>`;
  }

  /*
   * paint(box, html) puts a grid into its scrolling box. Rebuilding the whole grid on every click empties the box for a
   * moment, and some browsers send the sheet back to row 1 when that happens, so only the cells that changed are swapped.
   */
  function paint(box, html) {
    const old = box.querySelector('table');
    const holder = document.createElement('div');
    holder.innerHTML = html;
    const fresh = holder.firstElementChild;
    if (!old || !fresh || old.rows.length !== fresh.rows.length) { box.innerHTML = html; return; }
    const mine = Array.from(old.rows), theirs = Array.from(fresh.rows);
    theirs.forEach((row, i) => {
      const cells = Array.from(row.cells), had = Array.from(mine[i].cells);
      if (cells.length !== had.length || mine[i].className !== row.className) { mine[i].replaceWith(row); return; }
      cells.forEach((cell, j) => { if (had[j].outerHTML !== cell.outerHTML) had[j].replaceWith(cell); });
    });
  }

  window.XQXl = { frame, grid, tabs, paint };
})();
