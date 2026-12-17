/* ALSO GOOD TO KNOW: things a mission does not grade but a player still needs, for the exams and for work.
   Each card is added to that mission's cheat sheet, and Pip reads them in one more walkthrough chapter.
   [[Key]] draws a key cap in the walkthrough. Load this after every mission and walkthrough file. */
(function () {
  'use strict';

  const EXTRAS = {
    /* ---------- everyday Excel ---------- */
    firstday: [
      ['Fix a cell', 'Click a cell and type to replace what is there. Press [[F2]] or double-click to change only part of it. [[Enter]] keeps the change, [[Esc]] cancels. [[Delete]] empties a cell but keeps its formatting.'],
      ['Take it back', '[[Ctrl]]+[[Z]] undoes your last step, and you can press it again to go further back. [[Ctrl]]+[[Y]] puts a step back.'],
      ['Move and copy', '[[Ctrl]]+[[C]] copies, [[Ctrl]]+[[X]] cuts and [[Ctrl]]+[[V]] pastes. A copied formula adjusts its cell names. A cut one keeps them.'],
      ['Select fast', 'Hold [[Shift]] and click to select everything in between. Hold [[Ctrl]] and click to add another cell. [[Ctrl]]+[[Shift]]+[[Down]] reaches the end of a filled column. [[Ctrl]]+[[A]] selects the whole list.'],
      ['Where your work is saved', 'AutoSave, at the top left, works when the file is in OneDrive or SharePoint. Otherwise press [[Ctrl]]+[[S]] often. With AutoSave on, use File, then Save a Copy, before you experiment.'],
      ['At work', 'Follow your office rules for labelling and sharing files, and never practise with real work data.']
    ],
    functions: [
      ['What goes first', 'Excel multiplies and divides before it adds and subtracts. =2+3*4 gives 14, but =(2+3)*4 gives 20. Use brackets when in doubt.'],
      ['AutoSum', 'Click under a column of numbers and press [[Alt]]+[[=]]. Check the cells it picked, then press [[Enter]].'],
      ['More warnings', '#N/A means not found. #SPILL! means a list of answers has no room. #NUM! means a number Excel cannot work with. A circular reference warning means a formula includes its own cell.']
    ],
    references: [
      ['Dates are numbers', '[[Ctrl]]+[[;]] types today. A real date is a number, so =B2-A2 counts the days between. A date stuck on the left of its cell may be text.'],
      ['Percent change', 'Take new minus old, divide by old, then press the percent button. From 80 to 100 is 25 percent up.']
    ],

    /* ---------- MO-210 ---------- */
    names: [
      ['Two windows', 'View, then New Window, opens a second window of the same file. View, then Arrange All, then Vertical, shows them side by side. View, then Page Break Preview, shows where printed pages split.']
    ],
    printing: [
      ['Freeze columns too', 'View, Freeze Panes, Freeze First Column keeps column A in sight. To freeze row 1 and column A together, click B2, then View, Freeze Panes, Freeze Panes.'],
      ['Print settings', '[[Ctrl]]+[[P]] shows a preview and lets you set copies, orientation, margins and scaling. Page Layout, Size, sets the paper size. Page Layout, Sheet Options, can print gridlines and headings.']
    ],
    cells: [
      ['Format Cells', '[[Ctrl]]+[[1]] opens Format Cells, with tabs for Number, Alignment, Font, Border and Fill. Choose, then OK.'],
      ['Alignment buttons', 'On the Home tab, the top row of alignment buttons is Top, Middle and Bottom. The bottom row is Left, Center and Right.'],
      ['Decimals and commas', 'On the Home tab, Number group, use Increase Decimal, Decrease Decimal, and the comma button for thousands separators.']
    ],
    finishing: [
      ['Comments', 'Review, New Comment, adds one. Review, Show Comments, opens them all: type in Reply, or use the three dots to resolve or delete a thread.'],
      ['Save as PDF or CSV', 'File, Save As, Browse, then pick PDF or CSV UTF-8 in Save as type. A CSV keeps only the current sheet and no formatting.'],
      ['Ready-made highlighting', 'Home, Conditional Formatting, also has Highlight Cells Rules, Top and Bottom Rules, Color Scales and Icon Sets.'],
      ['Import from the web', 'Data, From Web, paste the address, OK, pick the table, then Load.'],
      ['Quick Access Toolbar', 'File, Options, Quick Access Toolbar. Pick a command, press Add, then OK.'],
      ['Look before you print', '[[Ctrl]]+[[P]] shows a preview, so check the page count. [[F7]] checks spelling.']
    ],
    moving: [
      ['Paste Special', 'After copying, [[Ctrl]]+[[Alt]]+[[V]] opens Paste Special. Pick Values, Formulas or Formats, or tick Transpose.'],
      ['Fill a number pattern', 'For 5, 10, 15, type 5 and 10, select both, then drag the fill handle.']
    ],
    tables: [
      ['Another way to make a Table', 'Insert, then Table, and tick My table has headers.'],
      ['Sharper filters', 'Open a column arrow. Number Filters has Greater Than and Top 10. Text Filters has Begins With and Contains. Clear Filter undoes it.'],
      ['Sort by two columns', 'Data, Sort, choose the first column, press Add Level, choose the second, then OK.']
    ],
    tables2: [
      ['Use a Table by name', 'Outside the table, name the column: =SUM(Orders[Amount]).']
    ],
    charts2: [
      ['Axis titles', 'Click the chart, then Chart Design, Add Chart Element, Axis Titles, Primary Horizontal or Primary Vertical. Type over the box and press [[Enter]].'],
      ['Move a chart', 'Chart Design, Move Chart, New sheet, gives an existing chart its own sheet.']
    ],

    /* ---------- MO-211 ---------- */
    subtotals: [
      ['Record a macro', 'View, Macros, Record Macro. The name must start with a letter and have no spaces. You can give it a [[Ctrl]] shortcut and choose where to store it. Use Relative References replays it from the selected cell. Stop with View, Macros, Stop Recording.'],
      ['Run, rename, save', '[[Alt]]+[[F8]] runs or edits a macro. To rename it, change the name after Sub in the code window. Save the file as an Excel Macro-Enabled Workbook, ending .xlsm.'],
      ['Turning macros on', 'For a file you trust, a yellow bar offers Enable Content. A downloaded file may show a red bar instead: close it, right-click the file, Properties, Unblock, if your office allows it. Settings are under File, Options, Trust Center.'],
      ['Consolidate step by step', 'Click an empty cell, then Data, Consolidate. Pick Sum or Average. Select each range and press Add. Tick Top row and Left column to match by labels, and Create links to source data to keep it updating.'],
      ['Error checking', 'File, Options, Formulas, sets which errors Excel flags. Formulas, Error Checking, steps through them, and its arrow has Trace Error. A dashed tracer arrow points to another sheet.']
    ],
    wbsafety: [
      ['Link to another workbook', 'Type =, switch to the other open workbook, click the cell and press [[Enter]]. It looks like =[Prices.xlsx]Sheet1!$B$2. Manage links with Data, Workbook Links.'],
      ['Let some people edit', 'Review, Allow Edit Ranges, New: choose the cells and a range password, then Protect Sheet.'],
      ['Lock the whole file', 'File, Info, Protect Workbook, Encrypt with Password. Mark as Final only discourages changes. It is not security.'],
      ['Earlier versions', 'For a file on OneDrive or SharePoint, File, Info, Version History opens or restores an earlier copy. For unsaved files, File, Info, Manage Workbook, Recover Unsaved Workbooks.'],
      ['More calculation settings', 'Calculation can also be Automatic Except for Data Tables. For a circular formula you mean to repeat, turn on Enable iterative calculation under File, Options, Formulas.']
    ],
    whatif: [
      ['Scenario Manager', 'Data, What-If Analysis, Scenario Manager, Add. Name it, pick the changing cells and type their values. Show applies it. Summary builds a comparison sheet.'],
      ['Goal Seek', 'Data, What-If Analysis, Goal Seek. Set cell is the formula, To value is the answer you want, and By changing cell is the guess Excel may change.'],
      ['Combine the tests', 'A forecast can mix them: =IF(AND(B5>0,NPER(B6/12,-B8,B5)<=36),"On track","Too slow").']
    ],
    pivot: [
      ['Make it readable', 'On the Design tab, set Report Layout, Subtotals and Grand Totals. In Value Field Settings, Number Format formats the numbers.']
    ],
    pivotplus: [
      ['PivotTable options', 'PivotTable Analyze, Options, sets what empty cells show and whether to refresh on open. To group numbers, right-click one, Group, then set the start, end and size.'],
      ['PivotChart options', 'PivotChart Analyze, Field Buttons, shows or hides the buttons. Design, Switch Row/Column, swaps the layout. With two fields on the axis, drill down with the plus and minus buttons.']
    ],
    chartplus: [
      ['Finish the new chart types', 'Waterfall: click a total column twice, right-click, Set as total. Histogram: right-click the bottom axis, Format Axis, set Bin width or Number of bins. Box and Whisker: Format Data Series sets mean markers and quartiles.']
    ],
    datafeatures: [
      ['Fill Series', 'Home, Fill, Series. Linear adds the step and Growth multiplies by it. Dates can fill by Day, Weekday, Month or Year.'],
      ['Validation messages', 'Input Message shows a tip. Error Alert: Stop blocks, while Warning and Information let it through. Custom takes a formula, such as =COUNTIF($A$2:$A$20,A2)=1.'],
      ['Ungroup', 'Data, Ungroup, reverses grouping. Columns group too: [[Alt]]+[[Shift]]+[[Right]].'],
      ['Power Query', 'Data, Get Data, imports and cleans a list and remembers your steps. Next time, press Refresh All.']
    ],
    condformat: [
      ['Scales and icons', 'New Rule, Format all cells based on their values, gives color scales, data bars and icon sets with your own limits.']
    ],
    datatools: [
      ['Flash Fill from the ribbon', 'Type one example beside the list, then Data, Flash Fill, or press [[Ctrl]]+[[E]].']
    ]
  };

  const plain = text => text.replace(/\[\[(.+?)\]\]/g, '$1');

  for (const [id, cards] of Object.entries(EXTRAS)) {
    const level = (window.XQ_LEVELS || []).find(l => l.id === id);
    if (level && level.lesson) level.lesson.push(...cards.map(([title, text]) => ({ title, text: plain(text) })));
    const tour = (window.XQ_TOURS || {})[id];
    if (!tour || !tour.chapters.length) continue;
    const before = tour.chapters.findIndex(c => c.id === 'file' || c.id === 'tricks');
    tour.chapters.splice(before < 0 ? tour.chapters.length : before, 0, {
      id: 'also', title: 'Also good to know', sheet: tour.chapters[0].sheet,
      steps: cards.map(([title, text], i) => ({ say: `${title}. ${text}`, happy: i === cards.length - 1 }))
    });
  }
})();
