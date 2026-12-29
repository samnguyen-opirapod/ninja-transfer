
  (function () {
    if (window.__dspInit) return;
    window.__dspInit = true;
    var CSS_URL = "\/\/ninjatransfers.com\/cdn\/shop\/t\/1064\/assets\/studio-v2.css?auto=format,compress&v=80801511997141284031797355229";
    var JS_URL = "\/\/ninjatransfers.com\/cdn\/shop\/t\/1064\/assets\/studio-v2.js?auto=format,compress&v=97026895118424263351797546418";
    window.__dspJsUrl = JS_URL; /* By Size v5 #101: lets Add to Cart load the bundle for its headless text render (window.__dspTextLayer) */
    /* Patterns OFF where a pattern can't print as drawn (Justin 11-23/11-24): 3D Puff and 3D Glitter Puff (product type
       'puff transfers', templates puff-by-size-v4 / puff-glitter) print ONE solid colour, and Spangle (type 'spangles')
       maps the art onto its limited sequin palette — either way the pattern would be lost.
       Off here = the studio never shows Patterns, and no _Pattern cart line can be written (the hook below and
       __dspPatternFor both stand down). Add another single-colour product type to this rule if one appears. */var PATTERNS_OK = false !== true;
    /* Patterns from the FULL Design Studio (Owen 11-24): its Use Design reloads a product with
       ?file=<design-studio-….png>&_design_studio=Yes&pattern=<names> (studio output.js). The by-size intake reads
       ?file= but not ?pattern=, so it is read HERE: remembered per design file (sessionStorage, keyed by the file's
       name, so a reload keeps it) and the param is dropped from the address bar. The cart hook below then puts
       _Pattern on that design's line, merged with any pattern a later Add Text adds. */
    var STUDIO_PAT_KEY = 'dspStudioPatterns';
    function fileBase(u) { try { return decodeURIComponent(String(u || '').split('?')[0].split('#')[0].split('/').pop() || ''); } catch (e) { return ''; } }
    function studioPatMap() { try { return JSON.parse(sessionStorage.getItem(STUDIO_PAT_KEY) || '{}') || {}; } catch (e) { return {}; } }
    (function readStudioHandoff() {
      try {
        var q = new URLSearchParams(window.location.search);
        var names = q.get('pattern'), f = fileBase(q.get('file'));
        if (!q.has('pattern')) return;
        if (names && f && q.get('_design_studio') === 'Yes') {
          var m = studioPatMap(); m[f] = String(names).slice(0, 300);
          try { sessionStorage.setItem(STUDIO_PAT_KEY, JSON.stringify(m)); } catch (e) { /* private mode: no line after a reload */ }
          window.__dspStudioPatterns = m;
        }
        q.delete('pattern');
        var rest = q.toString();
        history.replaceState(history.state, '', window.location.pathname + (rest ? '?' + rest : '') + window.location.hash);
      } catch (e) { /* no hand-off */ }
    })();
    /* Pre-Made designs from the full Design Studio (Owen 12-04): same hand-off, &premade=<names> → "_Ready to Press: Yes"
       on that design's line (every product, not gated like Patterns). Remembered per design file like the patterns. */
    var STUDIO_PRE_KEY = 'dspStudioPremade';
    function studioPreMap() { try { return JSON.parse(sessionStorage.getItem(STUDIO_PRE_KEY) || '{}') || {}; } catch (e) { return {}; } }
    (function readStudioPremade() {
      try {
        var q = new URLSearchParams(window.location.search);
        if (!q.has('premade')) return;
        var names = q.get('premade'), f = fileBase(q.get('file'));
        if (names && f && q.get('_design_studio') === 'Yes') {
          var m = studioPreMap(); m[f] = String(names).slice(0, 300);
          try { sessionStorage.setItem(STUDIO_PRE_KEY, JSON.stringify(m)); } catch (e) { /* private mode: no line after a reload */ }
          window.__dspStudioPremade = m;
        }
        q.delete('premade');
        var rest = q.toString();
        history.replaceState(history.state, '', window.location.pathname + (rest ? '?' + rest : '') + window.location.hash);
      } catch (e) { /* no hand-off */ }
    })();
    function studioPremadeFor(file) {
      var m = window.__dspStudioPremade || studioPreMap();
      var keys = [file.uploadName, file.s3Url, file.imgixUrl, file.originalUploadReference];
      for (var i = 0; i < keys.length; i++) { var k = fileBase(keys[i]); if (k && m[k]) return m[k]; }
      return '';
    }
    function studioPatternFor(file) {
      var m = window.__dspStudioPatterns || studioPatMap();
      var keys = [file.uploadName, file.s3Url, file.imgixUrl, file.originalUploadReference];
      for (var i = 0; i < keys.length; i++) { var k = fileBase(keys[i]); if (k && m[k]) return m[k]; }
      return '';
    }
    /* Cart line "_Pattern: <names>" (Justin 11-23). The Add Text chunks (nt-bgr-addtext.js on DTF By Size,
       bysize-v4-addtext.js on every other builder) store the studio's pattern names on the file's Add Text record
       (addText.pattern) at Use Design, and on file.ntPatternKept for a picture whose text was later baked in
       (ntTextBaked). No text / no pattern = no line. Installed here (always on the page) rather than in the lazy
       chunks, so a design restored after a reload still gets it. Read-then-assign is the chain nt-print-ready.js keeps
       (newest last).
       RE-INSTALLED on window load and at every Add Text Use Design: some family seams REPLACE the hook instead of
       chaining it (sticker-v4.js, spangle-v4.js, guv2-card.js, gang-sheet-v4-card), and they load after this inline
       script, so a hook installed only here never ran on stickers, magnets, keychains, large stickers, spangle or
       gang sheets. Each install wraps whatever the hook is now; the wrapper is idempotent, so a stack of them is
       harmless. */
    function installPatternProps() {
      var prevItemProps = window.__bsv4ItemProps;
      window.__bsv4ItemProps = function (file) {
        var p = (typeof prevItemProps === 'function' && prevItemProps.apply(this, arguments)) || {};
        if (file && typeof file === 'object') {
          var a = file.addText, v = '';
          if (!PATTERNS_OK) v = ''; /* single-colour product: never a _Pattern line */
          else if (a && a.pattern) v = String(a.pattern);
          else if (!a && file.ntTextBaked && file.ntPatternKept) v = String(file.ntPatternKept);
          /* a design made in the full Design Studio carries its patterns in the picture itself (see readStudioHandoff) */
          if (PATTERNS_OK && file.isDesignStudio === 'Yes') v = mergeNames(studioPatternFor(file), v);
          if (v) p['_Pattern'] = v;
          else if (p['_Pattern']) delete p['_Pattern'];
          /* Pre-Made designs used in the full studio (see readStudioPremade) */
          var pre = file.isDesignStudio === 'Yes' ? studioPremadeFor(file) : '';
          /* Owen 12-04: the library's premade tag only (no design name). Same contract as the by-size pages:
             no cart Super Resolution offer on RTP lines; the "with AI Edit" twin is mutually exclusive. */
          if (pre) {
            p['_Ready to Press'] = 'Yes';
            delete p['_Ready to Press with AI Edit'];
          }
        }
        return p;
      };
    }
    installPatternProps();
    window.addEventListener('load', installPatternProps);
    /* The pattern names for the cart line, ONE helper for every Add Text Use Design (nt-bgr-addtext.js v4 + v5 paths,
       bysize-v4-addtext.js). res = the studio's Use Design result; prior = the file's Add Text record the session
       opened on (null = a fresh session). Names already baked into the picture by an earlier session
       (file.ntTextBaked) stay on the line: they are merged with this session's names, unique, first-seen order.
       Sets file.ntPatternKept and returns the merged names ('' = none) for the Add Text record (addText.pattern). */
    function patternNames(res) {
      try {
        if (!res || !(res.textCount > 0)) return '';
        if (res.patterns && res.patterns.value) return String(res.patterns.value);
        if (res.textObjects && window.NinjaStudio && typeof window.NinjaStudio.patternLine === 'function') return String(window.NinjaStudio.patternLine(res.textObjects) || '');
      } catch (e) { /* no names = no line */ }
      return '';
    }
    function mergeNames() {
      var out = [], seen = {};
      Array.prototype.forEach.call(arguments, function (v) {
        String(v || '').split(',').forEach(function (n) {
          n = n.trim();
          var k = n.toLowerCase();
          if (n && !seen[k]) { seen[k] = 1; out.push(n); }
        });
      });
      return out.join(', ');
    }
    window.__dspPatternFor = function (file, res, prior) {
      installPatternProps(); /* on top of any family seam that replaced the hook since load (see installPatternProps) */
      if (!file || typeof file !== 'object') return '';
      if (!PATTERNS_OK) { file.ntPatternKept = null; file.ntPatternBase = null; return ''; } /* single-colour product */
      /* a fresh session starts from what is baked into the picture; a re-edit keeps the base its session started on */
      if (!prior) file.ntPatternBase = file.ntTextBaked && file.ntPatternKept || null;
      var v = mergeNames(file.ntPatternBase, patternNames(res));
      file.ntPatternKept = v || null;
      return v;
    };
    var mounted = false;
    var mountedMode = '';
    var mountedBase = '';
    var inst = null;
    var loading = false;
    var pendingMode = '';
    var pendingBase = null; /* { url, name, pxW } — the upload the studio opens on (text-mode takeover) */
    var pendingOnUse = null; /* per-open Use Design handler; null = the default product reload */
    var pendingExtra = {}; /* By Size v5 Add Text: { textObjects, returnTextLayer, returnTextObjects } (opt-in studio options) */
    function dlg() { return document.getElementById('dsp-dialog'); }
    function loadAssets(cb) {
      if (window.NinjaStudio && window.NinjaStudio.mount) return cb();
      if (loading) return;
      loading = true;
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = CSS_URL;
      document.head.appendChild(l);
      var s = document.createElement('script');
      s.src = JS_URL;
      s.async = true;
      s.onload = cb;
      document.head.appendChild(s);
    }
    function close() {
      var d = dlg();
      if (d && d.open) d.close();
    }
    function mountStudio() {
      var mode = pendingMode;
      var baseKey = pendingBase ? String(pendingBase.url || '') : '';
      /* By Size v5: saved text layers / the text-only layer request are part of what the studio boots with */
      if (pendingExtra.textObjects || pendingExtra.returnTextLayer || pendingExtra.returnTextObjects) baseKey += '|' + JSON.stringify([pendingExtra.textObjects || null, !!pendingExtra.returnTextLayer, !!pendingExtra.returnTextObjects]);
      /* One My Designs entry per Add Text (Justin 11-23 "it saved to my previous designs twice"): in a takeover the
         opener applies the result to its own file record and saves THAT (saveFileToUser; on v5 the cart art via
         nt-design-sync.js). The studio's own saveData of its flat design-studio-<ts>.png export was the second row,
         so a takeover mounts without the customer id (the text-only studio has no Save / My Designs pane to lose). */
      var takeover = mode === 'text' && !!pendingOnUse;
      if (takeover) baseKey += '|takeover';
      /* Patterns: the Add Text takeover (writes the line itself) AND the full studio (Owen 11-24) — its Use Design
         reload carries &pattern=, read by readStudioHandoff above. Off on single-colour products and gang sheets. */
      var patterns = PATTERNS_OK && (mode !== 'text' || !!pendingOnUse);
      if (patterns) baseKey += '|patterns';
      if (mounted && mountedMode === mode && mountedBase === baseKey) return; /* same mode + same upload: the canvas is kept as-is (re-entry) */
      if (mounted && inst && inst.destroy) { /* mode or upload changed between opens: remount */
        /* Owen 9-21: Add Text and Design Studio are TWO sessions — the next one must always get a bare host, even
           if the old instance's teardown fails (a destroy() bug once threw here and left the Design Studio door dead
           after an Add Text session). Tear down best-effort, then sweep whatever the old session left behind. */
        try { inst.destroy(); } catch (e) { try { console.warn('[dsp] previous studio session did not tear down cleanly', e); } catch (_) { /* no console */ } }
        var hostEl = document.getElementById('dsp-host');
        if (hostEl) { Array.prototype.slice.call(hostEl.querySelectorAll('.nsv2')).forEach(function (n) { n.remove(); }); hostEl.classList.remove('nsv2-host'); }
      }
      inst = null;
      mounted = true;
      mountedMode = mode;
      mountedBase = baseKey;
      inst = window.NinjaStudio.mount(document.getElementById('dsp-host'), {
        surface: 'popup', // Labs usage tracking: which host opened the studio
        mode: mode || undefined, /* limited-purpose studio (validated by the bundle); undefined = full */
        baseImage: pendingBase || undefined, /* the upload placed inert on the board at open */
        /* By Size v5 Add Text (opt-in, absent elsewhere): reopen with the saved text layers; hand back the text alone */
        textObjects: pendingExtra.textObjects || undefined,
        returnTextLayer: pendingExtra.returnTextLayer === true || undefined,
        returnTextObjects: pendingExtra.returnTextObjects === true || undefined, /* studio hands the text layers back only when asked */
        /* Ninja AI background remover (US only): Wil's shared client, loaded by the studio on demand. UK hosts pass nothing (off). */
        storage: { ninjaAiClient: "\/\/ninjatransfers.com\/cdn\/shop\/t\/1064\/assets\/nt-bgr-client.js?auto=format,compress&v=158821756018256436401797019560", ndlCatsUrl: "\/collections\/all?view=ndl-cats", rtpDirect: true, rtplEmbed: "\/\/ninjatransfers.com\/cdn\/shop\/t\/1064\/assets\/rtpl-embed.js?auto=format,compress&v=71184566198408388391797373027" }, /* Pre-Made: live library list + direct bucket fallback; Design Library layout from the library's own data (Owen 12-15) */
        frames: true, /* Frames (frames/masks) — opt-in, US only (UK hosts pass nothing = off) */
        swapErase: true, /* Swap Colors + Eraser popups — opt-in, US only (UK hosts pass nothing = off) */
        recolor2Url: "\/\/ninjatransfers.com\/cdn\/shop\/t\/1064\/assets\/nt-recolor2.js?auto=format,compress&v=65895776733695739481797443435", /* the v5 color engine those popups run on */
        patterns: patterns || undefined, /* Patterns (Justin 11-23; full studio Owen 11-24) — see mountStudio; UK hosts pass nothing = off */
        customerId: takeover ? undefined : null, /* takeover: the opener saves the result (see mountStudio) */
        customerEmail: null,
        onHome: close, /* the studio's Exit chip closes the popup */
        onUseDesign: function (result) {
          if (pendingOnUse) return pendingOnUse(result); /* takeover: the opener applies it to its own file record */
          /* same v0 handoff the standalone page uses — reload THIS product
             with the design attached; intakeFromUrls picks it up at boot */
          window.location.href = window.location.pathname + result.handoffQuery;
        },
        qr: {
          moduleUrl: "\/\/ninjatransfers.com\/cdn\/shop\/t\/1064\/assets\/ninja-qr-upload.js?auto=format,compress&v=172880546915821525931785182637",
          libUrl: 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js',
          pageUrl: 'https://ninjatransfers.com/pages/phone-upload',
        },
      });
    }
    function openPopup(mode, base, onUse, extra) {
      var d = dlg();
      if (!d) return;
      /* The dialog is rendered inside the upload-box card, which by-size HIDES
         after an upload (hide_after_upload) — a <dialog> under a display:none
         ancestor never paints, even open (found 2026-09-20 on the Add Text
         takeover). Lift it to <body> once; it keeps its id, styles and host. */
      if (d.parentElement !== document.body) document.body.appendChild(d);
      pendingMode = mode || d.getAttribute('data-dsp-mode') || '';
      pendingBase = base || null;
      pendingOnUse = typeof onUse === 'function' ? onUse : null;
      pendingExtra = extra || {};
      d.showModal();
      loadAssets(mountStudio);
    }
    /* Programmatic door for other page code (by-size v4's Add Text takeover):
       window.__dspOpenStudio({ mode: 'text', baseImage: { url, name, pxW }, onUseDesign(result) })
       — result = { url, imgixUrl, fileName, crc, baseUrl, textCount }. __dspClose() shuts the dialog. */
    window.__dspOpenStudio = function (o) { o = o || {}; openPopup(o.mode || '', o.baseImage || null, o.onUseDesign || null, { textObjects: o.textObjects, returnTextLayer: o.returnTextLayer, returnTextObjects: o.returnTextObjects }); return true; };
    window.__dspClose = close;
    /* The v4 uploader's "Design Studio" tab used to open the LEGACY v0
       editor inline (Owen 9-09 "still pulling the old studio"). Capture-phase
       intercept: the tab now opens THIS popup, and the legacy handler never
       fires. bsv4 code untouched — remove this listener to restore v0. */
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-bsv4-source="studio"]');
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      openPopup(t.getAttribute('data-studio-mode') || '');
    }, true);
    document.addEventListener('DOMContentLoaded', function () {
      var d = dlg();
      /* Esc must NOT nuke a design in progress — the studio owns Escape
         (deselect/close panes); exit is the studio's Exit chip. */
      if (d) d.addEventListener('cancel', function (e) { e.preventDefault(); });
    });
  })();
