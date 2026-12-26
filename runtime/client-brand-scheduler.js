const { nextClientBrandRefreshAt } = require('../src/shared/lib/client-brand-schedule.js');

/** Warm up after server start, then refresh at 03:00 Moscow even without visitors. */
function startClientBrandScheduler(refresh, now = Date.now) {
  let stopped = false;
  let nightly;
  function run() {
    Promise.resolve().then(refresh).catch(() => {
      console.warn('[client-brands] Scheduled refresh unavailable; keeping the saved catalog');
    });
  }
  function schedule() {
    nightly = setTimeout(() => {
      if (stopped) return;
      run();
      schedule();
    }, nextClientBrandRefreshAt(now()) - now());
    nightly.unref?.();
  }
  const warmup = setTimeout(run, 10_000);
  warmup.unref?.();
  schedule();
  return () => { stopped = true; clearTimeout(warmup); clearTimeout(nightly); };
}

module.exports = { startClientBrandScheduler };
