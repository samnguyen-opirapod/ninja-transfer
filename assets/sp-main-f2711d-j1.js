
(function () {
  if (window.__bsv4CanUnlock) return;
  var DPI = 300, MAXPX = 8192;
  window.__bsv4FreeDims = function (value, axis, row, lim) {
    var v = parseFloat(value);
    if (!isFinite(v) || v <= 0) return null;
    var err = null, min = axis === 'w' ? lim.minW : lim.minH, max = axis === 'w' ? lim.maxW : lim.maxH;
    if (min && v < min) { v = min; err = min + '" minimum'; }
    if (lim.rule) {
      // No-limits product (tag-gated): the edited axis may grow only while the shorter
      // side stays <= shortMax and the area stays <= the top variant band.
      var r = lim.rule, other = axis === 'w' ? row.h : row.w, cap = Infinity;
      if (other > 0) cap = other <= r.shortMax ? r.areaMax / other : Math.min(r.shortMax, r.areaMax / other);
      if (v > cap) { v = Math.floor(cap * 100) / 100; err = other <= r.shortMax ? 'exceeds largest size (' + r.areaMax + ' sq in)' : r.shortMax + '" max on the shorter side'; }
    } else if (v > max) { v = max; err = max + '" max'; }
    v = parseFloat(v.toFixed(2));
    return axis === 'w' ? { w: v, h: row.h, err: err } : { w: row.w, h: v, err: err };
  };
  // Only where the stretch can be baked into the print file: raster imgix
  // order template, not ready-to-press, measured px, no family aspect override
  // (shaped stickers). Vectors ship the raw original — no lock for them.
  window.__bsv4CanUnlock = function (file) {
    if (!file || file.isReadyToPress === 'Yes' || !(file.pxW > 0) || !(file.pxH > 0)) return false;
    if (!/^\s*\[imgix\]/i.test((file.params && file.params.order) || '')) return false;
    if (typeof window.__bsv4AspectOverride === 'function') {
      try { var o = window.__bsv4AspectOverride(file); if (o && o.w > 0 && o.h > 0) return false; } catch (e) {}
    }
    return true;
  };
  function setDims(url, w, h) {
    var q = url.indexOf('?'), base = q < 0 ? url : url.slice(0, q);
    var kept = (q < 0 ? '' : url.slice(q + 1)).split('&').filter(function (kv) {
      return kv && !/^(?:w|h|fit|max-w|max-h)=/i.test(kv);
    });
    kept.push('fit=scale', 'w=' + w, 'h=' + h);
    return base + '?' + kept.join('&');
  }
  window.__bsv4Stretch = function (p, file, row) {
    if (row.mode === 'popular' || !(row.w > 0) || !(row.h > 0) || !(file.pxW > 0) || !(file.pxH > 0)) return;
    if (Math.abs(row.w / row.h / (file.pxW / file.pxH) - 1) < 0.005) return; // unlocked, still proportional
    var K = 'Upload (Vector Files Preferred)', up = p[K];
    if (typeof up !== 'string' || !/^https?:\/\/[^\/]*imgix\.net\//i.test(up)) return;
    // A bg-removed render MAY keep transparent margins around the subject
    // (imgix trims before removal) — or none, when the subject reaches the
    // edges. Scale the canvas by the MEASURED canvas/subject fraction of the
    // chosen render (measureFrac below) so the SUBJECT lands on W x H.
    // prePx/pxW is NOT that fraction (verified 2026-09-24: 1.37 vs a true 1.0).
    var fr = file.__bsv4StrFrac, m = /[?&]bg-remove=true/.test(up) && fr && fr.sig === chosenUrl(file);
    var w = row.w * DPI * (m ? fr.fx : 1), h = row.h * DPI * (m ? fr.fy : 1);
    var s = Math.min(1, MAXPX / w, MAXPX / h);
    w = Math.max(1, Math.round(w * s)); h = Math.max(1, Math.round(h * s));
    p[K] = setDims(up, w, h);
    if (typeof p._cartImg === 'string') p._cartImg = setDims(p._cartImg, Math.max(1, Math.round(150 * w / h)), 150);
    p._Stretched = row.w + ' x ' + row.h;
  };
  // Hero preview follows the stretch of the row the customer is on; stretched
  // -> the frame's img takes that row's W:H (aspect-ratio + object-fit:fill).
  // Re-applied on every store emit and on hero img loads (preview.js rebuilds
  // the figure).
  // The row the customer is ON (last clicked/typed in) drives every preview
  // surface; falls back to the active tab's last row (the engine's default).
  var activeRowId = null;
  function pickRow(st, file) {
    var tab = st.sizeTab === 'popular' ? 'popular' : 'custom';
    var rows = (file.rows || []).filter(function (r) { return (r.mode || 'custom') === tab && r.w > 0; });
    for (var i = 0; i < rows.length; i++) if (rows[i].id === activeRowId) return rows[i];
    return rows[rows.length - 1] || null;
  }
  function stretchedRow(st, file) {
    var row = pickRow(st, file);
    if (!row || !row.unlocked || row.mode === 'popular' || !(row.h > 0) || !window.__bsv4CanUnlock(file)) return null;
    return Math.abs(row.w / row.h / (file.pxW / file.pxH) - 1) < 0.005 ? null : row;
  }
  function chosenUrl(file) {
    return (file.bgRemove && file.bgrModel && file.bgrVersions && file.bgrVersions[file.bgrModel]) || '';
  }
  // Canvas/subject fraction of the chosen bg-removed render — the same render
  // the preview already shows (CDN-cached, no new imgix render), measured once
  // per render url and only for files with an unlocked row.
  function measureFrac(file) {
    var url = chosenUrl(file);
    if (!url || (file.__bsv4StrFrac && file.__bsv4StrFrac.sig === url) || file.__bsv4StrPending === url) return;
    file.__bsv4StrPending = url;
    var im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = function () {
      try {
        var k = Math.min(1, 800 / Math.max(im.naturalWidth, im.naturalHeight));
        var cw = Math.max(1, Math.round(im.naturalWidth * k)), ch = Math.max(1, Math.round(im.naturalHeight * k));
        var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        var cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, cw, ch);
        var d = cx.getImageData(0, 0, cw, ch).data, x0 = cw, y0 = ch, x1 = -1, y1 = -1;
        for (var y = 0; y < ch; y++) for (var x = 0; x < cw; x++) {
          if (d[(y * cw + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
        if (x1 >= x0 && y1 >= y0) file.__bsv4StrFrac = { sig: url, fx: cw / (x1 - x0 + 1), fy: ch / (y1 - y0 + 1) };
      } catch (e) { /* tainted/failed: stretch falls back to no margins */ }
      if (file.__bsv4StrPending === url) file.__bsv4StrPending = null;
    };
    im.onerror = function () { if (file.__bsv4StrPending === url) file.__bsv4StrPending = null; };
    im.src = url;
  }
  function paintPreview() {
    var api = window.__bsv4, st = api && api.getState && api.getState();
    if (!st) return;
    (st.files || []).forEach(function (f) {
      if ((f.rows || []).some(function (r) { return r.unlocked; })) measureFrac(f);
    });
    var files = st.files || [], file = null;
    for (var i = 0; i < files.length; i++) if (files[i].id === st.activeFileId) file = files[i];
    file = file || files[0];
    // Header spacer for size headers this snippet doesn't render (multi-upload
    // tiles: bsv4-modal's .bsv4-tile__cols + its tile <template>), so Height/Qty
    // stay aligned with the lock's wider W->H gap there too.
    document.querySelectorAll('[data-bsv4-tile-template]').forEach(function (t) { addSpacers(t.content); });
    addSpacers(document);
    var row = file ? stretchedRow(st, file) : null, on = file ? pickRow(st, file) : null;
    document.querySelectorAll('[data-bsv4-lock]').forEach(function (b) {
      var l = b.getAttribute('aria-pressed') === 'true' ? 'Lock proportions' : 'Unlock proportions';
      if (b.getAttribute('aria-label') !== l) b.setAttribute('aria-label', l);
    });
    // Rulers + size-guide labels follow the row the customer is on (the engine
    // writes them from the last row; this runs after it on every emit).
    if (on && on.h > 0) {
      document.querySelectorAll('figure.bsv4-preview__art [data-bsv4-dim-w] > i').forEach(function (el) { el.textContent = on.w.toFixed(2) + '"'; });
      document.querySelectorAll('figure.bsv4-preview__art [data-bsv4-dim-h] > i').forEach(function (el) { el.textContent = on.h.toFixed(2) + '"'; });
      document.querySelectorAll('[data-bsv4-sg-tile]').forEach(function (tile) {
        var lbl = tile.querySelector('[data-bsv4-sg-label]');
        var cw = parseFloat(tile.dataset.bsv4SgCapW), ch = parseFloat(tile.dataset.bsv4SgCapH);
        if (!lbl || !(cw > 0) || !(ch > 0)) return;
        var k = Math.min(cw / on.w, ch / on.h);
        lbl.textContent = Number((on.w * k).toFixed(2)) + '" x ' + Number((on.h * k).toFixed(2)) + '"';
      });
    }
    document.querySelectorAll('figure.bsv4-preview__art .bsv4-preview__frame').forEach(function (fr) {
      fr.classList.toggle('bsv4-str', !!row);
      if (row) fr.style.setProperty('--bsv4-str-ar', (row.w / row.h).toFixed(4));
    });
    // Ninja Size Guide (shows the active file): contain the STRETCHED shape in
    // each print area. The area box keeps its caps' ratio (_size-guide.scss),
    // so capW/capH gives its aspect without measuring layout. (Labels: above.)
    document.querySelectorAll('[data-bsv4-sg-tile]').forEach(function (tile) {
      var img = tile.querySelector('[data-bsv4-sg-design]');
      if (!img) return;
      var bar = parseFloat(tile.dataset.bsv4SgCapW) / parseFloat(tile.dataset.bsv4SgCapH);
      if (!row || !(bar > 0)) return unstretch(img);
      var ar = row.w / row.h;
      stretchTo(img, (ar >= bar ? 100 : (ar / bar) * 100) + '%', (ar >= bar ? (bar / ar) * 100 : 100) + '%');
    });
    // Background-removal option thumbs (per file): keep the checker tile (84px, or
    // wider in the rail layout),
    // inset the art to the stretched shape with padding + object-fit:fill. By Size v5
    // lays a redrawn copy of each option over its thumb (nt-stage-tools.js img.ntst-pv,
    // the open options after an edit): it gets the same inset.
    files.forEach(function (f) {
      var hs = '[data-bsv4-bgr-for="' + f.id + '"] ';
      var r = stretchedRow(st, f), box = document.querySelectorAll(hs + 'img.bsv4-bgr__thumb, ' + hs + 'img.ntst-pv');
      box.forEach(function (img) {
        if (!r) return unstretch(img);
        var W = img.offsetWidth || 84, H = img.offsetHeight || 84, ar = r.w / r.h;
        var w = ar >= W / H ? W : H * ar, h = ar >= W / H ? W / ar : H;
        img.dataset.bsv4Str = '1';
        // (important: the v5 option cards set object-fit:contain !important — nt-stage-tools.css)
        img.style.setProperty('box-sizing', 'border-box', 'important');
        img.style.setProperty('object-fit', 'fill', 'important');
        img.style.setProperty('padding', ((H - h) / 2).toFixed(1) + 'px ' + ((W - w) / 2).toFixed(1) + 'px', 'important');
      });
      // Multi-upload tile hero (bsv4-modal): same inset, inside its own 6px
      // art padding (_modal.scss .bsv4-tile__thumb). Skipped while the tile
      // still shows its pending/loading badge.
      var tt = document.querySelector('[data-bsv4-tile="' + f.id + '"] [data-bsv4-tile-thumb]');
      if (!tt) return;
      if (!r || tt.classList.contains('bsv4-tile__thumb--pending')) return unstretch(tt);
      var TW = tt.offsetWidth - 12, TH = tt.offsetHeight - 12, tar = r.w / r.h;
      if (!(TW > 0) || !(TH > 0)) return;
      var tw = tar >= TW / TH ? TW : TH * tar, th = tar >= TW / TH ? TW / tar : TH;
      tt.dataset.bsv4Str = '1';
      tt.style.boxSizing = 'border-box';
      tt.style.objectFit = 'fill';
      tt.style.padding = (6 + (TH - th) / 2).toFixed(1) + 'px ' + (6 + (TW - tw) / 2).toFixed(1) + 'px';
    });
  }
  function addSpacers(root) {
    root.querySelectorAll('.bsv4-sizing__cols').forEach(function (c) {
      var h = c.querySelector('.bsv4-sizing__col--h');
      if (!h || c.querySelector('.bsv4-sizing__col--lock')) return;
      var sp = document.createElement('span');
      sp.className = 'bsv4-sizing__col bsv4-sizing__col--lock';
      h.parentNode.insertBefore(sp, h);
    });
  }
  function stretchTo(img, w, h) {
    img.dataset.bsv4Str = '1';
    img.style.width = w;
    img.style.height = h;
    img.style.objectFit = 'fill';
  }
  function unstretch(img) {
    if (img.dataset.bsv4Str !== '1') return;
    delete img.dataset.bsv4Str;
    ['width', 'height', 'objectFit', 'padding', 'boxSizing'].forEach(function (k) { img.style[k] = ''; });
  }
  function onRow(e) {
    var n = e.target && e.target.closest && e.target.closest('[data-bsv4-row]');
    if (!n || !n.dataset.bsv4RowId || n.dataset.bsv4RowId === activeRowId && e.type !== 'click') return;
    activeRowId = n.dataset.bsv4RowId;
    setTimeout(paintPreview, 0); // after the engine's own handler commits
  }
  // Unlock confirm (Justin 2026-09-30): a click on a LOCKED lock asks first
  // (window.__ntUnlockConfirm, snippets/nt-unlock-ui.liquid); the engine's own toggle
  // (sizing.js, bubble listener on the sizing root) only runs once they say yes, via a
  // re-dispatched click this capture listener lets through. Re-locking never asks. Added
  // sizes start locked (addRow makes a fresh row), so nothing else is needed for that.
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-bsv4-lock]');
    if (!b) return;
    if (b.__bsv4UnlockOk) { b.__bsv4UnlockOk = false; return; } // confirmed: let the engine unlock
    if (b.getAttribute('aria-pressed') === 'true') return;       // re-lock: no warning
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!window.__ntUnlockConfirm) return;
    window.__ntUnlockConfirm(function () {
      if (b.isConnected) { b.__bsv4UnlockOk = true; b.click(); }
    });
  }, true);
  document.addEventListener('focusin', onRow, true);
  document.addEventListener('click', onRow, true);
  document.addEventListener('load', function (e) {
    var t = e.target;
    if (t && t.closest && (t.closest('figure.bsv4-preview__art') || t.matches('.bsv4-bgr__thumb, .ntst-pv, [data-bsv4-sg-design], [data-bsv4-tile-thumb]'))) paintPreview();
  }, true);
  (function wire(n) {
    if (window.__bsv4 && window.__bsv4.subscribe) { window.__bsv4.subscribe(paintPreview); paintPreview(); }
    else if (n < 150) setTimeout(function () { wire(n + 1); }, 200);
  })(0);
})();
