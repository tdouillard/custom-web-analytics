/*
 * Page-view tracker, loaded by other sites with:
 *   <script src="https://stats.tdouillard.fr/s.js" data-site="<site id>" defer></script>
 * It stores nothing in the browser (no cookie, no localStorage) and sends one small text/plain beacon per page view.
 * Plain ES5-style JavaScript on purpose: no build, no modules, runs in any browser the other sites support.
 */
(function () {
  // vite.config.ts replaces this placeholder with the hit endpoint when it builds the file. Left unreplaced (dev,
  // or no SUPABASE_URL), it starts with "__" and nothing is sent.
  var ENDPOINT = "__STATS_ENDPOINT__";
  var nav = navigator;
  // currentScript is only valid while this script runs synchronously, so read the site id now.
  var site = document.currentScript && document.currentScript.getAttribute("data-site");

  if (!ENDPOINT || ENDPOINT.indexOf("__") === 0 || !site) return;
  // Visitors who asked not to be tracked, and automated browsers, are not counted at all.
  if (nav.doNotTrack === "1" || nav.globalPrivacyControl === true || nav.webdriver) return;
  // Local development is not real traffic.
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") return;

  var last = null;

  function send(path) {
    // replaceState often keeps the same path; a repeated path is not a new page view.
    if (path === last) return;
    last = path;
    var json = JSON.stringify({
      s: site,
      p: path,
      r: document.referrer,
      l: nav.language,
      z: Intl.DateTimeFormat().resolvedOptions().timeZone,
      w: screen.width,
    });
    try {
      if (nav.sendBeacon) {
        nav.sendBeacon(ENDPOINT, new Blob([json], { type: "text/plain" }));
      } else {
        // text/plain keeps this a simple request, so the browser skips the CORS preflight.
        fetch(ENDPOINT, {
          method: "POST",
          body: json,
          keepalive: true,
          headers: { "Content-Type": "text/plain" },
          credentials: "omit",
        }).catch(function () {});
      }
    } catch {
      // Analytics must never break the page it measures.
    }
  }

  // Count single-page-app route changes too: wrap the History API, then listen for back and forward.
  ["pushState", "replaceState"].forEach(function (name) {
    var original = history[name];
    history[name] = function () {
      var result = original.apply(this, arguments);
      send(location.pathname);
      return result;
    };
  });
  window.addEventListener("popstate", function () {
    send(location.pathname);
  });

  // Manual call for pages that want a custom path; the only global this script exposes.
  window.statsTrack = function (path) {
    send(path || location.pathname);
  };

  send(location.pathname);
})();
