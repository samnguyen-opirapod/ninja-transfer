
(function () {
  /* Welcome-series upload hero embeds this PDP via ?view=welcome-embed. The 3-card
     BMS list is redundant clutter at the bottom of that upload box (Aidan, 2026-07-22),
     so skip it in the embed view ONLY — the live PDP keeps the cards untouched. */
  if (/[?&]view=welcome-embed\b/.test(location.search)) return;

  /* Gate: only on the dtf-transfers product. */
  var handle = (location.pathname.split('/products/')[1] || '').split(/[\/?#]/)[0];
  var GANG = handle === 'build-your-own-gang-sheet' || handle === 'uv-dtf-gang-sheet-builder' || handle === 'premium-dtf-gang-sheets' || handle === 'uv-dtf-gang-sheets';
  /* Ported non-dtf products: same card UI, but the copy is read live from each
     product's own desktop pipe row (hidden on mobile by theme.css) — either
     .min-quantity-block ("10 Minimum | Ships Separately In N Business Days |
     X Art Requirements"; puff/glitter/spangle) or .buyMoreSave ("Buy More &
     Save Up To N% | Free Shipping in 2-3 Business Days | 100 Minimum";
     stickers/magnets/keychains/floor & wall graphics/window clings) — so
     per-product percentages, day counts and link labels carry over. */
  var PUFF = handle === '3d-puff-transfers' || handle === '3d-glitter-puff-transfers' || handle === 'spangle-transfers' ||
             handle === 'vinyl-stickers' || handle === 'truck-stickers' || handle === 'bumper-stickers' ||
             handle === 'outdoor-floor-graphics' || handle === 'low-tac-wall-graphics' || handle === 'indoor-floor-graphics' ||
             handle === 'window-clings' || handle === 'custom-soft-vinyl-keychains' || handle === 'custom-magnets';
  if (handle !== 'dtf-transfers' && handle !== 'uv-dtf-stickers-decals-by-size' && !GANG && !PUFF) return;

  /* Mark the page immediately so the CSS rule above can hide the legacy
     `.nt-bms-v2-wrap` horizontal row on mobile (no FOUC of the old row
     before injection). Scoped to the html element so the rule's selector
     `html[data-nt-bms-redux-active] .nt-bms-v2-wrap` matches. */
  document.documentElement.setAttribute('data-nt-bms-redux-active', '1');

  var mobileQuery = window.matchMedia ? window.matchMedia('(max-width: 1279px)') : null;

  function isMobile() {
    return mobileQuery ? mobileQuery.matches : window.innerWidth < 1280;
  }

  /* SVG glyphs — Lucide-style strokes, currentColor so the parent .nt-bms-redux__icon paints them. */
  var ICON_TAG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M20.59 13.41 13.42 20.6a2 2 0 0 1-2.83 0L3 13V4h9l8.59 8.59a2 2 0 0 1 0 2.82Z"/>' +
      '<circle cx="7.5" cy="7.5" r="1.5"/>' +
    '</svg>';
  var ICON_BOX =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>' +
      '<path d="m3.27 6.96 8.73 5.05 8.73-5.05"/>' +
      '<path d="M12 22V12"/>' +
    '</svg>';
  var ICON_DOLLAR =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="9"/>' +
      '<path d="M12 6v12"/>' +
      '<path d="M15.5 9.5a2.6 2.6 0 0 0-2.5-2h-2A2.5 2.5 0 0 0 8.5 10c0 1.4 1.1 2.5 2.5 2.5h2a2.5 2.5 0 1 1 0 5h-2A2.6 2.6 0 0 1 8.5 15.5"/>' +
    '</svg>';
  var ICON_DOC =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/>' +
      '<path d="M15 2v5h5"/>' +
      '<path d="M9 13h6"/>' +
      '<path d="M9 17h6"/>' +
    '</svg>';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function cleanTxt(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  /* .min-quantity-block source (puff/glitter/spangle): each .block is
     "<strong>Title </strong>caption"; the art-requirements block (anchor with
     data-tnode) becomes a tappable card forwarding to the original anchor. */
  function minqSegs() {
    var minq = document.querySelector('.min-quantity-block');
    if (!minq) return null;
    var blocks = minq.querySelectorAll('.block');
    if (blocks.length < 2) return null;
    var icons = [ICON_TAG, ICON_BOX, ICON_DOC];
    var segs = [];
    for (var i = 0; i < blocks.length && i < 3; i++) {
      var b = blocks[i];
      var strong = b.querySelector('strong');
      var title = strong ? cleanTxt(strong.textContent) : '';
      var isLink = !!b.querySelector('a[data-tnode]');
      var sub;
      if (isLink) {
        sub = 'Tap To View The Specs';
      } else {
        var full = cleanTxt(b.textContent);
        sub = title ? cleanTxt(full.replace(title, '')) : full;
      }
      if (!title && !sub) continue;
      segs.push({ title: title, sub: sub, icon: icons[i], link: isLink, cls: '' });
    }
    return segs.length ? segs : null;
  }
  /* .buyMoreSave source (stickers / magnets / keychains / floor & wall
     graphics / window clings): "Buy More & Save Up To N%" (tapping opens the
     price-calculator popup via the theme's delegated .openPriceCalculator
     class) | "Free Shipping in 2-3 Business Days" (inside the placeholder —
     its hidden .delivery-block countdown template is excluded) |
     "100 Minimum Quantity Per Design". */
  function bmsSegs() {
    var bms = document.querySelector('.product-text .buyMoreSave');
    if (!bms) return null;
    var segs = [];
    var t = bms.querySelector('.buyMoreSave__title');
    if (t) segs.push({ title: cleanTxt(t.textContent), sub: 'Tap To See Price Tiers', icon: ICON_TAG, link: false, cls: ' openPriceCalculator' });
    var ph = bms.querySelector('fastest-deliver-placeholder');
    if (ph) {
      var c = ph.cloneNode(true);
      var db = c.querySelector('.delivery-block');
      if (db && db.parentNode) db.parentNode.removeChild(db);
      var st = c.querySelector('strong');
      var title2 = st ? cleanTxt(st.textContent) : '';
      if (st && st.parentNode) st.parentNode.removeChild(st);
      var sub2 = cleanTxt(c.textContent);
      if (title2 || sub2) segs.push({ title: title2 || 'Fast Delivery', sub: sub2, icon: ICON_BOX, link: false, cls: '' });
    }
    var nm = bms.querySelector('.buyMoreSave__noMinimum');
    if (nm) {
      var s2 = nm.querySelector('strong');
      var ttl = s2 ? cleanTxt(s2.textContent) : '';
      var full2 = cleanTxt(nm.textContent);
      segs.push({ title: ttl || full2, sub: ttl ? cleanTxt(full2.replace(ttl, '')) : '', icon: ICON_DOLLAR, link: false, cls: '' });
    }
    return segs.length >= 2 ? segs : null;
  }
  function buildMinqHTML() {
    /* Returns null until the source pipe row is in the DOM (observer retries). */
    var segs = minqSegs() || bmsSegs();
    if (!segs) return null;
    var html = '';
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      var tappable = s.link || s.cls;
      html +=
        '<div class="nt-bms-redux__card' + s.cls + '"' + (s.link ? ' data-nt-minq-link' : '') + (tappable ? ' style="cursor:pointer;"' : '') + '>' +
          '<div class="nt-bms-redux__icon">' + s.icon + '</div>' +
          '<div class="nt-bms-redux__text">' +
            '<div class="nt-bms-redux__title">' + esc(s.title) + '</div>' +
            '<div class="nt-bms-redux__sub">' + esc(s.sub) + '</div>' +
          '</div>' +
        '</div>';
    }
    return html || null;
  }

  /* "X Art Requirements" anchor repair (min-quantity products): the pipe-row
     anchor points its data-tnode at a popup/scroll target node — on spangle
     that node (.spangle_requirement) doesn't exist anywhere in the page, so
     the link is dead. When the tnode target is MISSING but the page has an
     on-page "… Artwork Requirements" section, route the click (desktop link
     AND the mobile card, which forwards here) to a smooth scroll onto that
     section. Products whose tnode target exists (puff/glitter → the
     "3D Puff Transfers 101" block) keep their native behavior untouched. */
  function findArtworkSection() {
    var heads = document.querySelectorAll('h1, h2, h3');
    for (var i = 0; i < heads.length; i++) {
      if (/artwork requirements/i.test(heads[i].textContent || '')) {
        return heads[i].closest('.shopify-section') || heads[i];
      }
    }
    return null;
  }
  /* rAF scroll animation using plain scrollTo(x, y) steps — the options-object
     form ({behavior:'smooth'}) is silently swallowed on these pages (verified:
     instant scrollTo moves, smooth doesn't), so we ease it ourselves. A
     watchdog snaps straight to the target if the animation can't progress
     (rAF is paused on hidden/occluded pages, reduced-motion overrides, etc.)
     so the anchor jump always lands. */
  function scrollToY(targetY) {
    var startY = window.pageYOffset || 0;
    var dist = targetY - startY;
    if (Math.abs(dist) < 2) return;
    var dur = Math.min(900, Math.max(350, Math.abs(dist) * 0.22));
    var done = false;
    var t0 = null;
    function stepFrame(ts) {
      if (done) return;
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      window.scrollTo(0, Math.round(startY + dist * ease));
      if (p < 1) requestAnimationFrame(stepFrame);
      else done = true;
    }
    requestAnimationFrame(stepFrame);
    setTimeout(function () {
      if (done) return;
      var travelled = Math.abs((window.pageYOffset || 0) - startY);
      if (travelled < Math.abs(dist) * 0.5) {
        done = true;
        window.scrollTo(0, Math.round(targetY));
      }
    }, 450);
  }
  function wireMinqAnchor() {
    var a = document.querySelector('.min-quantity-block a[data-tnode]');
    if (!a || a.__ntMinqWired) return;
    var tnode = a.getAttribute('data-tnode');
    var target = null;
    try { target = tnode ? document.querySelector(tnode) : null; } catch (e) {}
    if (target) return; /* native tnode behavior works — leave it alone */
    var section = findArtworkSection();
    if (!section) return;
    a.__ntMinqWired = true;
    a.addEventListener('click', function (e) {
      /* Stop the theme's delegated data-tnode handler (document-level) from
         also running on a target it can't find. */
      e.preventDefault();
      e.stopPropagation();
      /* 80px clears the collapsed sticky header. */
      scrollToY(section.getBoundingClientRect().top + (window.pageYOffset || 0) - 80);
    });
  }

  function buildHTML() {
    if (PUFF) return buildMinqHTML();
    return (
      /* openPriceCalculator: the theme's document-delegated click handler
         (bySizeNew.liquid) opens the price-tier calculator popup — same
         wiring the sticker-family cards get from bmsSegs(). Without it this
         card was a dead tap (Justin, 2026-06-11, reported on uv by-size). */
      '<div class="nt-bms-redux__card openPriceCalculator" style="cursor:pointer;">' +
        '<div class="nt-bms-redux__icon">' + ICON_TAG + '</div>' +
        '<div class="nt-bms-redux__text">' +
          '<div class="nt-bms-redux__title">Save Up to 50% off</div>' +
          '<div class="nt-bms-redux__sub">Buy More And Save</div>' +
        '</div>' +
      '</div>' +
      '<div class="nt-bms-redux__card">' +
        '<div class="nt-bms-redux__icon">' + ICON_BOX + '</div>' +
        '<div class="nt-bms-redux__text">' +
          '<div class="nt-bms-redux__title">Order in <span data-nt-bms-time>Today</span></div>' +
          '<div class="nt-bms-redux__sub">For Fastest Delivery <span data-nt-bms-date></span></div>' +
        '</div>' +
      '</div>' +
      '<div class="nt-bms-redux__card">' +
        '<div class="nt-bms-redux__icon">' + ICON_DOLLAR + '</div>' +
        '<div class="nt-bms-redux__text">' +
          '<div class="nt-bms-redux__title">No Minimums, Setup or Art Fees</div>' +
          '<div class="nt-bms-redux__sub">The Ninja Guarantee</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* Mirror countdown + arrival date from existing page elements (the
     existing horizontal info row already shows "Xh Ym" and "arrives Mon. D"). */
  var rTime = /(\d{1,2}h\s*\d{1,2}m(?:\s*\d{1,2}s)?)/;
  var rDate = /(arrives|delivery|deliver|by)\s+([A-Za-z]{3,9}\.?\s*\d{1,2})/i;
  function syncCountdown(wrap) {
    if (!wrap) return;
    var timeEl = wrap.querySelector('[data-nt-bms-time]');
    var dateEl = wrap.querySelector('[data-nt-bms-date]');
    if (!timeEl && !dateEl) return;
    var nodes = document.body.querySelectorAll('span, small, time, em, strong, b, p');
    var foundTime = null, foundDate = null;
    for (var i = 0; i < nodes.length && (!foundTime || !foundDate); i++) {
      var n = nodes[i];
      if (wrap.contains(n)) continue;
      var t = (n.textContent || '').trim();
      if (!t || t.length > 80) continue;
      if (!foundTime) { var m = t.match(rTime); if (m) foundTime = m[1].replace(/\s+/g, ' '); }
      if (!foundDate) { var m2 = t.match(rDate); if (m2) foundDate = m2[2]; }
    }
    /* TBT 2026-11-16: 1 s ticker; write only when the text changed, in place
       (window.__ntPatchText, snippets/countdown.liquid). An identical rewrite
       restyled the whole page on BYO phone (:has() rules). */
    if (foundTime && timeEl) putText(timeEl, foundTime);
    if (foundDate && dateEl) putText(dateEl, foundDate);
  }
  function putText(el, s) {
    if (window.__ntPatchText) window.__ntPatchText(el, s);
    else if (el.textContent !== s) el.textContent = s;
  }

  function tryInsert() {
    /* Defensive: don't double-render. */
    if (document.querySelector('.nt-bms-v3') || document.querySelector('.nt-bms-redux')) return null;
    /* dtf-transfers: under the upload box. Gang sheet: under the
       "Finance with Buy Now Pay Later options" block — but ONLY when that
       block is actually visible. On uv-dtf-gang-sheets the finance block
       lives inside a hidden `.step__2` step container, so anchoring to it
       would make this card inherit display:none and never appear. When the
       finance block isn't visible, fall back to the (always-visible) upload
       host so the card still renders. */
    var host;
    if (GANG) {
      var fin = document.querySelector('.grt-payment-terms-extra-block');
      host = (fin && fin.offsetParent !== null)
        ? fin
        : (document.querySelector('.dtfut__upload-host') || fin);
    } else {
      host = document.querySelector('.dtfut__upload-host');
    }
    if (!host || !host.parentNode) return null;

    var inner = buildHTML();
    /* min-quantity products: the source pipe row may not be parsed yet —
       return null so the caller's observer retries. */
    if (!inner) return null;

    var wrap = document.createElement('div');
    wrap.className = 'nt-bms-redux';
    wrap.innerHTML = inner;
    if (host.nextSibling) host.parentNode.insertBefore(wrap, host.nextSibling);
    else host.parentNode.appendChild(wrap);

    if (PUFF) {
      /* Forward the art-requirements card tap to the original (display:none)
         .min-quantity-block anchor — .click() fires its delegated popup
         handler regardless of visibility, so the same specs popup opens. */
      var artCard = wrap.querySelector('[data-nt-minq-link]');
      if (artCard) {
        artCard.addEventListener('click', function () {
          var orig = document.querySelector('.min-quantity-block a[data-tnode]');
          if (orig) orig.click();
        });
      }
    }

    syncCountdown(wrap);
    return wrap;
  }

  var syncTimer = null;
  function startSyncTicker() {
    if (syncTimer) return;
    syncTimer = setInterval(function () {
      var w = document.querySelector('.nt-bms-redux');
      if (!w) { clearInterval(syncTimer); syncTimer = null; return; }
      syncCountdown(w);
    }, 1000);
  }

  function kick() {
    if (!isMobile()) return;
    /* Puff cards are static (no countdown spans) — no ticker needed. */
    if (tryInsert()) { if (!PUFF) startSyncTicker(); return; }

    /* Watch a TARGETED ancestor (not body) so we don't fight the 5s body-observer
       auto-disconnect added in dtf-upload-tabs.js. */
    var anchor =
      document.querySelector('.dtfut__panel.is-active') ||
      document.querySelector('upload-controls') ||
      document.querySelector('main') ||
      document.body;
    if (!anchor || typeof MutationObserver === 'undefined') return;

    var attempts = 0;
    var obs = new MutationObserver(function () {
      attempts++;
      if (tryInsert()) { if (!PUFF) startSyncTicker(); obs.disconnect(); return; }
      if (attempts > 80) obs.disconnect();
    });
    obs.observe(anchor, { childList: true, subtree: true });
    /* Hard backstop: stop watching after 12s either way. */
    setTimeout(function () { try { obs.disconnect(); } catch (e) {} }, 12000);
  }

  /* Run after DOM is parseable. The anchor repair runs at ALL viewports
     (the desktop pipe-row link needs it too) — kick() itself is mobile-only. */
  function boot() {
    if (PUFF) wireMinqAnchor();
    kick();
  }
  if (document.readyState === 'loading') {
    /* PERF (lab B5, GANG-TBT-3): its own task after DOMContentLoaded, not part of the one long DCL task. */
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  } else {
    boot();
  }

  /* Handle desktop→mobile resize (no re-run on the reverse — once injected
     we just hide via CSS via the media query). */
  if (mobileQuery) {
    var onViewportChange = function (event) {
      if (event.matches && !document.querySelector('.nt-bms-redux')) kick();
    };
    if (typeof mobileQuery.addEventListener === 'function') {
      mobileQuery.addEventListener('change', onViewportChange);
    } else if (typeof mobileQuery.addListener === 'function') {
      mobileQuery.addListener(onViewportChange);
    }
  }

  var resizeT = null;
  window.addEventListener('resize', function () {
    if (resizeT) return;
    resizeT = setTimeout(function () {
      resizeT = null;
      if (!document.querySelector('.nt-bms-redux') && isMobile()) kick();
    }, 250);
  }, { passive: true });
})();
