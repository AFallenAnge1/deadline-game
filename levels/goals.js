// What each walkthrough chapter is for, shown as "Your task" on every step of it.
// A string covers the chapter; a list gives one per built formula (three steps each).
(() => {
  const goals = {
    firstday: { type: 'Type the number into the answer box.', add: 'Add two numbers with a formula.', sum: 'Add up five days of sales.', copy: 'Work out price times quantity for every line.' },
    functions: { max: 'Find the best day of sales.', min: 'Find the fastest order time.', count: 'Count how many people sent in a number.', counta: 'Count how many snacks are coming.' },
    references: { lock: 'Work out each pay using one locked rate.', f4: 'Add one locked fee to each total.', across: 'Copy one formula sideways with a locked cell.', grid: 'Fill a whole chart with one formula.' },
    paper: { heads: 'Type the three column headings.', rows: 'Turn one napkin line into one row.', total: 'Total how many things sold.', lines: 'Work out what each line made.' },
    cells: { heading: 'Make the headings stand out.', money: 'Show the prices as money.', percent: 'Show the scores as percents.', width: 'Widen the column so the emails fit.' },
    printing: { freeze: 'Keep the headings on screen while scrolling.', landscape: 'Turn the page sideways.', fit: 'Fit all the columns on one page.', area: 'Print only A1 to E3.', titles: 'Repeat the headings on every page.', header: 'Print a header at the top of each page.', pagenum: 'Put a page number on each page.' },
    layout: { insertrow: 'Make room for a title above the list.', delcol: 'Delete the Old code column.', inscol: 'Add a new column after Item.', rowheight: 'Make the heading row taller.', wrap: 'Keep long notes inside their cells.', indent: 'Indent the item names.', angle: 'Tilt the headings.', style: 'Apply a named cell style.', clear: 'Remove the paint but keep the numbers.', values: 'Turn the formulas into plain numbers.' },
    tables: { table: 'Turn the list into a Table.', sort: 'Put the biggest orders on top.', filter: 'Show only the East orders.', total: 'Add a Total Row.' },
    names: { defname: 'Name the price cells Prices.', use: 'Add up the prices using their name.', link: 'Add a web link.', unlink: 'Remove a link and keep the word.', title: 'Give the file a title.', formulas: 'Show the formulas instead of the answers.', layoutview: 'Switch to Page Layout view.', gridlines: 'Hide the gridlines.' },
    tables2: { style: 'Change the Table to a new style.', bandcols: 'Shade every other column.', firstcol: 'Make the first column stand out.', addrow: 'Add a late order to the Table.', delrow: 'Delete the cancelled order, 902.', addcol: 'Add a Total column to the Table.', structured: 'Fill the Total column using column names.', convert: 'Turn the small Table back into plain cells.' },
    charts2: { series: 'Add the Shop numbers to the chart.', legend: 'Put the legend at the bottom.', labels: 'Show the numbers on the bars.', alt: 'Describe the chart for screen readers.', style: 'Give the chart a new style.', switch: 'Swap the rows and columns of the chart.', sheet: 'Put a chart on its own tab.', layout: 'Apply a ready-made chart layout.' },
    inspect: { replace: 'Fix every misspelled item at once.', sparkline: 'Draw a tiny trend chart in each row.', split: 'Split the window in two.', zoom: 'Zoom to 150 percent.', import: 'Import the suppliers file.', inspect: 'Remove comments and names from the file.', goto: 'Jump straight to a far-off cell.' },
    oops: { fixword: 'Correct a spelling in one cell.', eraseone: 'Empty one cell.', erasemany: 'Empty several cells at once.', copyblock: 'Copy a list and keep the first one.', moveblock: 'Move two cells somewhere new.' },
    moving: { transpose: 'Turn a block of rows into columns.', autofill: 'Fill in the months without typing them.', insertrows: 'Insert two rows at once.', insertcells: 'Put the missing code K-3 into the list.', deletecells: 'Remove the repeated tag T-2.', painter: 'Copy one cell\'s look onto the headings.', unmerge: 'Split a merged title back into cells.', width: 'Set a wider column.', group: 'Change two sheets at once.' },
    finishing: { databars: 'Add data bars to the Feb numbers.', clearrules: 'Remove a highlighting rule.', margins: 'Set narrow page margins.', note: 'Add a note to a cell.', delcolumn: 'Delete the Old column from the Table.', totalavg: 'Show an average in the Total Row.', goto: 'Jump to the range named Budget.' },
    charts: { column: 'Make a column chart.', line: 'Make a line chart.', pie: 'Make a pie chart with labels.' },
    ifs: { pass: 'Mark each score Pass or Retry.', over: 'Flag who spent over budget.', bonus: 'Pay the bonus to those who hit the goal.', and: 'Clear only those who meet both rules.' },
    text: { proper: 'Clean up the messy names.', upper: 'Make the codes all capitals.', join: 'Join two cells into one.', left: 'Cut the first three letters from each code.' },
    sumifs: { first: 'Add up the Sales spending.', two: 'Add up spending that is Sales and Travel.', copy: 'Total every department with one formula.' },
    xlookup: { first: 'Find the price for a code.', missing: 'Show "Not found" for a code that does not exist.', copy: 'Price three codes with one formula.' },
    condformat: { less: 'Highlight the items low on stock.', bars: 'Show sizes with data bars.', row: 'Light up the whole row of each late order.' },
    pivot: { first: 'Show sales by region in a PivotTable.', count: 'Count the orders for each product.', cross: 'Show sales by region and channel together.' },
    dashboard: { totals: 'Total the sales for each region.', chart: 'Chart the totals.', bars: 'Add data bars to the totals.' },
    rolefinance: { build: ["Clean up the messy department names.","Total the actual spend for each department.","Show how far each line is from budget.","Flag overspends that break both limits.","Forecast where the full year will land.","Show each line's share of total spend."] },
    roleaccounting: { build: ["Match each invoice to the bank.","Work out what is still owed.","Spot invoice numbers that appear twice.","Count the days each invoice is late.","Sort invoices into age groups.","Total the unpaid money by age group."] },
    rolesupply: { build: ["Find the stock level that means order again.","Say if an item needs ordering today.","Work out units to order, in whole cases.","Count the working days a delivery took.","Average the delivery days for one supplier.","Total what the stock is worth."] },
    rolegov: { build: ["Find the money still free to obligate.","Work out the share obligated.","Flag a line that is behind the year.","Total the money obligated by one office.","Count awards ending soon with money left.","Add spending that matches two rules."] },
    roleadmin: { build: ["Pull out each first name, neatly.","Pull out each last name, neatly.","Flag anyone who signed up twice.","Count plates for each meal.","Total the cost for each team.","List who is coming, A to Z."] },
    rolehr: { build: ["Show who is still here.","Count each person's full years.","Count active people per department.","Work out the share who left.","Turn ratings into raise amounts.","Find the top salary per level."] },
    rolesales: { build: ["Find the win chance for a stage.","Weigh an amount by its chance.","Total the amounts for one rep.","Work out the win rate.","Pay a bigger rate for bigger sales.","Add up the deals not lost."] },
    roleproduct: { build: ["Count how often a feature was asked for.","Score an idea: value over effort.","Name the top feature.","List the features, best first.","Keep a running total of effort.","Say if the work fits."] },
    arrays: { build: ['List each region once.', 'Sort the sales, biggest first.', 'List the names in the North.', 'List the names in order of their sales.', 'Make the numbers 100, 110, 120.'] },
    datatools: { build: ['Say if an order number is repeated.', 'Check the guest count is within the limits.', 'Pull out the first name.', 'Pull out the last name.', 'Pull out the email domain.', 'Total the sales for this region.'] },
    dates: { build: ['Turn typed text into a real date.', 'Find the day of the week.', 'Find the date 5 working days later.', 'Count the working days between two dates.', 'Count all the days between two dates.', 'Pull out the month number.', 'Say if the date is a weekend.'] },
    lists: { build: ['Count the number replies.', 'Count everyone who replied.', 'Count who still has to reply.', 'Put a code in capitals.', 'Count the letters in a word.', 'Glue a name and number with a dash.', 'Join all the names into one cell.', 'Sort the scores, biggest first.', 'List each region once.', 'Make a run of numbers from 100.', 'Pick a random number from 1 to 100.'] },
    logic2: { build: ['Count North sales of 100 or more.', 'Average the North sales.', 'Find the biggest North sale.', 'Find the smallest North sale.', 'Flag anything that is not paid.', 'Turn a region code into its name.'] },
    lookups: { build: ['Find the product for a code.', 'Find the price for a code.', 'Find where the code sits in the list.', 'Find the price using INDEX and MATCH.', 'Show "Not found" for a bad code.', 'Find the rate for the sales amount.', 'Look up a product in a sideways table.'] },
    smart: { build: ['Grade the score Gold, Silver or Bronze.', 'Apply the discount if the total is over the limit.', 'Build an invoice number.', 'Join the names, skipping blanks.', 'Count the empty boxes.', 'Count the hours left to the deadline.'] },
    subtotals: { build: ['Total the invoices that are showing.', 'Count the invoices that are showing.', 'Average the invoices that are showing.', 'Find the biggest invoice showing.', 'Find the smallest invoice showing.', 'Count the days to the deadline.'] },
    whatif: { build: ['Work out the profit.', 'Find how many to sell to break even.', 'Work out the margin on one item.', 'Find the price that reaches the profit goal.', 'Work out units after growth.', 'Find the monthly loan payment.', 'Find how many months to pay off the loan.'] },
    workbooks: { build: ['Count the payments over 30.', 'Total the January payments.', 'Find Ava\'s share of the money.', 'Write a sentence from two cells.', 'Find the biggest payment.'] }
  };

  for (const [id, tour] of Object.entries(window.XQ_TOURS || {})) {
    for (const chapter of tour.chapters) {
      const goal = (goals[id] || {})[chapter.id];
      if (Array.isArray(goal)) chapter.steps.forEach((step, i) => { step.goal = goal[Math.floor(i / 3)]; });
      else if (goal) chapter.goal = goal;
    }
  }
})();
