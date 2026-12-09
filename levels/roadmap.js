/* Missions that are planned but not playable yet, by id.
   When a mission gets its own file, delete its line here; tracks.js already points at the id. */
(function () {
  'use strict';

  const plan = (topic, icon, about, exams = [], status = 'Not built yet') => ({ topic, icon, about, exams, status });

  window.XQ_ROADMAP = {
  };
})();
