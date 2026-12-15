/* Reads an uploaded .xlsx entirely in the browser: values, formulas, names, tables, conditional formats, PivotTables and charts. */
(function () {
  'use strict';

  class UploadError extends Error {}

  async function inflate(bytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new UploadError('This browser is too old to open Excel files. Use a current Microsoft Edge or Google Chrome.');
    }
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function unzip(buffer) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    if (bytes[0] === 0xd0 && bytes[1] === 0xcf) {
      throw new UploadError('That file is an old .xls or is password-protected. In Excel use File > Save As > "Excel Workbook (.xlsx)", with no password.');
    }
    let end = -1;
    for (let i = bytes.length - 22; i >= 0 && i > bytes.length - 70000; i--) {
      if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
    }
    if (end < 0) throw new UploadError('That is not an Excel workbook. Upload the .xlsx file you saved from Excel.');
    const count = view.getUint16(end + 10, true);
    let p = view.getUint32(end + 16, true);
    const dec = new TextDecoder();
    const entries = {};
    for (let n = 0; n < count; n++) {
      const method = view.getUint16(p + 10, true);
      const size = view.getUint32(p + 20, true);
      const nameLen = view.getUint16(p + 28, true);
      const skip = view.getUint16(p + 30, true) + view.getUint16(p + 32, true);
      const local = view.getUint32(p + 42, true);
      const name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      entries[name] = { method, data: bytes.subarray(start, start + size) };
      p += 46 + nameLen + skip;
    }
    return {
      async text(name) {
        const e = entries[name];
        if (!e) return null;
        return dec.decode(e.method === 0 ? e.data : await inflate(e.data));
      }
    };
  }

  const xml = text => new DOMParser().parseFromString(text, 'application/xml');
  const all = (node, name) => Array.from(node.getElementsByTagNameNS('*', name));
  const first = (node, name) => node.getElementsByTagNameNS('*', name)[0] || null;
  const textOf = node => all(node, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');

  function resolvePath(base, target) {
    if (target.startsWith('/')) return target.slice(1);
    const parts = base.split('/').slice(0, -1);
    for (const seg of target.split('/')) {
      if (seg === '..') parts.pop(); else if (seg !== '.') parts.push(seg);
    }
    return parts.join('/');
  }

  async function rels(zip, partPath) {
    const i = partPath.lastIndexOf('/');
    const text = await zip.text(partPath.slice(0, i) + '/_rels/' + partPath.slice(i + 1) + '.rels');
    const map = {};
    if (text) {
      for (const r of all(xml(text), 'Relationship')) {
        map[r.getAttribute('Id')] = { type: r.getAttribute('Type'), path: resolvePath(partPath, r.getAttribute('Target')) };
      }
    }
    return map;
  }

  function readSheet(doc, shared) {
    const cells = {};
    const masters = {};
    const children = [];
    const arrays = [];
    for (const c of all(doc, 'c')) {
      const ref = c.getAttribute('r');
      const type = c.getAttribute('t');
      const vNode = first(c, 'v');
      const fNode = first(c, 'f');
      const cell = {};
      if (type === 'inlineStr') cell.v = textOf(c);
      else if (vNode) {
        const raw = vNode.textContent;
        if (type === 's') cell.v = shared[Number(raw)];
        else if (type === 'str') cell.v = raw;
        else if (type === 'e') cell.err = raw;
        else if (type === 'b') cell.v = raw === '1';
        else cell.v = Number(raw);
      }
      if (fNode) {
        const kind = fNode.getAttribute('t');
        if (kind === 'shared') {
          const si = fNode.getAttribute('si');
          if (fNode.textContent) { masters[si] = { ref, f: fNode.textContent }; cell.f = fNode.textContent; }
          else children.push({ ref, si });
        } else {
          cell.f = fNode.textContent;
          if (kind === 'array' && fNode.getAttribute('ref')) arrays.push({ anchor: ref, range: fNode.getAttribute('ref') });
        }
      }
      cells[ref] = cell;
    }
    for (const { ref, si } of children) {
      const m = masters[si];
      if (!m) continue;
      const a = XQFormula.parseCell(m.ref), b = XQFormula.parseCell(ref);
      cells[ref].f = XQFormula.shift(m.f, b.row - a.row, b.col - a.col);
    }
    // One formula that fills a block (dynamic array / Ctrl+Shift+Enter): share it with every cell it covers.
    for (const { anchor, range } of arrays) {
      const [s, e] = range.split(':').map(XQFormula.parseCell);
      if (!e) continue;
      for (let r = s.row; r <= e.row; r++) {
        for (let c = s.col; c <= e.col; c++) {
          const ref = XQFormula.numToCol(c) + r;
          const cell = cells[ref] = cells[ref] || {};
          cell.f = cells[anchor].f;
          cell.spill = { row: r - s.row, col: c - s.col, rows: e.row - s.row + 1, cols: e.col - s.col + 1 };
        }
      }
    }
    return cells;
  }

  function readFormats(doc) {
    const out = [];
    // The newer extension copies keep their range in a child element, so they have no sqref attribute.
    for (const block of all(doc, 'conditionalFormatting')) {
      const sqref = block.getAttribute('sqref');
      if (!sqref) continue;
      for (const rule of all(block, 'cfRule')) {
        out.push({
          ranges: sqref.split(/\s+/),
          type: rule.getAttribute('type'),
          operator: rule.getAttribute('operator'),
          rank: Number(rule.getAttribute('rank') || 0),
          percent: rule.getAttribute('percent') === '1',
          bottom: rule.getAttribute('bottom') === '1',
          formulas: all(rule, 'formula').map(f => f.textContent)
        });
      }
    }
    return out;
  }

  // One PivotTable: which column headers sit in Rows, Columns and Values, and which items are filtered away.
  async function readPivot(zip, path, sheet) {
    const text = await zip.text(path);
    if (!text) return null;
    const doc = xml(text);
    const cacheRel = Object.values(await rels(zip, path)).find(r => r.type.endsWith('/pivotCacheDefinition'));
    const cacheText = cacheRel && await zip.text(cacheRel.path);
    if (!cacheText) return null;
    const cache = xml(cacheText);
    const fields = all(cache, 'cacheField').map(f => {
      const shared = first(f, 'sharedItems');
      const group = first(f, 'fieldGroup'), range = group && first(group, 'rangePr');
      return {
        name: f.getAttribute('name'),
        items: shared ? Array.from(shared.children).map(i => i.getAttribute('v')) : [],
        formula: f.getAttribute('formula'),
        // Grouping a Date by months adds a field "Months (Date)" that stands for the Date itself.
        base: group && group.getAttribute('base') !== null && range ? Number(group.getAttribute('base')) : null,
        by: range ? range.getAttribute('groupBy') : null
      };
    });
    const groups = {}, calculated = {};
    for (const f of fields) {
      if (f.base !== null && fields[f.base]) {
        (groups[fields[f.base].name] = groups[fields[f.base].name] || []).push(f.by);
        f.name = fields[f.base].name;
      }
      if (f.formula) calculated[f.name] = f.formula;
    }
    const settings = all(first(doc, 'pivotFields') || doc, 'pivotField').map(f => all(f, 'item').filter(i => i.hasAttribute('x'))
      .map(i => ({ at: Number(i.getAttribute('x')), hidden: i.getAttribute('h') === '1' })));
    const axis = (box, tag, attribute) => {
      const node = first(doc, box);
      const names = node ? all(node, tag).map(n => Number(n.getAttribute(attribute))).filter(n => n >= 0).map(n => fields[n].name) : [];
      // Months and Years of one Date are still the one Date.
      return names.filter((n, i) => names.indexOf(n) === i);
    };
    const visible = {};
    settings.forEach((list, i) => {
      if (list.some(item => item.hidden)) visible[fields[i].name] = list.filter(item => !item.hidden).map(item => fields[i].items[item.at]);
    });
    for (const page of all(doc, 'pageField')) {
      const i = Number(page.getAttribute('fld'));
      const picked = page.getAttribute('item');
      if (picked !== null && settings[i][Number(picked)]) visible[fields[i].name] = [fields[i].items[settings[i][Number(picked)].at]];
    }
    const source = first(cache, 'worksheetSource');
    return {
      sheet,
      name: doc.documentElement.getAttribute('name') || '',
      rows: axis('rowFields', 'field', 'x'),
      cols: axis('colFields', 'field', 'x'),
      data: all(doc, 'dataField').map(d => {
        const how = d.getAttribute('subtotal') || 'sum';
        return { field: fields[Number(d.getAttribute('fld'))].name, how: how === 'countNums' ? 'count' : how, show: d.getAttribute('showDataAs') || 'normal' };
      }),
      groups, calculated, slicers: [], timelines: [], chart: false,
      visible,
      source: source ? { sheet: source.getAttribute('sheet') || '', ref: source.getAttribute('ref'), name: source.getAttribute('name') } : null
    };
  }

  // The charts drawn on one sheet: their kind, the cells each series reads, and a typed title.
  // Waterfall, histogram, box and whisker, funnel, treemap and sunburst live in their own kind of part,
  // and point at their cells through hidden names such as _xlchart.v1.26.
  const NEWER = { waterfall: 'waterfall', boxWhisker: 'box', funnel: 'funnel', treemap: 'treemap', sunburst: 'sunburst', regionMap: 'map' };
  function readChartEx(text, sheet, names) {
    const doc = xml(text);
    const series = first(doc, 'series');
    if (!series) return null;
    const layout = series.getAttribute('layoutId');
    const type = layout === 'clusteredColumn' ? (first(series, 'binning') ? 'histogram' : 'column') : (NEWER[layout] || layout);
    const where = f => {
      const name = f && f.textContent.trim();
      return name ? (names[name.toUpperCase()] || name) : null;
    };
    const dim = (tag, kinds) => all(doc, tag).filter(d => kinds.includes(d.getAttribute('type'))).map(d => where(first(d, 'f')))[0] || null;
    const title = first(doc, 'title');
    const labels = first(series, 'dataLabels');
    const visible = labels && first(labels, 'visibility');
    return {
      sheet, type, kinds: [type],
      dataLabels: !!labels && (!visible || visible.getAttribute('value') !== '0'),
      series: [{ labels: dim('strDim', ['cat']), values: dim('numDim', ['val', 'size']) }],
      title: title ? all(title, 'v').map(t => t.textContent).join('').trim() || all(title, 't').map(t => t.textContent).join('').trim() : ''
    };
  }

  async function readCharts(zip, drawing, sheet, names = {}) {
    const out = [];
    const alt = {};
    const frames = await zip.text(drawing);
    if (frames) for (const frame of all(xml(frames), 'graphicFrame')) {
      const named = first(frame, 'cNvPr'), used = first(frame, 'chart');
      if (named && used) alt[used.getAttribute('r:id')] = named.getAttribute('descr') || '';
    }
    for (const [id, rel] of Object.entries(await rels(zip, drawing))) {
      if (rel.type.endsWith('/chartEx')) {
        const text = await zip.text(rel.path);
        const found = text && readChartEx(text, sheet, names);
        if (found) out.push(found);
        continue;
      }
      if (!rel.type.endsWith('/chart')) continue;
      const text = await zip.text(rel.path);
      const chart = text && first(xml(text), 'chart');
      if (!chart) continue;
      const plot = first(chart, 'plotArea');
      const kind = plot && Array.from(plot.children).find(n => n.localName.endsWith('Chart'));
      if (!kind) continue;
      const nameOf = node => {
        const t = node.localName.replace(/(3D)?Chart$/, '');
        return t === 'bar' ? ((first(node, 'barDir') || { getAttribute: () => 'col' }).getAttribute('val') === 'bar' ? 'bar' : 'column') : t;
      };
      // Two or more kinds in one plot (columns plus a line) make a combo chart.
      const kinds = [...new Set(Array.from(plot.children).filter(n => n.localName.endsWith('Chart')).map(nameOf))];
      const type = kinds.length > 1 ? 'combo' : kinds[0];
      const formula = (series, tag) => {
        const node = first(series, tag);
        const f = node && first(node, 'f');
        return f ? f.textContent : null;
      };
      // Axis titles sit deeper down; only a direct child is the chart's own title.
      const title = Array.from(chart.children).find(n => n.localName === 'title');
      const words = title && first(title, 'tx');
      const source = first(xml(text), 'pivotSource'), made = source && first(source, 'name');
      const legend = first(chart, 'legend'), side = legend && first(legend, 'legendPos');
      const style = all(xml(text), 'style').find(n => n.getAttribute('val'));
      // Newer Excel keeps the chosen style in a part of its own; 201 is its everyday look.
      const part = Object.values(await rels(zip, rel.path)).find(r => r.type.endsWith('/chartStyle'));
      const modern = part && await zip.text(part.path);
      out.push({
        dataTable: !!first(plot, 'dTable'),
        legend: legend ? (side ? side.getAttribute('val') : 'r') : null,
        style: modern ? Number(xml(modern).documentElement.getAttribute('id')) : style ? Number(style.getAttribute('val')) : 2,
        alt: alt[id] || '',
        sheet,
        type,
        kinds,
        secondary: all(plot, 'valAx').length > 1,
        pivot: made ? made.textContent.slice(made.textContent.lastIndexOf('!') + 1) : null,
        dataLabels: all(plot, 'showVal').some(n => n.getAttribute('val') !== '0'),
        series: all(plot, 'ser').map(s => ({ labels: formula(s, 'cat'), values: formula(s, 'val') })),
        title: words ? all(words, first(words, 'strRef') ? 'v' : 't').map(t => t.textContent).join('').trim() : ''
      });
    }
    return out;
  }

  // Built-in number formats the file refers to by number only.
  const BUILTIN = { 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 5:'$#,##0', 6: '$#,##0', 7: '$#,##0.00', 8: '$#,##0.00', 9: '0%', 10: '0.00%', 14: 'm/d/yyyy', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 22: 'm/d/yyyy h:mm', 42: '$ #,##0', 44: '$ #,##0.00' };

  // One look for each style number a cell can carry.
  // Links on cells, and how the sheet is being looked at.
  async function readLinks(book, name, doc, zip, path) {
    const i = path.lastIndexOf('/');
    const text = await zip.text(path.slice(0, i) + '/_rels/' + path.slice(i + 1) + '.rels');
    // Web addresses are kept as written; they are not paths inside the file.
    const targets = {};
    if (text) for (const r of all(xml(text), 'Relationship')) targets[r.getAttribute('Id')] = r.getAttribute('Target');
    const links = book.links[name] = {};
    for (const h of all(doc, 'hyperlink')) links[h.getAttribute('ref')] = { url: targets[h.getAttribute('r:id')] || '', location: h.getAttribute('location') || '' };
    const view = first(doc, 'sheetView');
    const pane = view && first(view, 'pane');
    book.view[name] = view ? {
      formulas: ['1', 'true'].includes(view.getAttribute('showFormulas')), layout: view.getAttribute('view') || 'normal', gridlines: !['0', 'false'].includes(view.getAttribute('showGridLines')),
      zoom: Number(view.getAttribute('zoomScale') || 100),
      split: !!pane && !/frozen/i.test(pane.getAttribute('state') || ''),
      selected: all(view, 'selection').map(s => s.getAttribute('activeCell') || 'A1'),
      ranges: all(view, 'selection').map(s => s.getAttribute('sqref') || s.getAttribute('activeCell') || 'A1')
    } : {};
    book.sparklines[name] = all(doc, 'sparkline').map(s => {
      const f = first(s, 'f'), at = first(s, 'sqref');
      return { cell: at ? at.textContent : '', source: f ? f.textContent.slice(f.textContent.lastIndexOf('!') + 1).replace(/\$/g, '') : '' };
    });
  }

  // How the sheet is set up for the screen and the printer.
  function readPage(book, name, doc, index, defined) {
    const page = {};
    const pane = first(doc, 'pane');
    if (pane && /frozen/i.test(pane.getAttribute('state') || '')) page.frozenRows = Number(pane.getAttribute('ySplit') || 0);
    const setup = first(doc, 'pageSetup'), auto = first(doc, 'pageSetUpPr');
    page.landscape = !!setup && setup.getAttribute('orientation') === 'landscape';
    // Width defaults to 1 page once "fit to page" is on.
    page.fit = !!auto && ['1', 'true'].includes(auto.getAttribute('fitToPage')) && (!setup || (setup.getAttribute('fitToWidth') || '1') === '1');
    const text = tag => { const node = first(doc, tag); return node ? node.textContent : ''; };
    const margins = first(doc, 'pageMargins');
    page.margin = margins ? Number(margins.getAttribute('left')) : 0.7;
    page.header = text('oddHeader');
    page.footer = text('oddFooter');
    for (const d of defined) {
      if (d.getAttribute('localSheetId') !== String(index)) continue;
      const at = d.textContent.slice(d.textContent.lastIndexOf('!') + 1).replace(/\$/g, '');
      if (d.getAttribute('name') === '_xlnm.Print_Area') page.area = at;
      if (d.getAttribute('name') === '_xlnm.Print_Titles') page.titles = at;
    }
    book.page = book.page || {};
    book.page[name] = page;
  }

  function readStyles(text) {
    if (!text) return [];
    const doc = xml(text);
    const list = (box, tag) => { const node = first(doc, box); return node ? Array.from(node.children).filter(n => n.localName === tag) : []; };
    const codes = {};
    for (const n of list('numFmts', 'numFmt')) codes[n.getAttribute('numFmtId')] = n.getAttribute('formatCode');
    const bold = list('fonts', 'font').map(f => { const b = first(f, 'b'); return !!b && b.getAttribute('val') !== '0'; });
    const fill = list('fills', 'fill').map(f => { const p = first(f, 'patternFill'); return !!first(f, 'gradientFill') || (!!p && !['none', 'gray125', null].includes(p.getAttribute('patternType'))); });
    const border = list('borders', 'border').map(b => ['left', 'right', 'top', 'bottom'].every(side => { const e = first(b, side) || first(b, side === 'left' ? 'start' : side === 'right' ? 'end' : side); return !!e && !!e.getAttribute('style'); }));
    const named = {};
    for (const n of list('cellStyles', 'cellStyle')) named[n.getAttribute('xfId')] = n.getAttribute('name');
    return list('cellXfs', 'xf').map(x => {
      const id = x.getAttribute('numFmtId') || '0';
      const align = first(x, 'alignment');
      const lock = first(x, 'protection');
      return {
        unlocked: !!lock && lock.getAttribute('locked') === '0',
        bold: !!bold[Number(x.getAttribute('fontId') || 0)],
        fill: !!fill[Number(x.getAttribute('fillId') || 0)],
        border: !!border[Number(x.getAttribute('borderId') || 0)],
        align: align ? align.getAttribute('horizontal') : null,
        wrap: !!align && ['1', 'true'].includes(align.getAttribute('wrapText')),
        indent: align ? Number(align.getAttribute('indent') || 0) : 0,
        angle: align ? Number(align.getAttribute('textRotation') || 0) : 0,
        styleName: named[x.getAttribute('xfId') || '0'] || 'Normal',
        numFmt: codes[id] || BUILTIN[id] || 'General'
      };
    });
  }

  // How the sheet looks: cell styles, column widths, merged cells, hidden rows.
  function readLook(book, name, doc, styles) {
    const cells = book.styles[name] = {};
    for (const c of all(doc, 'c')) cells[c.getAttribute('r')] = styles[Number(c.getAttribute('s') || 0)] || {};
    const widths = book.widths[name] = {};
    for (const col of all(doc, 'col')) {
      const last = Math.min(Number(col.getAttribute('max')), 100);
      for (let n = Number(col.getAttribute('min')); n <= last; n++) widths[n] = Number(col.getAttribute('width'));
    }
    book.heights = book.heights || {};
    book.heights[name] = {};
    for (const row of all(doc, 'row')) if (row.getAttribute('ht')) book.heights[name][Number(row.getAttribute('r'))] = Number(row.getAttribute('ht'));
    book.merges[name] = all(doc, 'mergeCell').map(m => m.getAttribute('ref'));
    book.hidden[name] = all(doc, 'row').filter(row => row.getAttribute('hidden') === '1').map(row => Number(row.getAttribute('r')));
    if (all(doc, 'filterColumn').length) book.filtered[name] = true;
    // Rules for what may be typed, and grouped (outlined) rows.
    book.validations = book.validations || {};
    book.validations[name] = all(doc, 'dataValidation').map(v => {
      const f = tag => { const n = first(v, tag); return n ? n.textContent.trim() : ''; };
      const type = v.getAttribute('type') || 'any';
      const list = type === 'list';
      return {
        range: (v.getAttribute('sqref') || '').split(' ')[0], kind: type === 'textLength' ? 'length' : type, op: v.getAttribute('operator') || 'between',
        a: list ? f('formula1').replace(/^"|"$/g, '') : Number(f('formula1')), b: Number(f('formula2'))
      };
    });
    book.protection = book.protection || {};
    const guard = first(doc, 'sheetProtection');
    if (guard && guard.getAttribute('sheet') !== '0') {
      book.protection[name] = { password: !!(guard.getAttribute('password') || guard.getAttribute('hashValue')) };
    }
    book.outline = book.outline || {};
    book.outline[name] = {};
    for (const row of all(doc, 'row')) if (Number(row.getAttribute('outlineLevel') || 0) > 0) book.outline[name][Number(row.getAttribute('r'))] = Number(row.getAttribute('outlineLevel'));
  }

  async function read(buffer) {
    const zip = await unzip(buffer);
    const wbText = await zip.text('xl/workbook.xml');
    if (!wbText) throw new UploadError('That is not an .xlsx workbook. In Excel use File > Save As > "Excel Workbook (.xlsx)".');
    const wb = xml(wbText);
    const wbRels = await rels(zip, 'xl/workbook.xml');

    const sstText = await zip.text('xl/sharedStrings.xml');
    const shared = sstText ? all(xml(sstText), 'si').map(textOf) : [];

    const book = { sheets: {}, names: {}, tables: {}, formats: {}, pivots: [], charts: [], styles: {}, widths: {}, merges: {}, hidden: {}, filtered: {} };
    const styles = readStyles(await zip.text('xl/styles.xml'));
    for (const d of all(wb, 'definedName')) book.names[d.getAttribute('name').toUpperCase()] = d.textContent;
    const calc = first(wb, 'calcPr'), lock = first(wb, 'workbookProtection');
    book.calcMode = (calc && calc.getAttribute('calcMode')) || 'auto';
    book.structureLocked = !!lock && ['1', 'true'].includes(lock.getAttribute('lockStructure'));
    book.comments = {};
    book.chartSheets = [];
    book.links = {};
    book.view = {};
    const core = await zip.text('docProps/core.xml');
    const heading = core && first(xml(core), 'title');
    book.title = heading ? heading.textContent : '';
    const author = core && first(xml(core), 'creator');
    book.creator = author ? author.textContent : '';
    book.sparklines = {};

    for (const s of all(wb, 'sheet')) {
      const rid = s.getAttribute('r:id');
      const name = s.getAttribute('name');
      const path = wbRels[rid] && wbRels[rid].path;
      const text = path && await zip.text(path);
      if (!text) continue;
      const doc = xml(text);
      book.sheets[name] = readSheet(doc, shared);
      book.formats[name] = readFormats(doc);
      readLook(book, name, doc, styles);
      readPage(book, name, doc, all(wb, 'sheet').indexOf(s), all(wb, 'definedName'));
      await readLinks(book, name, doc, zip, path);
      if (wbRels[rid].type.endsWith('/chartsheet')) book.chartSheets.push(name);

      for (const rel of Object.values(await rels(zip, path))) {
        if (rel.type.endsWith('/pivotTable')) {
          const pivot = await readPivot(zip, rel.path, name);
          if (pivot) book.pivots.push(pivot);
        }
        if (rel.type.endsWith('/comments')) {
          const found = xml((await zip.text(rel.path)) || '<comments/>');
          book.comments[name] = book.comments[name] || {};
          for (const c of all(found, 'comment')) book.comments[name][c.getAttribute('ref')] = textOf(c).trim();
        }
        if (rel.type.endsWith('/drawing')) book.charts.push(...await readCharts(zip, rel.path, name, book.names));
        if (!rel.type.endsWith('/table')) continue;
        const t = first(xml(await zip.text(rel.path)), 'table') || xml(await zip.text(rel.path)).documentElement;
        if (all(t, 'filterColumn').length) book.filtered[name] = true;
        const table = {
          sheet: name,
          ref: t.getAttribute('ref'),
          headerRows: Number(t.getAttribute('headerRowCount') || 1),
          totalsRows: Number(t.getAttribute('totalsRowCount') || 0),
          columns: all(t, 'tableColumn').map(c => c.getAttribute('name')),
          style: (() => {
            const info = first(t, 'tableStyleInfo');
            const on = a => !!info && ['1', 'true'].includes(info.getAttribute(a));
            return { name: info ? info.getAttribute('name') : '', firstColumn: on('showFirstColumn'), columnStripes: on('showColumnStripes') };
          })(),
          totals: Object.fromEntries(all(t, 'tableColumn').map(c => [c.getAttribute('name'), c.getAttribute('totalsRowFunction')]))
        };
        book.tables[(t.getAttribute('displayName') || t.getAttribute('name')).toUpperCase()] = table;
      }
    }
    for (const rel of Object.values(wbRels)) {
      const slicer = rel.type.endsWith('/slicerCache'), timeline = rel.type.endsWith('/timelineCache');
      if (!slicer && !timeline) continue;
      const text = await zip.text(rel.path);
      const doc = text && xml(text).documentElement;
      if (!doc) continue;
      const field = doc.getAttribute('sourceName');
      for (const link of all(doc, 'pivotTable')) {
        for (const p of book.pivots) if (p.name === link.getAttribute('name')) (slicer ? p.slicers : p.timelines).push(field);
      }
    }
    for (const p of book.pivots) {
      p.chartLook = book.charts.find(c => c.pivot && c.pivot === p.name) || null;
      p.chart = !!p.chartLook;
    }
    // A PivotTable built on a Table names the Table instead of its cells.
    for (const p of book.pivots) {
      const table = p.source && p.source.name && book.tables[p.source.name.toUpperCase()];
      if (table) p.source = { sheet: table.sheet, ref: table.ref };
    }
    return book;
  }

  window.XQXlsxRead = { read, UploadError };
})();
