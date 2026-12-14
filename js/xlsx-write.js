/* Builds a small .xlsx file in the browser (a zip of XML parts, stored uncompressed). */
(function () {
  'use strict';

  const CRC = new Uint32Array(256).map((_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function zip(files) {
    const enc = new TextEncoder();
    const chunks = [];
    const central = [];
    let offset = 0;
    const u16 = n => [n & 255, (n >>> 8) & 255];
    const u32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
    for (const [name, text] of files) {
      const nameBytes = enc.encode(name);
      const data = enc.encode(text);
      const common = [...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0x5a21),
        ...u32(crc32(data)), ...u32(data.length), ...u32(data.length), ...u16(nameBytes.length), ...u16(0)];
      const local = new Uint8Array([...u32(0x04034b50), ...common]);
      chunks.push(local, nameBytes, data);
      central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...common,
        ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), nameBytes);
      offset += local.length + nameBytes.length + data.length;
    }
    const centralSize = central.reduce((s, c) => s + c.length, 0);
    const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length),
      ...u16(files.length), ...u32(centralSize), ...u32(offset), ...u16(0)]);
    const all = [...chunks, ...central, end];
    const out = new Uint8Array(all.reduce((s, c) => s + c.length, 0));
    let p = 0;
    for (const c of all) { out.set(c, p); p += c.length; }
    return out;
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // Style names used by level files and the workbook builder.
  const STYLE = { plain: 0, title: 1, header: 2, date: 3, money: 4, answer: 5, note: 6, label: 7, input: 8, inputMoney: 9, inputDate: 10, answerNumber: 11, inputPct: 12, answerPct: 13, answerDate: 14 };

  const STYLES_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00"/><numFmt numFmtId="165" formatCode="yyyy-mm-dd"/></numFmts>' +
    '<fonts count="5">' +
    '<font><sz val="11"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="16"/><color rgb="FF14532D"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><i/><sz val="10"/><color rgb="FF555555"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font>' +
    '</fonts>' +
    '<fills count="5">' +
    '<fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF166534"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFFF2A8"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFDDEBF7"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="15">' +
    [[0, 0, 0, 0], [0, 1, 0, 0], [0, 2, 2, 1], [165, 0, 0, 0], [164, 0, 0, 0], [164, 0, 3, 1], [0, 3, 0, 0], [0, 4, 0, 0], [0, 0, 4, 1], [164, 0, 4, 1], [165, 0, 4, 1], [0, 0, 3, 1], [9, 0, 4, 1], [10, 0, 3, 1], [165, 0, 3, 1]]
      .map(([n, f, fi, b]) => `<xf numFmtId="${n}" fontId="${f}" fillId="${fi}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>`).join('') +
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  function cellXml(ref, cell) {
    const s = STYLE[cell.s] || 0;
    if (cell.f !== undefined) return `<c r="${ref}" s="${s}"><f>${esc(cell.f)}</f><v>${cell.v}</v></c>`;
    if (cell.v === undefined || cell.v === null || cell.v === '') return `<c r="${ref}" s="${s}"/>`;
    if (typeof cell.v === 'number') return `<c r="${ref}" s="${s}"><v>${cell.v}</v></c>`;
    return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(cell.v)}</t></is></c>`;
  }

  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const CT = 'application/vnd.openxmlformats-officedocument';
  const relsXml = list => HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    list.map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${type}" Target="${target}"/>`).join('') + '</Relationships>';
  const fixedRef = ref => ref.split(':').map(c => c.replace(/([A-Z]+)(\d+)/, '$$$1$$$2')).join(':');

  function tableXml(table, id) {
    return HEAD + `<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="${id}" name="${table.name}" displayName="${table.name}" ref="${table.ref}" totalsRowShown="0">` +
      `<autoFilter ref="${table.ref}"/><tableColumns count="${table.columns.length}">` + table.columns.map((c, i) => `<tableColumn id="${i + 1}" name="${esc(c)}"/>`).join('') +
      '</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>';
  }

  // A clustered column chart reading cells of its own sheet.
  function chartXml(chart, sheet, cells) {
    const at = ref => `'${esc(sheet)}'!${fixedRef(ref)}`;
    const cache = (ref, kind) => {
      const list = XQMission.cellsOfRange(ref).map(r => (cells[r] || {}).v);
      return `<c:${kind}Ref><c:f>${at(ref)}</c:f><c:${kind}Cache>` + (kind === 'num' ? '<c:formatCode>General</c:formatCode>' : '') + `<c:ptCount val="${list.length}"/>` +
        list.map((v, i) => `<c:pt idx="${i}"><c:v>${esc(v)}</c:v></c:pt>`).join('') + `</c:${kind}Cache></c:${kind}Ref>`;
    };
    const axis = (tag, id, cross, pos) => `<c:${tag}><c:axId val="${id}"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${pos}"/><c:crossAx val="${cross}"/></c:${tag}>`;
    return HEAD + '<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="' + REL + '"><c:style val="2"/><c:chart>' +
      `<c:title><c:tx><c:rich><a:bodyPr/><a:p><a:r><a:t>${esc(chart.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>` +
      '<c:plotArea><c:layout/><c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>' +
      chart.series.map((s, i) => `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx>${cache(s.name, 'str')}</c:tx><c:cat>${cache(chart.categories, 'str')}</c:cat><c:val>${cache(s.values, 'num')}</c:val></c:ser>`).join('') +
      '<c:axId val="1"/><c:axId val="2"/></c:barChart>' + axis('catAx', 1, 2, 'b') + axis('valAx', 2, 1, 'l') + '</c:plotArea><c:plotVisOnly val="1"/></c:chart></c:chartSpace>';
  }

  // Each chart sits at its [column, row] corner, seven columns by fourteen rows.
  function drawingXml(charts) {
    return HEAD + '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
      charts.map((c, i) => {
        const corner = (tag, col, row) => `<xdr:${tag}><xdr:col>${col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:${tag}>`;
        return '<xdr:twoCellAnchor>' + corner('from', c.at[0], c.at[1]) + corner('to', c.at[0] + 7, c.at[1] + 14) +
          `<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Chart ${i + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>` +
          '<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart">' +
          `<c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="${REL}" r:id="rId${i + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`;
      }).join('') + '</xdr:wsDr>';
  }

  // The extra parts a sheet with tables or charts needs: its files, content types and the tags for the sheet itself.
  function sheetParts(sheet, n, counter) {
    const files = [], types = [], rels = [];
    let tail = '';
    if (sheet.charts) {
      const d = ++counter.drawing;
      rels.push(['drawing', `../drawings/drawing${d}.xml`]);
      tail += `<drawing r:id="rId${rels.length}"/>`;
      const made = sheet.charts.map(chart => {
        const c = ++counter.chart;
        files.push([`xl/charts/chart${c}.xml`, chartXml(chart, sheet.name, sheet.cells)]);
        types.push([`/xl/charts/chart${c}.xml`, CT + '.drawingml.chart+xml']);
        return ['chart', `../charts/chart${c}.xml`];
      });
      files.push([`xl/drawings/drawing${d}.xml`, drawingXml(sheet.charts)], [`xl/drawings/_rels/drawing${d}.xml.rels`, relsXml(made)]);
      types.push([`/xl/drawings/drawing${d}.xml`, CT + '.drawing+xml']);
    }
    if (sheet.comments) {
      // Excel only shows an old-style note when its box drawing comes with it.
      files.push([`xl/comments${n}.xml`, HEAD + '<comments xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><authors><author>Old Clerk</author></authors><commentList>' +
        sheet.comments.map(c => `<comment ref="${c.cell}" authorId="0"><text><r><t>${esc(c.text)}</t></r></text></comment>`).join('') + '</commentList></comments>']);
      files.push([`xl/drawings/vmlDrawing${n}.vml`, '<xml xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">' +
        '<v:shapetype id="_x0000_t202" coordsize="21600,21600" o:spt="202" path="m,l,21600r21600,l21600,xe"><v:stroke joinstyle="miter"/><v:path gradientshapeok="t" o:connecttype="rect"/></v:shapetype>' +
        sheet.comments.map((c, i) => {
          const p = XQFormula.parseCell(c.cell);
          return `<v:shape id="_x0000_s${1025 + i}" type="#_x0000_t202" style="position:absolute;width:108pt;height:60pt;visibility:hidden" fillcolor="#ffffe1"><v:textbox/><x:ClientData ObjectType="Note"><x:MoveWithCells/><x:SizeWithCells/><x:Row>${p.row - 1}</x:Row><x:Column>${p.col - 1}</x:Column></x:ClientData></v:shape>`;
        }).join('') + '</xml>']);
      types.push([`/xl/comments${n}.xml`, CT + '.spreadsheetml.comments+xml']);
      rels.push(['comments', `../comments${n}.xml`], ['vmlDrawing', `../drawings/vmlDrawing${n}.vml`]);
      tail += `<legacyDrawing r:id="rId${rels.length}"/>`;
    }
    if (sheet.tables) {
      const ids = sheet.tables.map(table => {
        const t = ++counter.table;
        files.push([`xl/tables/table${t}.xml`, tableXml(table, t)]);
        types.push([`/xl/tables/table${t}.xml`, CT + '.spreadsheetml.table+xml']);
        rels.push(['table', `../tables/table${t}.xml`]);
        return rels.length;
      });
      tail += `<tableParts count="${ids.length}">` + ids.map(i => `<tablePart r:id="rId${i}"/>`).join('') + '</tableParts>';
    }
    if (rels.length) files.push([`xl/worksheets/_rels/sheet${n}.xml.rels`, relsXml(rels)]);
    return { files, types, tail };
  }

  function sheetXml(sheet, isFirst, tail = '') {
    const rows = {};
    for (const ref of Object.keys(sheet.cells)) {
      const p = XQFormula.parseCell(ref);
      (rows[p.row] = rows[p.row] || []).push([p.col, ref]);
    }
    const data = Object.keys(rows).map(Number).sort((a, b) => a - b).map(r =>
      `<row r="${r}">` + rows[r].sort((a, b) => a[0] - b[0]).map(([, ref]) => cellXml(ref, sheet.cells[ref])).join('') + '</row>').join('');
    const pane = sheet.freezeRow ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : '';
    const cols = sheet.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}">` +
      `<sheetViews><sheetView workbookViewId="0"${isFirst ? ' tabSelected="1"' : ''}>${pane}</sheetView></sheetViews>` +
      `<sheetFormatPr defaultRowHeight="15"/><cols>${cols}</cols><sheetData>${data}</sheetData>` +
      (sheet.merges ? `<mergeCells count="${sheet.merges.length}">` + sheet.merges.map(r => `<mergeCell ref="${r}"/>`).join('') + '</mergeCells>' : '') +
      // A colour scale needs no extra style entries.
      (sheet.shaded || []).map((r, i) => `<conditionalFormatting sqref="${r}"><cfRule type="colorScale" priority="${i + 1}"><colorScale><cfvo type="min"/><cfvo type="max"/><color rgb="FFFFFFFF"/><color rgb="FF63BE7B"/></colorScale></cfRule></conditionalFormatting>`).join('') +
      (sheet.links ? '<hyperlinks>' + sheet.links.map(l => `<hyperlink ref="${l.cell}" location="${esc(l.location)}" display="${esc((sheet.cells[l.cell] || {}).v)}"/>`).join('') + '</hyperlinks>' : '') +
      tail + '</worksheet>';
  }

  function build({ sheets, hiddenNames = {}, names = {}, properties }) {
    const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
    const counter = { drawing: 0, chart: 0, table: 0 };
    const parts = sheets.map((s, i) => sheetParts(s, i + 1, counter));
    const files = [
      ['[Content_Types].xml', head + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Default Extension="vml" ContentType="application/vnd.openxmlformats-officedocument.vmlDrawing"/>' +
        (properties ? '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' : '') +
        `<Override PartName="/xl/workbook.xml" ContentType="${ct}.sheet.main+xml"/>` +
        `<Override PartName="/xl/styles.xml" ContentType="${ct}.styles+xml"/>` +
        sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${ct}.worksheet+xml"/>`).join('') +
        parts.flatMap(p => p.types).map(([name, type]) => `<Override PartName="${name}" ContentType="${type}"/>`).join('') +
        '</Types>'],
      ['_rels/.rels', head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        `<Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/>` +
        (properties ? '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' : '') + '</Relationships>'],
      ...(properties ? [['docProps/core.xml', head + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">' +
        `<dc:creator>${esc(properties.creator)}</dc:creator><cp:lastModifiedBy>${esc(properties.creator)}</cp:lastModifiedBy></cp:coreProperties>`]] : []),
      ['xl/workbook.xml', head + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${rel}">` +
        '<bookViews><workbookView/></bookViews><sheets>' +
        sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets>' +
        '<definedNames>' + Object.entries(hiddenNames).map(([n, v]) => `<definedName name="${n}" hidden="1">"${esc(v)}"</definedName>`).join('') +
        Object.entries(names).map(([n, ref]) => `<definedName name="${n}">${esc(ref)}</definedName>`).join('') +
        '</definedNames><calcPr calcId="191029"/></workbook>'],
      ['xl/_rels/workbook.xml.rels', head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
        `<Relationship Id="rId${sheets.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', STYLES_XML],
      ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s, i === 0, parts[i].tail)]),
      ...parts.flatMap(p => p.files)
    ];
    return zip(files);
  }

  window.XQXlsxWrite = { build };
})();
