/* The two choosing screens: pick a path, then walk its trail of missions with Pip. */
(function () {
  'use strict';

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const stars = n => [0, 1, 2].map(i => `<span class="star${i < n ? ' on' : ''}">★</span>`).join('');

  const draw = inner => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
  const ICONS = {
    start: draw('<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>'),
    sum: draw('<path d="M17 5H7l6 7-6 7h10"/>'),
    lookup: draw('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>'),
    format: draw('<path d="M4 6h16M4 12h11M4 18h7"/><circle cx="19" cy="17" r="2.5"/>'),
    pivot: draw('<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 9h16M9 9v11"/>'),
    dashboard: draw('<path d="M5 20v-7M12 20V5M19 20v-10M3 20h18"/>'),
    powerbi: draw('<path d="M6 20v-6h3v6M11 20V9h3v11M16 20V4h3v16"/>'),
    lock: draw('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    sheet: draw('<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7"/>'),
    table: draw('<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M4 10h16M4 14.5h16M12 10v9"/>'),
    branch: draw('<path d="M12 21v-7M12 14L6 8M12 14l6-6M6 8V4M18 8V4"/>'),
    text: draw('<path d="M5 6h14M12 6v13M9 19h6"/>'),
    exam: draw('<path d="M12 4l9 4-9 4-9-4zM7 11v5c3 3 7 3 10 0v-5"/>'),
    money: draw('<path d="M12 3v18M16 7c-2-2-8-2-8 1.5s8 2.5 8 6.5-6 4-9 1.5"/>'),
    forecast: draw('<path d="M3 18l6-6 4 3 8-9M15 6h6v6"/>')
  };

  // The four things to do in a mission, and which are done.
  function checklist(level, p) {
    // The basics chapter counts too: many missions have no task demos, only the walkthrough.
    const chapters = ['basics', ...level.guided.tasks.filter(t => !t.optionalDemo).map(t => t.demo).filter(Boolean)];
    return [
      { step: 'learn', name: 'Watch Pip', done: chapters.every(c => (p.learned || {})[c]) },
      { step: 'practice', name: 'Try it', done: level.guided.tasks.every(t => (p.tried || {})[t.id]) },
      { step: 'guided', name: 'Warm-up in Excel', done: p.guidedDone },
      { step: 'challenge', name: 'Timed challenge', done: p.stars > 0 }
    ];
  }

  function mainButton(level, p) {
    const list = checklist(level, p);
    const next = list.find(c => !c.done);
    const fresh = !list.some(c => c.done) && !Object.keys(p.learned || {}).length;
    if (fresh) return { step: 'story', label: 'Start mission →' };
    if (next) return { step: next.step, label: `Continue: ${next.name} →` };
    return { step: 'challenge', label: p.stars < 3 ? 'Go for 3 stars →' : 'Play it again →' };
  }

  // A track's stops in order, each joined to its built mission or its planned entry.
  const stopsOf = (track, levels, roadmap) => track.sections.flatMap(s => s.stops).map((id, i) => {
    const level = levels.find(l => l.id === id);
    const info = level || roadmap[id];
    return { id, number: i + 1, level: level || null, topic: info.topic, icon: info.icon, about: info.about, exams: info.exams, status: info.status };
  });

  const tally = (list, progressOf) => {
    const built = list.filter(m => m.level);
    return { built: built.length, earned: built.reduce((s, m) => s + progressOf(m.level).stars, 0), possible: built.length * 3 };
  };

  /* ---------- pick a path ---------- */
  function tracks({ tracks: all, levels, roadmap, progressOf, warning }) {
    return `<div class="map-head">
        <div><h1>What are you here for?</h1><p class="lead">Real deadlines. Real Excel. Fictional bosses.</p></div>
        <div class="pip hello happy">${XQTour.PIP}</div>
      </div>
      ${warning || ''}
      <div class="paths">${all.map(track => {
        const list = stopsOf(track, levels, roadmap);
        const t = tally(list, progressOf);
        return `<button class="path" data-track="${track.id}">
          <span class="dot">${ICONS[track.icon]}</span>
          <strong>${esc(track.name)}</strong>
          <span>${esc(track.tagline)}</span>
          <small>${esc(track.finish)}</small>
          <span class="count">${t.built} of ${list.length} missions playable · ★ ${t.earned} / ${t.possible}</span>
        </button>`;
      }).join('')}</div>`;
  }

  /* ---------- one path's trail ---------- */
  function missions(options) {
    const { track, levels, roadmap, progressOf } = options;
    const all = stopsOf(track, levels, roadmap);
    const t = tally(all, progressOf);
    let i = 0;
    // At most six missions to a row, so long sections wrap instead of squeezing together.
    const perRow = Math.min(6, Math.max(...track.sections.map(s => s.stops.length)));
    const rows = track.sections.map(section => `<div class="leg-name">${esc(section.name)}</div>
      <div class="stops" style="--n:${perRow}">${section.stops.map((_, at) => {
        const m = all[i];
        const p = m.level && progressOf(m.level);
        return `<button class="stop${m.level ? '' : ' locked'}${at % perRow === 0 ? ' row-start' : ''}" data-mission="${i++}" aria-pressed="false">
          <span class="dot">${ICONS[m.icon] || ''}<i>${m.level ? m.number : '🔒'}</i></span>
          <strong>${esc(m.topic)}</strong>
          <small>${p ? `<span class="stars">${stars(p.stars)}</span>` : (m.status === 'Coming soon' ? 'Coming soon' : '')}</small>
        </button>`;
      }).join('')}</div>`).join('');
    return `<div class="map-head trail-head">
        <div><button class="link" id="all-tracks">← All paths</button><h1>${esc(track.name)}</h1></div>
        <div class="tally"><small>Stars so far</small><strong>★ ${t.earned} / ${t.possible}</strong>
          <span class="meter"><span style="width:${t.possible ? Math.round(100 * t.earned / t.possible) : 0}%"></span></span></div>
      </div>
      ${options.warning || ''}
      <div class="trail" role="group" aria-label="Missions. Use the arrow keys to move between them.">${rows}<div class="pip map-pip">${XQTour.PIP}</div></div>
      <div class="brief" aria-live="polite"></div>`;
  }

  // "Skills: 1 Retained · 2 Proficient · 1 Learned · 2 not started"
  function skillLine({ counts, total, names }) {
    const started = counts[0] + counts[1] + counts[2];
    if (!started) return '';
    const parts = [2, 1, 0].filter(i => counts[i]).map(i => `${counts[i]} ${names[i]}`);
    if (total > started) parts.push(`${total - started} not started`);
    return `<p class="skill-line">Skills: ${parts.join(' · ')}</p>`;
  }

  function briefing(mission, p, skills) {
    const tags = mission.exams.map(e => `<span class="tag">${esc(e)}</span>`).join('');
    if (!mission.level) {
      return `<div class="file locked">
        <span class="tab">Mission ${mission.number}</span>
        <h2>${esc(mission.topic)}</h2>
        <p>${esc(mission.about)}</p>
        <p>${tags}</p>
        <p class="stamp">${esc(mission.status)}</p>
      </div>`;
    }
    const level = mission.level;
    const main = mainButton(level, p);
    return `<div class="file">
        <span class="tab">Mission ${mission.number} · ${esc(level.topic)}</span>
        <h2>${esc(level.title)}</h2>
        <p class="from"><strong>${esc(level.story.from)}:</strong> “${esc(level.story.messages[0])}”</p>
        <p>${tags}${p.best ? `<small>Best score ${p.best}</small>` : ''}</p>
        ${skills ? skillLine(skills) : ''}
        <div class="go-row"><div class="checks">${checklist(level, p).map(c =>
          `<button class="check${c.done ? ' done' : ''}" data-go="${c.step}"><span>${c.done ? '✓' : ''}</span>${esc(c.name)}</button>`).join('')}</div>
        <button class="primary go" data-level="${level.id}" data-go="${main.step}">${main.label}</button></div>
      </div>`;
  }

  let onResize = null;

  function wire(root, options) {
    const all = stopsOf(options.track, options.levels, options.roadmap);
    const trail = root.querySelector('.trail');
    const brief = root.querySelector('.brief');
    const pip = root.querySelector('.map-pip');
    const stops = [...root.querySelectorAll('.stop')];
    let at = 0, walking = null;

    function place() {
      const stop = stops[at];
      pip.style.transform = `translate(${stop.offsetLeft + stop.offsetWidth / 2 + 24}px, ${stop.offsetTop - 18}px)`;
    }

    function choose(i) {
      at = i;
      stops.forEach((s, n) => { s.classList.toggle('on', n === i); s.setAttribute('aria-pressed', String(n === i)); });
      const mission = all[i];
      brief.innerHTML = briefing(mission, mission.level && options.progressOf(mission.level), mission.level && options.skillsOf(mission.level));
      brief.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => options.onPlay(mission.level, b.dataset.go)));
      place();
      pip.classList.add('walking');
      pip.classList.toggle('happy', !!mission.level);
      clearTimeout(walking);
      walking = setTimeout(() => pip.classList.remove('walking'), 750);
    }

    // The map can be taller than the screen, so after a click bring the mission's description into view.
    const showBrief = () => brief.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    stops.forEach((s, i) => s.addEventListener('click', () => { choose(i); showBrief(); }));
    trail.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const i = Math.max(0, Math.min(all.length - 1, at + step));
      stops[i].focus({ preventScroll: true });
      choose(i);
      showBrief();
    });

    window.removeEventListener('resize', onResize);
    onResize = () => { if (trail.isConnected) place(); };
    window.addEventListener('resize', onResize);

    // Start on the first mission that still has stars to win.
    const open = options.startAt !== undefined ? options.startAt : all.findIndex(m => m.level && options.progressOf(m.level).stars < 3);
    choose(Math.max(0, open));
  }

  window.XQMap = { tracks, missions, wire, stopsOf };
})();
