/* The fun layer: XP and ranks, combos, badges, a daily goal, and the 60-second Speed round.
   Everything is kept under save.fun. The game saves `save` after calling in here. */
(function () {
  'use strict';

  const GOAL = 3;                       // solves a day
  const ROUND = 60000;                  // length of a speed round, ms
  const PENALTY = 3000;                 // a wrong answer costs this much time
  const SPEED_XP_CAP = 120;             // speed rounds give this much XP a day at most
  const COMBO_IDLE = 30 * 60 * 1000;    // a combo cools off after a long break

  const RANKS = [
    ['Intern', 0], ['Trainee', 100], ['Junior Clerk', 250], ['Analyst', 500],
    ['Senior Analyst', 900], ['Data Wrangler', 1500], ['Excel Lead', 2300], ['Spreadsheet Boss', 3500]
  ];

  const BADGES = [
    ['first', '🌱', 'First formula', 'Solve your first “Try it” task.', f => f.stats.solves >= 1],
    ['combo', '⚡', 'Hot hands', 'Solve 5 tasks in a row without a hint.', f => f.bestCombo >= 5],
    ['goal', '🎯', 'Goal getter', `Finish a daily goal of ${GOAL} solves.`, f => f.stats.goals >= 1],
    ['streak3', '🔥', 'Three in a row', 'Play 3 days in a row.', f => f.streak.best >= 3],
    ['streak7', '📅', 'Full week', 'Play 7 days in a row.', f => f.streak.best >= 7],
    ['reader', '📖', 'Good listener', 'Finish 5 of Pip’s walkthrough chapters.', f => f.stats.chapters >= 5],
    ['grind', '💪', 'Fifty solved', 'Solve 50 “Try it” tasks.', f => f.stats.solves >= 50],
    ['realfile', '📎', 'Real file, real skill', 'Upload an Excel file with every task correct.', f => f.stats.clears >= 1],
    ['stars', '🌟', 'Flawless file', 'Earn 3 stars in a timed challenge.', f => f.stats.threeStars >= 1],
    ['tour', '🧭', 'Well rounded', 'Pass files from 5 different missions.', f => Object.keys(f.passed).length >= 5],
    ['quick', '⏱️', 'Quick thinker', 'Get 15 right in one Speed round.', f => f.stats.speedRight >= 15],
    ['sharp', '💎', 'No mistakes', 'Get 10 or more right in a Speed round with none wrong.', f => f.stats.flawless >= 1],
    ['boss', '👑', 'The boss', 'Reach the rank of Spreadsheet Boss.', f => f.xp >= RANKS[RANKS.length - 1][1]]
  ];

  /* [mission id ('' = basics), question, [right, wrong, wrong, wrong], why] */
  const BANK = [
    ['', 'What do you type first to start a formula?', ['=', ':', '#', '$'], 'An equals sign tells Excel to calculate.'],
    ['', 'Which formula adds up every cell from A1 to A10?', ['=SUM(A1:A10)', '=SUM(A1,A10)', '=ADD(A1:A10)', '=TOTAL(A1:A10)'], 'The colon means “through”; a comma would add only A1 and A10.'],
    ['', 'What does =2+3*4 return?', ['14', '20', '24', '9'], 'Multiplication happens before addition.'],
    ['', 'What does =(2+3)*4 return?', ['20', '14', '24', '9'], 'Brackets are worked out first.'],
    ['', 'What does =10-4/2 return?', ['8', '3', '6', '4'], 'Division happens before subtraction: 10-2.'],
    ['', 'Which symbol multiplies in Excel?', ['*', 'x', '·', '@'], 'The asterisk is the times sign.'],
    ['', 'What does =2^3 return?', ['8', '6', '5', '9'], '^ means “to the power of”: 2×2×2.'],
    ['', 'Which shortcut undoes your last action?', ['Ctrl+Z', 'Ctrl+Y', 'Ctrl+U', 'Ctrl+X'], 'Ctrl+Z is Undo; Ctrl+Y is Redo.'],
    ['', 'Which shortcut redoes what you just undid?', ['Ctrl+Y', 'Ctrl+R', 'Ctrl+Z', 'Ctrl+D'], 'Ctrl+Y is Redo; Ctrl+R fills right.'],
    ['', 'Which shortcut copies the selection?', ['Ctrl+C', 'Ctrl+V', 'Ctrl+X', 'Ctrl+P'], 'Ctrl+C copies, Ctrl+X cuts, Ctrl+V pastes.'],
    ['', 'Which shortcut saves the workbook?', ['Ctrl+S', 'Ctrl+V', 'Ctrl+N', 'Ctrl+W'], 'Ctrl+S saves; Ctrl+W closes the workbook.'],
    ['firstday', 'Which key edits the selected cell without retyping it?', ['F2', 'F4', 'F5', 'F9'], 'F2 puts the cursor inside the cell.'],
    ['firstday', 'Which shortcut inserts an AutoSum?', ['Alt+=', 'Ctrl+T', 'Ctrl+M', 'Shift+F3'], 'Alt and the equals key writes a SUM for you.'],
    ['firstday', 'Which shortcut copies the cell above down into the selection?', ['Ctrl+D', 'Ctrl+F', 'Ctrl+B', 'Ctrl+E'], 'D is for “fill Down”.'],
    ['firstday', 'How do you start a new line inside one cell?', ['Alt+Enter', 'Ctrl+Enter', 'Shift+Enter', 'Tab'], 'Alt+Enter adds a line break in the cell.'],
    ['moving', 'You selected several cells and typed a value. Which keys put it in all of them?', ['Ctrl+Enter', 'Alt+Enter', 'Shift+Enter', 'Enter'], 'Ctrl+Enter fills the whole selection.'],
    ['moving', 'What does Ctrl+Down Arrow do in a column of data?', ['Jumps to the edge of the data block', 'Deletes the rows below', 'Scrolls one screen', 'Copies the cell down'], 'Ctrl with an arrow jumps across the block.'],
    ['moving', 'Which shortcut takes you back to cell A1 on an ordinary sheet?', ['Ctrl+Home', 'Alt+Home', 'Ctrl+End', 'Ctrl+PageUp'], 'Ctrl+Home goes to the start; Ctrl+End to the last used cell.'],
    ['moving', 'Which shortcut selects the whole column?', ['Ctrl+Space', 'Shift+Space', 'Ctrl+A', 'Alt+Space'], 'Ctrl+Space picks the column; Shift+Space picks the row.'],
    ['finishing', 'Which shortcut opens Find and Replace on the Replace tab?', ['Ctrl+H', 'Ctrl+F', 'Ctrl+R', 'Ctrl+G'], 'Ctrl+H is Replace; Ctrl+F is Find.'],
    ['cells', 'Which shortcut opens Format Cells?', ['Ctrl+1', 'Ctrl+F1', 'Alt+F1', 'Ctrl+5'], 'Ctrl+1 opens the full formatting window.'],
    ['cells', 'A cell shows ######. What is usually wrong?', ['The column is too narrow', 'The formula is misspelled', 'The file is damaged', 'The cell is locked'], 'Widen the column and the number appears.'],
    ['datatools', 'Which shortcut runs Flash Fill?', ['Ctrl+E', 'Ctrl+F', 'Ctrl+H', 'Ctrl+D'], 'Ctrl+E fills the rest by following your example.'],
    ['datatools', 'Where is the Remove Duplicates button?', ['Data tab', 'View tab', 'Review tab', 'Page Layout tab'], 'It sits in Data Tools on the Data tab.'],
    ['tables', 'Which shortcut turns a range of data into a table?', ['Ctrl+T', 'Ctrl+B', 'Ctrl+N', 'Ctrl+M'], 'T is for Table.'],
    ['tables', 'Which shortcut turns filter buttons on or off?', ['Ctrl+Shift+L', 'Ctrl+Shift+F', 'Ctrl+Shift+T', 'Ctrl+Shift+A'], 'Ctrl+Shift+L toggles the filter.'],
    ['tables2', 'In a table formula, what does [@Price] mean?', ['The Price in this row', 'The whole Price column', 'The Price heading', 'The total of Price'], 'The @ means “this row”.'],
    ['dates', 'Which shortcut types today’s date as a fixed value?', ['Ctrl+;', 'Ctrl+D', 'Ctrl+T', 'Ctrl+/'], 'Ctrl+; stamps a date that never changes.'],

    ['oops', 'What does =A1/0 show?', ['#DIV/0!', '#VALUE!', '#NUM!', '#REF!'], 'Nothing can be divided by zero.'],
    ['oops', 'You type =SUMM(A1:A3). What do you get?', ['#NAME?', '#VALUE!', '#REF!', '#N/A'], 'Excel does not know a function called SUMM.'],
    ['oops', 'A formula points at a cell, then that cell’s column is deleted. What appears?', ['#REF!', '#NAME?', '#N/A', '#NULL!'], '#REF! means the reference no longer exists.'],
    ['oops', 'What does ="apple"+1 show?', ['#VALUE!', '#NAME?', '#NUM!', 'apple1'], 'Text cannot be used in arithmetic.'],
    ['oops', 'What does =SQRT(-1) show?', ['#NUM!', '#VALUE!', '#DIV/0!', '-1'], 'There is no real square root of a negative number.'],
    ['arrays', 'A formula returns a list, but something is in the way below it. Which error?', ['#SPILL!', '#REF!', '#VALUE!', '#N/A'], 'Clear the cells below so the list can spill.'],

    ['functions', 'What does =MAX(3,9,4) return?', ['9', '3', '16', '4'], 'MAX gives the biggest number.'],
    ['functions', 'What does COUNT count?', ['Cells that contain numbers', 'All cells that are not empty', 'Only cells with text', 'Only empty cells'], 'COUNT is for numbers; COUNTA counts anything filled in.'],
    ['functions', 'Which function counts every cell that is not empty?', ['COUNTA', 'COUNT', 'COUNTIF', 'ROWS'], 'COUNTA counts numbers and text alike.'],
    ['functions', 'Which function counts the empty cells in a range?', ['COUNTBLANK', 'COUNTNULL', 'COUNTEMPTY', 'COUNT'], 'COUNTBLANK counts the blanks.'],
    ['functions', 'Which formula gives the average of B2 to B9?', ['=AVERAGE(B2:B9)', '=AVG(B2:B9)', '=MEAN(B2:B9)', '=MEDIAN(B2:B9)'], 'The function is spelled out: AVERAGE.'],
    ['functions', 'What does =AVERAGE(10,20,60) return?', ['30', '20', '90', '45'], '90 shared by 3 numbers.'],
    ['functions', 'What does =MEDIAN(1,3,100) return?', ['3', '34.67', '100', '50.5'], 'The median is the middle value.'],
    ['functions', 'What does =ROUND(3.14159,2) return?', ['3.14', '3.1', '3.15', '3'], 'The 2 keeps two decimal places.'],
    ['functions', 'What does =ROUNDUP(4.01,0) return?', ['5', '4', '4.1', '4.01'], 'ROUNDUP always goes away from zero.'],
    ['functions', 'What does =INT(-3.5) return?', ['-4', '-3', '3', '-3.5'], 'INT rounds down, even below zero.'],
    ['functions', 'What does =MOD(17,5) return?', ['2', '3', '3.4', '5'], 'MOD gives the remainder.'],
    ['functions', 'What does =LARGE({5,9,2},2) return?', ['5', '9', '2', '18'], 'It asks for the 2nd largest.'],

    ['references', 'What happens to $A$1 when you copy the formula elsewhere?', ['It stays $A$1', 'The row changes', 'The column changes', 'Both change'], 'Dollar signs lock the column and the row.'],
    ['references', '=A1*2 sits in B1. Copy it to B2. What does B2 hold?', ['=A2*2', '=A1*2', '=B1*2', '=A2*3'], 'Relative references move with the formula.'],
    ['references', 'What does $A1 lock?', ['Column A only', 'Row 1 only', 'Both A and 1', 'Nothing'], 'The dollar sign locks what comes right after it.'],
    ['references', 'C2 holds =B2*$E$1. Copy it to C3. What does C3 hold?', ['=B3*$E$1', '=B3*$E$2', '=B2*$E$1', '=C3*$E$1'], 'B2 moves down; the locked $E$1 stays put.'],
    ['references', 'While editing a reference, what does F4 do?', ['Adds or cycles the $ signs', 'Deletes the reference', 'Opens Help', 'Checks spelling'], 'F4 cycles through the locked and unlocked forms.'],
    ['workbooks', 'How do you refer to A1 on a sheet named Sales Data?', ["='Sales Data'!A1", '=Sales Data.A1', '="Sales Data"!A1', '=[Sales Data]A1'], 'Names with spaces go in single quotes, then “!”.'],

    ['ifs', 'What does =IF(5>3,"Yes","No") return?', ['Yes', 'No', 'TRUE', '5'], '5>3 is true, so the second part is used.'],
    ['ifs', 'A1 is 50. What does =IF(A1>50,"High","Low") return?', ['Low', 'High', 'FALSE', '50'], '50 is not greater than 50.'],
    ['ifs', 'What does =AND(TRUE,FALSE) return?', ['FALSE', 'TRUE', '#VALUE!', '0'], 'AND needs every part to be true.'],
    ['ifs', 'What does =OR(TRUE,FALSE) return?', ['TRUE', 'FALSE', '#VALUE!', '1'], 'OR needs just one part to be true.'],
    ['ifs', 'Which of these means “not equal to”?', ['<>', '!=', '=/=', '><'], 'Excel writes “not equal” as <>.'],
    ['logic2', 'Which function shows your own result when a formula errors?', ['IFERROR', 'ISNUMBER', 'IFBLANK', 'ERROR.TYPE'], 'IFERROR(formula, what to show instead).'],
    ['logic2', 'A1 is 75. =IFS(A1>=90,"A",A1>=70,"B",TRUE,"C") returns?', ['B', 'A', 'C', '#N/A'], 'IFS stops at the first test that is true.'],
    ['logic2', 'What is LET for?', ['Naming values inside a formula', 'Locking a cell', 'Creating a macro', 'Sorting a list'], 'LET names a value once so you can reuse it.'],

    ['text', 'What does =LEFT("Excel",2) return?', ['Ex', 'el', 'Exc', 'xc'], 'LEFT takes characters from the start.'],
    ['text', 'What does =RIGHT("Report",3) return?', ['ort', 'Rep', 'por', 'rt'], 'RIGHT takes characters from the end.'],
    ['text', 'What does =MID("Spreadsheet",7,5) return?', ['sheet', 'dshee', 'heet', 'Sprea'], 'Start at the 7th character and take 5.'],
    ['text', 'What does =LEN("Hi there") return?', ['8', '7', '2', '6'], 'LEN counts spaces too.'],
    ['text', 'What does TRIM do?', ['Removes extra spaces', 'Cuts text to 10 characters', 'Deletes all spaces', 'Removes numbers'], 'It leaves single spaces between words only.'],
    ['text', 'What does ="Q"&1+2 return?', ['Q3', 'Q12', 'Q1+2', '#VALUE!'], '+ happens before &, which then joins the text.'],
    ['text', 'Which function capitalizes The First Letter Of Each Word?', ['PROPER', 'UPPER', 'CAPITAL', 'TITLE'], 'PROPER is for names and titles.'],
    ['text', 'What does =TEXTJOIN(", ",TRUE,"a","","b") return?', ['a, b', 'a, , b', 'ab', 'a b'], 'TRUE tells it to skip empty items.'],
    ['text', 'What does =TEXTBEFORE("jo@site.com","@") return?', ['jo', 'site.com', 'jo@', '@site'], 'It returns what comes before the @.'],

    ['sumifs', 'Which formula adds C2:C9 where A2:A9 is "East"?', ['=SUMIFS(C2:C9,A2:A9,"East")', '=SUMIFS(A2:A9,"East",C2:C9)', '=SUMIF(C2:C9,"East",A2:A9)', '=SUM(C2:C9,"East")'], 'SUMIFS starts with the range to add.'],
    ['sumifs', 'What is the order of arguments in SUMIF?', ['range, criteria, sum_range', 'sum_range, range, criteria', 'criteria, range, sum_range', 'sum_range, criteria, range'], 'SUMIF puts the sum range last; SUMIFS puts it first.'],
    ['sumifs', 'Which formula counts the values over 100 in B2:B9?', ['=COUNTIF(B2:B9,">100")', '=COUNTIF(B2:B9,>100)', '=COUNT(B2:B9,">100")', '=COUNTIF(">100",B2:B9)'], 'The range comes first and the test goes in quotes.'],
    ['sumifs', 'In COUNTIF, what does the criterion "A*" match?', ['Text that starts with A', 'Only the text A*', 'Text that ends with A', 'Any one letter'], 'The * stands for any run of characters.'],

    ['xlookup', 'What does =XLOOKUP(E2,A2:A9,C2:C9) do?', ['Finds E2 in A, returns the match from C', 'Finds E2 in C, returns the match from A', 'Adds C where A equals E2', 'Counts E2 in A and C'], 'Look for, look in, return from.'],
    ['xlookup', 'By default, XLOOKUP looks for…', ['An exact match', 'The closest smaller value', 'The closest larger value', 'A partial match'], 'Unlike VLOOKUP, exact is the default.'],
    ['xlookup', 'What is XLOOKUP’s 4th argument?', ['What to show if nothing is found', 'The column number', 'The sort order', 'A second lookup value'], 'It replaces the #N/A with your own message.'],
    ['xlookup', 'XLOOKUP finds nothing and has no 4th argument. What shows?', ['#N/A', '0', '#REF!', 'A blank'], '#N/A means “not available”.'],
    ['lookups', 'What does FALSE mean at the end of a VLOOKUP?', ['Exact match only', 'Approximate match', 'Search from the bottom', 'Ignore errors'], 'Without FALSE, VLOOKUP does an approximate match.'],
    ['lookups', 'Where does VLOOKUP search for your value?', ['The first column of the table', 'The first row of the table', 'Any column', 'The return column'], 'VLOOKUP can only look in the leftmost column.'],
    ['lookups', 'What does =INDEX({10,20,30},2) return?', ['20', '10', '30', '2'], 'INDEX returns the item at that position.'],
    ['lookups', 'What does =MATCH("c",{"a","b","c"},0) return?', ['3', 'c', '2', 'TRUE'], 'MATCH returns the position, not the value.'],

    ['dates', 'What does =TODAY() give you?', ['Today’s date, updated each day', 'The date the file was made', 'The current time only', 'A date that never changes'], 'TODAY recalculates, so it moves with the calendar.'],
    ['dates', 'A2 and B2 are dates. What is =B2-A2?', ['The number of days between them', 'The number of months between them', 'A new date', '#VALUE!'], 'Dates are numbers, one per day.'],
    ['dates', 'What date does =EOMONTH(DATE(2026,1,15),0) give?', ['31 January 2026', '15 January 2026', '1 February 2026', '28 February 2026'], 'EOMONTH finds a month’s last day; 0 means the same month.'],
    ['dates', 'What does NETWORKDAYS count?', ['Working days between two dates', 'All days between two dates', 'Weekends only', 'Holidays only'], 'It skips weekends and any holidays you list.'],

    ['arrays', 'What does =UNIQUE(A2:A20) give you?', ['Each different value once', 'Only values that are numbers', 'The values sorted', 'The number of duplicates'], 'UNIQUE lists every value one time.'],
    ['arrays', 'What does =SEQUENCE(3) produce?', ['1, 2, 3 down three rows', '3, 3, 3 down three rows', 'The number 6', '1, 2, 3 across three columns'], 'The first argument is the number of rows.'],
    ['arrays', 'What does =FILTER(A2:A9,B2:B9>10) return?', ['A values where B is over 10', 'B values over 10', 'How many B values are over 10', 'A values over 10'], 'First what to return, then the test.'],
    ['arrays', 'D2 spills a list. How do you refer to the whole list?', ['D2#', 'D2*', 'D2:D', '$D$2'], 'The # means “everything spilled from D2”.'],
    ['subtotals', 'Which formula sums only the rows a filter leaves showing?', ['=SUBTOTAL(9,B2:B50)', '=SUM(B2:B50)', '=SUMIF(B2:B50,9)', '=TOTAL(B2:B50)'], 'SUBTOTAL 9 is a sum that skips filtered-out rows.'],

    ['charts', 'Which chart best shows a trend over time?', ['Line', 'Pie', 'Treemap', 'Radar'], 'A line makes rises and falls easy to follow.'],
    ['charts', 'Which chart shows parts of one whole?', ['Pie', 'Line', 'Scatter', 'Histogram'], 'Each slice is a share of the total.'],
    ['advcharts', 'Which chart shows the relationship between two sets of numbers?', ['Scatter', 'Pie', 'Funnel', 'Treemap'], 'Each point pairs one number with another.'],
    ['charts', 'Which key makes a chart on its own new chart sheet?', ['F11', 'F4', 'F7', 'F12'], 'F11 makes a chart sheet; Alt+F1 puts one on this sheet.'],
    ['charts2', 'Which shortcut puts a chart on the current sheet?', ['Alt+F1', 'Ctrl+F1', 'Shift+F1', 'F1'], 'Alt+F1 embeds the default chart.'],
    ['pivot', 'You changed the source data. How does the PivotTable catch up?', ['Refresh it', 'It updates instantly', 'Retype it', 'Sort it'], 'PivotTables wait for Refresh (Alt+F5).'],
    ['pivot', 'You drag a column of numbers into Values. What happens by default?', ['They are summed', 'They are averaged', 'They are counted', 'They are sorted'], 'Numbers default to Sum; text defaults to Count.'],
    ['condformat', 'What does conditional formatting do?', ['Changes a cell’s look based on a rule', 'Blocks wrong typing', 'Changes the value', 'Locks the cell'], 'The format follows the value.'],
    ['lists', 'Which feature limits what can be typed into a cell?', ['Data Validation', 'Conditional Formatting', 'Freeze Panes', 'Flash Fill'], 'Data Validation also makes drop-down lists.'],
    ['layout', 'Which command keeps headings on screen while you scroll?', ['Freeze Panes', 'Print Titles', 'Wrap Text', 'Split Cells'], 'View > Freeze Panes pins rows or columns.'],
    ['printing', 'How do you repeat the header row on every printed page?', ['Print Titles', 'Freeze Panes', 'Headers & Footers only', 'Merge & Center'], 'Page Layout > Print Titles > Rows to repeat.'],
    ['names', 'What is the quickest way to name a selected range?', ['Type it in the Name Box', 'Type it in the first cell', 'Rename the sheet tab', 'Add a comment'], 'The Name Box is left of the formula bar.'],
    ['whatif', 'What does Goal Seek do?', ['Finds the input that gives a target result', 'Sorts toward a goal', 'Draws a target line', 'Finds a word'], 'You set the answer; it works back to the input.'],
    ['loans', 'What does PMT work out?', ['The regular payment on a loan', 'The total interest only', 'The number of months', 'The interest rate'], 'PMT(rate, periods, amount borrowed).'],
    ['loans', 'A loan is 6% a year, paid monthly. What rate goes into PMT?', ['6%/12', '6%', '6%*12', '12/6%'], 'The rate must match the payment period.'],
    ['npv', 'In =NPV(rate,values), when does Excel assume the first value arrives?', ['End of the first period', 'Today', 'End of the last period', 'Middle of the year'], 'Add today’s cost outside NPV.'],
    ['wbsafety', 'What does Protect Sheet do by default?', ['Stops edits to locked cells', 'Encrypts the whole file', 'Hides the sheet', 'Makes a backup'], 'Every cell starts locked until you unlock it.']
  ];

  /* ---------- state ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = v => (typeof v === 'number' && isFinite(v) && v > 0 ? v : 0);
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => ymd(new Date());
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return ymd(d); };

  // Reads save.fun, fills anything missing, and starts a new day when the date has changed.
  function state(save) {
    const f = save.fun = obj(save.fun);
    f.xp = num(f.xp);
    f.combo = num(f.combo);
    f.comboAt = num(f.comboAt);
    f.bestCombo = num(f.bestCombo);
    f.badges = obj(f.badges);
    f.passed = obj(f.passed);
    f.streak = obj(f.streak);
    f.streak.count = num(f.streak.count);
    f.streak.best = num(f.streak.best);
    f.stats = obj(f.stats);
    for (const k of ['solves', 'goals', 'chapters', 'clears', 'threeStars', 'rounds', 'speedBest', 'speedRight', 'flawless']) f.stats[k] = num(f.stats[k]);
    if (!f.day || f.day.date !== today()) {
      f.day = { date: today() };
      f.combo = 0;
    }
    f.day.done = obj(f.day.done);
    f.day.solves = num(f.day.solves);
    f.day.speedXp = num(f.day.speedXp);
    return f;
  }

  const liveStreak = f => (f.streak.last === today() || f.streak.last === yesterday() ? f.streak.count : 0);
  function touchStreak(f) {
    if (f.streak.last === today()) return;
    f.streak.count = f.streak.last === yesterday() ? f.streak.count + 1 : 1;
    f.streak.last = today();
    f.streak.best = Math.max(f.streak.best, f.streak.count);
  }

  function rankOf(xp) {
    let i = 0;
    while (i + 1 < RANKS.length && xp >= RANKS[i + 1][1]) i++;
    const next = RANKS[i + 1];
    return { index: i, name: RANKS[i][0], next: next ? next[0] : null, toNext: next ? next[1] - xp : 0, part: next ? (xp - RANKS[i][1]) / (next[1] - RANKS[i][1]) : 1 };
  }

  const multiplier = combo => (combo >= 6 ? 2 : combo >= 3 ? 1.5 : 1);

  /* ---------- celebrations (top-right corner only, never clickable) ---------- */
  const calm = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function sound(name, options) {
    if (window.XQSound) window.XQSound.play(name, options);
  }
  function layer() {
    let el = document.getElementById('xqf-pop');
    if (!el) {
      el = document.createElement('div');
      el.id = 'xqf-pop';
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }
  function toast(text, big) {
    const host = layer();
    const el = document.createElement('div');
    el.className = big ? 'xqf-toast big' : 'xqf-toast';
    el.textContent = text;
    host.appendChild(el);
    while (host.children.length > 4) host.removeChild(host.children[0]);
    setTimeout(() => el.remove(), big ? 3800 : 2200);
  }
  function confetti(count) {
    if (calm()) return;
    const box = document.createElement('div');
    box.className = 'xqf-confetti';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = Array.from({ length: count }, (_, i) =>
      `<i style="left:${(i * 37) % 96}%;animation-delay:${(i % 6) / 20}s;background:hsl(${(i * 47) % 360} 80% 52%)"></i>`).join('');
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 1800);
  }

  // Adds XP, then announces anything it unlocked. `quiet` leaves out the "+XP" toast.
  function award(f, xp, label, quiet) {
    const before = rankOf(f.xp).index;
    f.xp += xp;
    if (xp > 0) touchStreak(f);
    if (xp > 0 && !quiet) toast(`+${xp} XP${label ? ' · ' + label : ''}`);
    const fresh = BADGES.filter(b => !f.badges[b[0]] && b[4](f));
    fresh.forEach(b => {
      f.badges[b[0]] = today();
      toast(`${b[1]} Badge: ${b[2]}`, true);
    });
    const rank = rankOf(f.xp);
    if (rank.index > before) toast(`🎉 Promoted to ${rank.name}!`, true);
    if (fresh.length || rank.index > before) {
      confetti(36);
      sound('fanfare', { delay: 500 });
    }
    return { xp, badges: fresh.map(b => b[0]), rankUp: rank.index > before };
  }

  // Counts one solve towards today's goal and returns the bonus XP for reaching it.
  function countSolve(f) {
    f.day.solves++;
    if (f.day.solves !== GOAL) return 0;
    f.stats.goals++;
    toast('🎯 Daily goal done! +20 XP', true);
    confetti(24);
    return 20;
  }

  /* ---------- events from the game ---------- */
  function solved(save, { id, hinted } = {}) {
    const f = state(save);
    const key = 'task:' + id;
    if (f.day.done[key]) return { xp: 0, badges: [], rankUp: false };
    f.day.done[key] = 1;
    const now = Date.now();
    if (now - f.comboAt > COMBO_IDLE) f.combo = 0;
    f.combo = hinted ? 0 : f.combo + 1;
    f.comboAt = now;
    f.bestCombo = Math.max(f.bestCombo, f.combo);
    f.stats.solves++;
    const xp = hinted ? 5 : Math.round(10 * multiplier(f.combo));
    const bonus = countSolve(f);
    if (f.combo >= 2) sound('good', { rate: 1 + Math.min(f.combo, 8) * 0.08, delay: 450 });
    if (!calm() && f.combo >= 3) confetti(12);
    const result = award(f, xp + bonus, f.combo >= 2 ? `combo ${f.combo}` : '');
    return { ...result, combo: f.combo };
  }

  function learned(save, { id } = {}) {
    const f = state(save);
    const key = 'chapter:' + id;
    if (f.day.done[key]) return { xp: 0, badges: [], rankUp: false };
    f.day.done[key] = 1;
    f.stats.chapters++;
    return award(f, 8, 'chapter done');
  }

  function cleared(save, { levelId, mode, stars, allOk } = {}) {
    const f = state(save);
    if (!allOk) return { xp: 0, badges: [], rankUp: false };
    const n = Math.max(0, Math.min(3, Number(stars) || 0));
    const value = mode === 'challenge' ? 60 + 20 * n : 30;
    const key = `file:${levelId}:${mode}`;
    const had = num(f.day.done[key]);
    // Doing better the same day earns the difference.
    if (value <= had) return { xp: 0, badges: [], rankUp: false };
    f.day.done[key] = value;
    let bonus = 0;
    if (!had) {
      f.stats.clears++;
      bonus = countSolve(f);
    }
    f.passed[levelId] = 1;
    if (mode === 'challenge' && n === 3) f.stats.threeStars++;
    return award(f, value - had + bonus, 'file passed');
  }

  /* ---------- home strip ---------- */
  function home(save) {
    const f = state(save);
    const r = rankOf(f.xp);
    const earned = BADGES.filter(b => f.badges[b[0]]).length;
    const done = Math.min(f.day.solves, GOAL);
    return `<section class="xqf-home" aria-label="Your progress">
      <div class="xqf-strip">
        <div class="xqf-rank">
          <div><strong>${esc(r.name)}</strong> <small>${f.xp} XP</small></div>
          <div class="xqf-bar" role="progressbar" aria-valuenow="${Math.round(r.part * 100)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.round(r.part * 100)}%"></i></div>
          <small>${r.next ? `${r.toNext} XP to ${esc(r.next)}` : 'Top rank reached'}</small>
        </div>
        <div class="xqf-stat"><strong>🔥 ${liveStreak(f)}</strong><small>day streak</small></div>
        <div class="xqf-stat${done >= GOAL ? ' met' : ''}"><strong>${done >= GOAL ? '✅' : '🎯'} ${done}/${GOAL}</strong><small>today’s goal</small></div>
        <button type="button" class="xqf-stat xqf-badges-btn" aria-expanded="false"><strong>🏅 ${earned}/${BADGES.length}</strong><small>badges</small></button>
        <button type="button" class="primary xqf-speed-btn">⚡ Speed round<small>60 seconds · best ${f.stats.speedBest}</small></button>
      </div>
      <ul class="xqf-badges" hidden>${BADGES.map(b => `<li class="${f.badges[b[0]] ? 'got' : ''}">
        <span aria-hidden="true">${b[1]}</span><div><strong>${esc(b[2])}${f.badges[b[0]] ? ' ✓' : ''}</strong><small>${esc(b[3])}</small></div></li>`).join('')}</ul>
    </section>`;
  }

  function wire(root, ctx) {
    const button = root.querySelector('.xqf-speed-btn');
    if (button) button.addEventListener('click', () => speed(ctx));
    const badges = root.querySelector('.xqf-badges-btn');
    if (badges) badges.addEventListener('click', () => {
      const list = root.querySelector('.xqf-badges');
      list.hidden = !list.hidden;
      badges.setAttribute('aria-expanded', String(!list.hidden));
    });
  }

  /* ---------- Speed round ---------- */
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // The map creates an empty record for every mission it draws, so look for real activity.
  function started(save, id) {
    const p = save.levels && save.levels[id];
    if (!p) return false;
    return !!(p.learned || p.tried || p.practiceSeed || p.guided || p.challenge || p.guidedDone || p.stars || p.best);
  }

  // Mostly missions you have begun, with basics mixed in; the rest only once those run out.
  function deck(save) {
    const mine = shuffle(BANK.filter(q => q[0] && started(save, q[0])));
    const basics = shuffle(BANK.filter(q => !q[0]));
    const others = shuffle(BANK.filter(q => q[0] && !started(save, q[0])));
    const out = [];
    while (mine.length || basics.length) {
      out.push(...mine.splice(0, 3), ...basics.splice(0, 2));
      // A new player has no missions yet, so vary the basics with a few from elsewhere.
      if (!mine.length) out.push(...others.splice(0, 1));
    }
    return out.concat(others);
  }

  let endRound = () => {};

  function speed(ctx) {
    endRound();
    ctx.show(`<div id="xqf-speed" class="xqf-speed">
      <div class="xqf-top">
        <div class="xqf-time"><strong>60</strong><small>seconds</small></div>
        <div><strong class="xqf-score">0</strong><small>score</small></div>
        <div><strong class="xqf-combo">×1</strong><small>combo</small></div>
        <button type="button" class="xqf-quit">Back</button>
      </div>
      <div class="xqf-bar time"><i style="width:100%"></i></div>
      <div class="card xqf-card">
        <p class="xqf-q"></p>
        <div class="xqf-options">${[0, 1, 2, 3].map(i => `<button type="button" class="keys xqf-opt" data-i="${i}"><kbd>${i + 1}</kbd><span></span></button>`).join('')}</div>
        <p class="xqf-why" aria-live="polite"></p>
      </div>
      <p class="fine">Press 1-4 or click. Right answers in a row raise your multiplier. A wrong one costs 3 seconds.</p>
    </div>`);

    const el = document.getElementById('xqf-speed');
    const $ = s => el.querySelector(s);
    const buttons = [0, 1, 2, 3].map(i => $(`.xqf-opt[data-i="${i}"]`));
    let cards = deck(ctx.save);
    let at = 0, left = ROUND, last = Date.now(), locked = false, over = false;
    let score = 0, combo = 0, right = 0, wrong = 0, current = null, options = [], wait = null, warned = false;
    const missed = [];

    const stop = () => {
      over = true;
      clearInterval(timer);
      clearTimeout(wait);
      document.removeEventListener('keydown', onKey);
    };
    const gone = () => {
      if (el.isConnected) return false;
      stop();
      return true;
    };

    function ask() {
      if (at >= cards.length) { cards = shuffle(BANK); at = 0; }
      current = cards[at++];
      options = shuffle(current[2]);
      $('.xqf-q').textContent = current[1];
      buttons.forEach((b, i) => {
        b.querySelector('span').textContent = options[i];
        b.className = 'keys xqf-opt';
      });
      $('.xqf-why').textContent = '';
      locked = false;
    }

    function paint() {
      $('.xqf-time strong').textContent = Math.max(0, Math.ceil(left / 1000));
      $('.time i').style.width = Math.max(0, left / ROUND * 100) + '%';
      el.classList.toggle('low', left <= 10000);
      $('.xqf-score').textContent = score;
      $('.xqf-combo').textContent = '×' + Math.min(4, 1 + Math.floor(combo / 3));
    }

    function choose(i) {
      if (locked || over || gone()) return;
      locked = true;
      const good = options[i] === current[2][0];
      buttons[options.indexOf(current[2][0])].className = 'keys xqf-opt right';
      if (good) {
        combo++;
        right++;
        score += 10 * Math.min(4, 1 + Math.floor((combo - 1) / 3));
        sound('good', { rate: 1 + Math.min(combo, 10) * 0.06 });
      } else {
        combo = 0;
        wrong++;
        left -= PENALTY;
        buttons[i].className = 'keys xqf-opt wrong';
        missed.push(current);
        $('.xqf-why').textContent = `${current[3]} (−3 seconds)`;
        sound('wrong');
      }
      paint();
      // The clock waits while the answer is on show.
      wait = setTimeout(() => {
        if (gone()) return;
        last = Date.now();
        if (left <= 0) finish(); else ask();
      }, good ? 250 : 1700);
    }

    function onKey(e) {
      if (gone() || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      const i = ['1', '2', '3', '4'].indexOf(e.key);
      if (i < 0) return;
      e.preventDefault();
      choose(i);
    }

    function tick() {
      if (gone()) return;
      const now = Date.now();
      if (!locked) left -= now - last;
      last = now;
      if (!warned && left <= 10000) { warned = true; sound('warning'); }
      paint();
      if (left <= 0) finish();
    }

    function finish() {
      stop();
      const f = state(ctx.save);
      const record = score > f.stats.speedBest;
      f.stats.rounds++;
      f.stats.speedBest = Math.max(f.stats.speedBest, score);
      f.stats.speedRight = Math.max(f.stats.speedRight, right);
      if (right >= 10 && !wrong) f.stats.flawless++;
      const xp = Math.max(0, Math.min(2 * right, SPEED_XP_CAP - f.day.speedXp));
      f.day.speedXp += xp;
      award(f, xp, 'speed round', true);
      ctx.persist();
      if (record) { confetti(36); toast('🏆 New personal best!', true); }
      sound(record ? 'fanfare' : 'solved');
      el.classList.remove('low');
      el.innerHTML = `<div class="card xqf-end">
          <p class="eyebrow">Time!</p>
          <h1>${score} points${record ? ' · new best!' : ''}</h1>
          <p>${right} right, ${wrong} wrong · personal best ${f.stats.speedBest} · +${xp} XP${f.day.speedXp >= SPEED_XP_CAP ? ' (today’s speed XP is full)' : ''}</p>
          <div class="row"><button type="button" class="primary xqf-again">Play again</button><button type="button" class="xqf-back">Back</button></div>
        </div>
        ${missed.length ? `<div class="card"><h3>Worth another look</h3><ul class="xqf-missed">${missed.map(q =>
          `<li><span>${esc(q[1])}</span><strong>${esc(q[2][0])}</strong><small>${esc(q[3])}</small></li>`).join('')}</ul></div>` : ''}`;
      $('.xqf-again').addEventListener('click', () => speed(ctx));
      $('.xqf-back').addEventListener('click', () => ctx.home());
    }

    buttons.forEach((b, i) => b.addEventListener('click', () => choose(i)));
    $('.xqf-quit').addEventListener('click', () => { stop(); ctx.home(); });
    document.addEventListener('keydown', onKey);
    const timer = setInterval(tick, 100);
    endRound = stop;
    ask();
    paint();
  }

  window.XQFun = { home, wire, solved, learned, cleared, _test: { BANK, BADGES, RANKS, GOAL, state, rankOf, deck, liveStreak } };
})();
