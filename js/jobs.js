/*
 * Real jobs: no walkthrough, no clock, no function named. The job's content and checker are in levels/job-*.js.
 * Progress is kept in save.jobs[id] = { seed, uploads, hints: { taskIndex: n }, alone?, finished? }.
 * `alone` means it was once finished with no hint.
 */
(function () {
  'use strict';

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const newSeed = () => 1000 + Math.floor(Math.random() * 9000);

  function progress(save, job) {
    save.jobs = save.jobs || {};
    return save.jobs[job.id] = save.jobs[job.id] || { seed: newSeed(), uploads: 0, hints: {} };
  }

  const idOf = (job, seed) => `job|${job.id}|${seed}`;
  const workbook = (job, seed) => XQXlsxWrite.build({ hiddenNames: { XQ_ID: idOf(job, seed) }, sheets: job.make(seed).sheets });

  // Read an upload and grade it: { fatal } or { tasks: [{ ok, issues }] }.
  async function grade(job, seed, buffer) {
    const book = await XQXlsxRead.read(buffer);
    const id = (book.names.XQ_ID || '').replace(/^"|"$/g, '');
    if (id !== idOf(job, seed)) return { fatal: 'That is not the workbook for this job. Download it here, work in that file, and upload it.' };
    if (!book.sheets.Report) return { fatal: 'The Report sheet is missing. Keep its name, or download a fresh copy.' };
    return { tasks: job.check(job.make(seed), book.sheets.Report) };
  }

  // The job's card under a path's map.
  function card(save, trackId) {
    return XQ_JOBS.filter(job => job.track === trackId).map(job => {
      const p = (save.jobs || {})[job.id];
      const status = p && p.alone ? '✓ Done on your own' : p && p.finished ? '✓ Done with hints. Try again without them.' : 'No walkthrough and no function names. Can you do it for real?';
      return `<div class="card review-card">
        <div><strong>${esc(job.topic)}: ${esc(job.title)}</strong><small>${status}</small></div>
        <button data-job="${job.id}">Open →</button>
      </div>`;
    }).join('');
  }

  /* options = { save, persist(), show(html), back() } */
  function open(id, options, feedback) {
    const { save, persist, show, back } = options;
    const job = XQ_JOBS.find(j => j.id === id);
    const p = progress(save, job);
    persist();
    const results = feedback && feedback.tasks;
    const solved = !!results && results.every(t => t.ok);
    const fileName = `${job.fileName}-${p.seed}.xlsx`;

    const banner = feedback && feedback.fatal ? `<div class="banner bad">${esc(feedback.fatal)}</div>`
      : solved ? `<div class="banner good"><strong>${esc(job.done)}</strong><br>${Object.keys(p.hints).length ? 'You used hints. Try new numbers without them to make it your own.' : 'You did it on your own: no hints.'}</div>`
      : results ? `<div class="banner bad">Not there yet: ${results.filter(t => t.ok).length} of ${results.length} parts are right. Fix it in Excel, save, and upload again.</div>` : '';

    show(`<p class="eyebrow">${esc(job.topic)} · no walkthrough, no clock</p>
      <h1>${esc(job.title)}</h1>
      <div class="chat"><div class="who">${esc(job.from)}</div>${job.messages.map(m => `<div class="bubble">${esc(m)}</div>`).join('')}</div>
      ${banner}
      <div class="card actions">
        <div><strong>1.</strong> <button class="primary" id="job-download">Download workbook</button> <small>${esc(fileName)}</small></div>
        <div><strong>2.</strong> Open it in Excel, fill the yellow cells on the Report sheet, and press <kbd>Ctrl</kbd>+<kbd>S</kbd>.</div>
        <div><strong>3.</strong> <label class="drop" id="job-drop">Drop your saved workbook here, or click to choose it
          <input type="file" id="job-upload" accept=".xlsx,.xlsm"></label>
          <small>Your file is read inside this browser. It is never sent anywhere.</small></div>
      </div>
      ${job.tasks.map((task, i) => {
        const used = p.hints[i] || 0, result = results && results[i];
        return `<section class="card task ${result ? (result.ok ? 'pass' : 'fail') : ''}">
          <h3><span class="badge">${result && result.ok ? '✓' : i + 1}</span> ${esc(task.title)}</h3>
          <p>${esc(task.text)}</p>
          ${result && !result.ok ? `<div class="feedback"><ul>${result.issues.map(s => `<li><code>${s.ref}</code> ${esc(s.text)}</li>`).join('')}</ul></div>` : ''}
          ${task.hints.slice(0, used).map(h => `<p class="hint">💡 ${esc(h)}</p>`).join('')}
          ${used < task.hints.length && !solved ? `<button class="link" data-job-hint="${i}">I'm stuck: hint</button>` : ''}
        </section>`;
      }).join('')}
      <div class="row">
        <button id="job-new">Start again with new numbers</button>
        <button id="job-back">Mission map</button>
      </div>`);

    const $ = s => document.querySelector(s);
    const again = next => {
      const y = window.scrollY;
      open(id, options, next);
      window.scrollTo(0, y);
    };
    $('#job-back').addEventListener('click', back);
    $('#job-new').addEventListener('click', () => {
      if (!solved && p.uploads && !confirm('Start again with new numbers? The workbook you have now will no longer count.')) return;
      Object.assign(p, { seed: newSeed(), uploads: 0, hints: {} });
      persist();
      open(id, options);
    });
    $('#job-download').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([workbook(job, p.seed)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    });
    document.querySelectorAll('[data-job-hint]').forEach(b => b.addEventListener('click', () => {
      const i = b.dataset.jobHint;
      p.hints[i] = (p.hints[i] || 0) + 1;
      persist();
      again(feedback);
    }));

    async function submit(file) {
      let result;
      try {
        result = await grade(job, p.seed, await file.arrayBuffer());
      } catch (e) {
        console.error(e);
        result = { fatal: e instanceof XQXlsxRead.UploadError ? e.message : 'I could not read that file. Save it from Excel as .xlsx and try again.' };
      }
      if (!result.fatal) {
        p.uploads++;
        if (result.tasks.every(t => t.ok)) {
          p.finished = true;
          if (!Object.keys(p.hints).length) p.alone = true;
          XQSound.play('fanfare');
        } else XQSound.play('wrong');
        persist();
      }
      open(id, options, result);
    }
    $('#job-upload').addEventListener('change', e => e.target.files[0] && submit(e.target.files[0]));
    const drop = $('#job-drop');
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', e => {
      e.preventDefault();
      if (e.dataTransfer.files[0]) submit(e.dataTransfer.files[0]);
    });
  }

  window.XQJobs = { card, open, grade, workbook };
})();
