
  (function () {
    if (window.__bsv4AiLazyWired) return;
    window.__bsv4AiLazyWired = true;
    // Swap the inert <template> into the panel, once (speed review 11-11). Synchronous, so
    // every caller below (and the add-another popup via __bsv4AiActivate) finds the markup
    // right after calling it. ai-chat-sandbox.js attaches the new .ai-chat through its own
    // MutationObserver for injected panels.
    function build() {
      var panel = document.querySelector('[data-bsv4-ai]');
      if (!panel) return null;
      var tpl = panel.querySelector('template[data-bsv4-ai-tpl]');
      if (tpl && tpl.parentNode) {
        var frag = document.importNode(tpl.content, true);
        // The native generator's dialog is driven, never shown, in this panel (ai-create.css hides
        // it): its 10 images load only if it ever becomes visible, so they never compete with the
        // panel's own stylesheet on a slow phone.
        var imgs = frag.querySelectorAll('#generative-ai-dialog img, .generative-ai-area img');
        for (var i = 0; i < imgs.length; i++) imgs[i].setAttribute('loading', 'lazy');
        tpl.parentNode.replaceChild(frag, tpl);
      }
      chatCss(panel);
      unwarm();
      return panel;
    }
    // The chat look (assets/ai-chat-chat.css, shared with every Create with AI surface, 12-03).
    // Fetched with the panel build (idle prebuild / warm), so it is in before the popup opens;
    // placed BEFORE ai-create.css, the order the look had when it lived in bysize-v4.css.
    function chatCss(panel) {
      var href = panel.getAttribute('data-bsv4-ai-chatcss');
      if (!href || document.querySelector('link[href="' + href + '"]')) return;
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      var before = document.querySelector('link[href*="ai-create"]');
      if (before && before.parentNode) before.parentNode.insertBefore(l, before);
      else document.head.appendChild(l);
    }
    window.__bsv4AiBuild = build;
    function inject() {
      var panel = build();
      if (!panel) return;
      // base sheet + the v2 look sheet (2026-09-08), in that order. The panel is
      // revealed (.ai-chat--ready) once both are in — or after 3s regardless.
      var chat = panel.querySelector('.ai-chat');
      var pending = 0;
      var links = [];
      // Both sheets are fetched with media=print (inert) and flipped to media=all
      // TOGETHER once both are in — the base sheet used to apply a few hundred ms
      // before the v2 sheet and paint the host chrome pink (Justin 2026-09-08
      // "a pink FOUC shows up for a second"). The whole panel (not just .ai-chat)
      // also sits at opacity 0 until then, so unstyled markup never shows either.
      var reveal = function () {
        if (chat) { chat.classList.add('ai-chat--ready'); chat.style.opacity = ''; }
        panel.style.opacity = '';
      };
      var revealed = false;
      var ready = function () {
        links.forEach(function (l) { if (l.hasAttribute('data-bsv4-ai-pending')) { l.media = 'all'; l.removeAttribute('data-bsv4-ai-pending'); } });
        if (revealed) return;
        // the panel is set in Inter (Google Fonts, display=swap): on a phone the system face
        // painted first and Inter swapped in smaller a beat later (Justin 2026-09-09 "text is
        // big then it gets small"). Fetch the faces the panel uses BEFORE revealing — capped at
        // 1.2s so a slow font can never hold the panel back.
        var go = function () { if (revealed) return; revealed = true; reveal(); };
        try {
          if (document.fonts && document.fonts.load) {
            Promise.all(['400', '500', '600', '700', '800'].map(function (w) { return document.fonts.load(w + ' 1em Inter'); }))
              .then(go, go);
            setTimeout(go, 1200);
          } else { go(); }
        } catch (_) { go(); }
      };
      var one = function () { if (--pending <= 0) ready(); };
      ['data-bsv4-ai-chatcss', 'data-bsv4-ai-css'].forEach(function (attr) {
        var css = panel.getAttribute(attr);
        if (!css) return;
        var l = document.querySelector('link[href="' + css + '"]');
        if (!l) {
          l = document.createElement('link');
          l.rel = 'stylesheet';
          l.media = 'print';
          l.setAttribute('data-bsv4-ai-pending', '');
          l.href = css;
          document.head.appendChild(l);
        }
        links.push(l);
        var loaded = false;
        try { loaded = !!l.sheet && !l.hasAttribute('data-bsv4-ai-pending'); } catch (_) { loaded = true; }
        if (loaded) return;
        pending++;
        l.addEventListener('load', one, { once: true });
        l.addEventListener('error', one, { once: true });
      });
      if (pending === 0) ready(); else setTimeout(ready, 3000);
      var js = panel.getAttribute('data-bsv4-ai-js');
      if (js && !document.querySelector('script[src="' + js + '"]')) {
        var s = document.createElement('script');
        s.src = js;
        s.onload = function () { setTimeout(focusPrompt, 50); };
        document.head.appendChild(s);
      }
      // (The old lazy NB-edit.js injection was removed 2026-07-10:
      // the BUNDLE now defines window.nbEditRequest at boot from the
      // rotatable metafield key — uploader.js installAiHandoffShims — so the
      // hardcoded-key file no longer loads on this surface.)
    }
    // Auto-focus the prompt when the Create-with-AI pill is chosen (Justin
    // 2026-09-08). The textarea is static Liquid, so it can take focus before
    // ai-chat-sandbox.js has even loaded; a short delay lets uploader.js un-hide
    // the panel first. Cursor-only (no scroll jump) — the card is already in view.
    function focusPrompt() {
      /* Owen 2026-12-08 "do not autofocus on input on mobile": on phones / touch the keyboard opens only when the shopper taps the box */
      if (window.matchMedia && window.matchMedia('(max-width: 749px), (hover: none) and (pointer: coarse)').matches) {
        // the popup then hands focus to its close button, and iPhone Safari rings it: let it go
        [0, 80, 400].forEach(function (ms) { setTimeout(function () { var a = document.activeElement; if (a && a.matches && a.matches('.bsv4-cta__pickdlg-close')) a.blur(); }, ms); });
        return;
      }
      var ta = document.querySelector('[data-bsv4-ai] textarea[data-ai-prompt]');
      if (!ta) return;
      var attempt = function (late) {
        var panel = ta.closest('[data-bsv4-ai]');
        if (panel && panel.hidden) return; // pill toggled away again
        if (document.activeElement === ta) return;
        // late retries never yank focus away from a field the user moved to
        var a = document.activeElement;
        if (late && a && a !== document.body && a.tagName !== 'BUTTON' && !(a.closest && a.closest('[data-bsv4-source]'))) return;
        try { ta.focus(); } catch (_) {}
      };
      attempt(false); // synchronous with the click (Safari/iOS need the gesture)
      [80, 400, 1500].forEach(function (ms) { setTimeout(function () { attempt(true); }, ms); });
      // Reclaim window: if something drops the focus to <body> within 2s of the
      // activation (late-booting scripts re-rendering around the box), take it back once.
      var until = Date.now() + 2000;
      var onBlur = function () {
        setTimeout(function () {
          if (Date.now() > until) { ta.removeEventListener('blur', onBlur); return; }
          if (document.activeElement === document.body || document.activeElement === null) attempt(true);
        }, 0);
      };
      ta.addEventListener('blur', onBlur);
      setTimeout(function () { ta.removeEventListener('blur', onBlur); }, 2100);
    }
    // Shared activation for the OTHER opener of this panel — the post-upload
    // "Create with AI" add-another popup (addmore-popups.js adopts the panel into
    // its <dialog>). It used to load only the base sheet and never reveal the
    // panel, so the popup opened blank / in the pre-v2 look (Justin 2026-09-10).
    // One routine, both paths: base + v2 sheets, reveal once both are in, focus.
    window.__bsv4AiActivate = function () { inject(); focusPrompt(); };
    // The uploader un-hides the panel by flipping its [hidden] attribute — focus the
    // moment that happens (a mutation callback runs inside the click's own task, so it
    // still counts as the user's gesture on iOS/Safari), independent of listener order.
    var aiPanelEl = document.querySelector('[data-bsv4-ai]');
    if (aiPanelEl && window.MutationObserver) {
      new MutationObserver(function () { if (!aiPanelEl.hidden) { build(); focusPrompt(); } })
        .observe(aiPanelEl, { attributes: true, attributeFilter: ['hidden'] });
    }
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-bsv4-source="ai"]')) { inject(); focusPrompt(); }
    });
    document.addEventListener('bsv4:source-changed', function (e) {
      if (e.detail && e.detail.source === 'ai') { inject(); focusPrompt(); }
      // The Design Studio's AI tools drive this panel's native generator form — have it ready.
      else if (e.detail && e.detail.source === 'studio') build();
    });
    // Warm (speed review 11-11): build the panel — and so start its images — the moment the
    // shopper reaches for an AI opener (hover / keyboard focus / touch), before the click.
    // Any OTHER Create-with-AI chat on the page (the Design Studio's) drives this panel's
    // hidden native generator form (#AISearchInput) through ai-chat-sandbox.js, so touching
    // one builds the panel too, ahead of its Generate.
    // Touch (INP 11-27): no warm on touchstart / touch pointerover / touch pointerdown. On a
    // phone the warm ran inside the tap itself (~70 ms, mostly forced style/layout), right
    // before the click, so it only added input delay. Phones get the idle prebuild below.
    function warm(e) {
      if (e.type === 'touchstart' || e.pointerType === 'touch') return;
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-bsv4-source="ai"], [data-bsv4-addlink="ai"]') || (t.closest('.ai-chat') && !t.closest('[data-bsv4-ai]'))) build();
    }
    var WARM_EVENTS = ['pointerover', 'focusin', 'touchstart', 'pointerdown', 'keydown'];
    function unwarm() {
      WARM_EVENTS.forEach(function (type) { document.removeEventListener(type, warm, { capture: true }); });
    }
    WARM_EVENTS.forEach(function (type) {
      document.addEventListener(type, warm, { capture: true, passive: true });
    });
    // Idle prebuild (INP 11-27): once the page has loaded, build the panel in idle time when an
    // AI opener is on the page, so the first tap on Create with AI finds it built. build() is
    // idempotent and a no-op once the <template> is swapped. The panel stays hidden; its
    // generator images are loading=lazy, so nothing extra downloads.
    function prebuild() {
      if (!document.querySelector('[data-bsv4-source="ai"], [data-bsv4-addlink="ai"]')) return;
      if (window.requestIdleCallback) window.requestIdleCallback(function () { build(); }, { timeout: 5000 });
      else setTimeout(build, 1500);
    }
    if (document.readyState === 'complete') prebuild();
    else window.addEventListener('load', prebuild, { once: true });
  })();
