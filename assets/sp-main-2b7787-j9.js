
  (function () {
    if (window.__ntBlanksLate) return;
    var L = window.__ntBlanksLate = { state: 0 };
    var HELPER = "\/\/ninjatransfers.com\/cdn\/shop\/t\/1064\/assets\/__blanksUploadHelper.js?auto=format,compress&v=7335432682180731551795023134";
    function place() {
      var js = [];
      document.querySelectorAll('template[data-nt-blanks-late]').forEach(function (t) {
        if (t.dataset.ntLateJs) js.push(t.dataset.ntLateJs);
        t.replaceWith(document.importNode(t.content, true));
      });
      return js;
    }
    function load() {
      if (L.state) return;
      L.state = 1;
      [HELPER].concat(place()).forEach(function (src) {
        var s = document.createElement('script');
        s.src = src;
        s.async = false; /* run in this order, helper first, as the parser order did */
        document.body.appendChild(s);
      });
    }
    L.load = load;
    /* The color switch swaps the product column (and this box) for fresh markup, then fires cart:updated:
       put the stylesheets back into the new box. */
    document.addEventListener('cart:updated', function () { if (L.state) place(); });
    document.addEventListener('click', function (e) {
      if (window.__blanksUploadBoxDelegated) return; /* the engine's own delegated click has taken over */
      var area = e.target && e.target.closest && e.target.closest('.uploadBox .uploadBox__layout');
      if (!area) return;
      if (e.target && e.target.matches && e.target.matches('.uploadBox #fileInput')) return;
      /* On a slow connection the box can be on screen before its file input has arrived: keep looking for it
         for up to 4 s (inside the tap's 5 s user-activation window) and open it then. */
      (function open(n) {
        var fi = document.querySelector('.uploadBox #fileInput');
        if (fi) fi.click(); else if (n < 80) setTimeout(function () { open(n + 1); }, 50);
      })(0);
      load();
    });
    /* A file chosen before blanks-dtf-handoff.js has run (slow phone, page still streaming) is held on its input and
       handed over by L.replay() right after that script runs (inline call below its tag). */
    document.addEventListener('change', function (e) {
      if (window.__ntBlanksDtfHandoff) return;
      var t = e.target;
      if (!t || !t.matches || !t.matches('.uploadBox #fileInput') || !t.files || !t.files.length) return;
      e.stopImmediatePropagation();
      L.held = t;
    }, true);
    L.replay = function () {
      var t = L.held;
      L.held = null;
      if (t && t.files && t.files.length) t.dispatchEvent(new Event('change', { bubbles: true }));
    };
    function intent(e) { if (e.type === 'dragenter' || (e.target && e.target.closest && e.target.closest('.uploadBox'))) load(); }
    ['pointerover', 'pointerdown', 'focusin', 'dragenter'].forEach(function (t) { document.addEventListener(t, intent, { passive: true, capture: true }); });
    function later() { setTimeout(function () { (window.requestIdleCallback || setTimeout)(load, { timeout: 2000 }); }, 3000); }
    if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
  })();
