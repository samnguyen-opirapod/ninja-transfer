
(function () {
  // Labs:gang
  var EVT = 'https://uszaouez69.execute-api.us-east-1.amazonaws.com/evt';
  var FEATURE = 'gang-uploads';
  var cfg = null;
  try { cfg = JSON.parse(document.getElementById('bsv4-config').textContent); } catch (e) {}
  if (!cfg || !cfg.gangSheet) return; // gang upload templates only

  // UV vs DTF + generation from the template SUFFIX (family is 'dtf' for both). The old
  // check hardcoded the one template name 'uv-upload-gang-sheet-v4' and so mislabeled the
  // new gang-upload-v2 templates as 'dtf' (Owen 2026-10-05). uv-* suffix => uv; a *-v2
  // suffix => the new flow (GEN 'v2'), so Labs can compare BEFORE (v1) vs AFTER (v2) the
  // template swap. Suffixes: uv-upload-gang-sheet-v4 / upload-gang-sheet-v4 (v1) and
  // uv-gang-upload-v2 / gang-upload-v2 (v2).
  var _sfx = (document.body.className.match(/template-product-([a-z0-9-]+)/) || [])[1] || '';
  var PRODUCT = /^uv/.test(_sfx) ? 'uv' : 'dtf';
  var GEN = /-v2$/.test(_sfx) ? 'v2' : 'v1';
  function env() {
    try { return (window.Shopify && window.Shopify.theme && window.Shopify.theme.role === 'main') ? 'production' : 'staging'; }
    catch (e) { return 'staging'; }
  }
  function ext(name) { var m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/); return m ? m[1] : 'na'; }

  function send(evName, variant, value) {
    try {
      var body = { f: FEATURE, e: evName, env: env() };
      if (variant) body.ver = String(variant).slice(0, 16);      // CloudWatch Variant dimension, <=16 chars
      if (typeof value === 'number' && isFinite(value)) body.v = value;
      var blob = new Blob([JSON.stringify(body)], { type: 'text/plain' }); // text/plain = no CORS preflight
      if (navigator.sendBeacon) navigator.sendBeacon(EVT, blob);
      else fetch(EVT, { method: 'POST', body: blob, keepalive: true }).catch(function () {});
    } catch (e) {}
  }

  // Rich reject RECORD (separate from the CloudWatch count above) -> the rejects
  // store, so staff can see the actual files that fail. Only when the rejected file
  // has a URL (it uploaded to S3 before the gate rejected it). text/plain = no
  // preflight; fire-and-forget. The engine adds d.s3/d.imgix on reject announces.
  var REJ = 'https://uszaouez69.execute-api.us-east-1.amazonaws.com/reject';
  // Our own file hosts. The engine's reuse (Previous Designs) path can hand us a
  // URL on a LEGACY host; the ingest allowlist + dashboard only trust these two, so
  // a legacy-host URL is stripped and the row shows no file. Rebuild BOTH urls from
  // the upload key (last path segment) onto our hosts: a no-op for fresh uploads
  // (same url back), a rescue for reuse. Key is sanitized to url-path-safe chars.
  var REJ_S3 = 'https://ninja-services-production-ninjauploadss3bucket-zks2mguobhe4.s3.amazonaws.com/';
  var REJ_IMGIX = 'https://ninjauploads-production.imgix.net/';
  function rejKey(u) {
    try {
      var s = String(u || '').split('?')[0].split('#')[0];
      return s.split('/').pop().replace(/[^A-Za-z0-9._~%-]/g, '');
    } catch (e) { return ''; }
  }
  function rejectRecord(reason, d, w, h, errMsg) {
    try {
      var key = rejKey(d.s3 || d.imgix);
      // Normally only store rejects with an inspectable file. EXCEPTION: a processing
      // 'error' carries NO file (the engine's catch-all announce has no s3/imgix) — store
      // it anyway so the failure CAUSE (errMsg = the thrown message) is captured. Without
      // this, a "Processing error" is a black box: you can't tell what needs fixing.
      // (Owen 2026-10-05)
      if (!key && reason !== 'error') return;
      var body = { product: PRODUCT, gen: GEN, template: _sfx, reason: reason, ext: ext(d.name), tier: '',
        fkey: key, s3_url: key ? (REJ_S3 + key) : '', imgix_url: key ? (REJ_IMGIX + key) : '', ts: new Date().toISOString() };
      if (errMsg) body.err = String(errMsg).slice(0, 300);
      if (isFinite(w)) body.w = w;
      if (isFinite(h)) body.h = h;
      var blob = new Blob([JSON.stringify(body)], { type: 'text/plain' });
      if (navigator.sendBeacon) navigator.sendBeacon(REJ, blob);
      else fetch(REJ, { method: 'POST', body: blob, keepalive: true }).catch(function () {});
    } catch (e) {}
  }

  // HANDOFF record: a rejected file the shopper then sends on via the chooser. Writes a
  // row keyed to the FILE (fkey = its basename) + destination, so the dashboard can join
  // it to the reject row (same file) and show "Passed to: By Size / Builder". Separate
  // from the CloudWatch count (which has no file). kind:'handoff' tells the Lambda to
  // store it as a handoff row (sk ho#...), not a reject. (Owen 2026-10-06)
  function handoffRecord(dest, url) {
    try {
      var key = rejKey(url);
      if (!key) return; // can't correlate without the file key
      var body = { kind: 'handoff', product: PRODUCT, gen: GEN, template: _sfx,
        dest: dest, fkey: key, ts: new Date().toISOString() };
      var blob = new Blob([JSON.stringify(body)], { type: 'text/plain' });
      if (navigator.sendBeacon) navigator.sendBeacon(REJ, blob);
      else fetch(REJ, { method: 'POST', body: blob, keepalive: true }).catch(function () {});
    } catch (e) {}
  }

  // once-per-file guards (events can re-fire on re-render)
  var seen = {};
  function once(k) { if (seen[k]) return false; seen[k] = 1; return true; }

  // SUCCESS: a finished gang sheet landed. ver = product:ext (e.g. uv:pdf).
  // ROTATED (Owen 2026-10-07): a sheet whose 22" axis was the HEIGHT that the
  // gang-upload-v2 flow auto-rotated to 22" wide instead of rejecting (d.rotated).
  // Counted as BOTH upload (it IS a successful landing, so totals stay complete)
  // AND a separate 'rotated' recovery metric — same pattern as handoff vs reject.
  document.addEventListener('bsv4:file-uploaded', function (ev) {
    var d = (ev && ev.detail) || {};
    if (!once('u' + (d.id || d.name || Math.random()))) return;
    send('upload', PRODUCT + ':' + ext(d.name));
    if (d.rotated) send('rotated', PRODUCT + ':' + ext(d.name));
  });

  // REJECT (wrong size/dims). ver = product:reason; too_long also carries the measured height as v.
  document.addEventListener('bsv4:file-failed', function (ev) {
    var d = (ev && ev.detail) || {};
    if (!once('f' + (d.id || d.name || Math.random()))) return;
    var reason, h, errMsg;
    if (d.error === 'gang-size') {
      var w = +d.w; h = +d.h; var maxH = +(window.__bsv4GangMaxTierIn || 0);
      reason = (w >= 21.5 && w <= 22.5 && maxH > 0 && h > maxH) ? 'too_long' : 'off_width';
    } else if (d.error === 'gang-builder') {
      // Mis-sized WIDTH (the new gang-upload-v2 flow hands these to the chooser).
      // Label it off_width — the SAME reason the old flow logged for a wrong-width
      // sheet — so the before/after funnel compares like-for-like (the handoff
      // events then show the recovery the old flow never had). (Owen 2026-10-05)
      reason = 'off_width';
      h = +d.h;
    } else {
      // Catch-all: the engine's try/catch fired (upload/measure pipeline threw before
      // it could classify the file). d.error IS the thrown message string here
      // (uploader.js catch: error: String(err && err.message)) — capture it so we can
      // see WHAT failed, not just that something did. (Owen 2026-10-05)
      reason = 'error';
      errMsg = (d.error != null && typeof d.error === 'string') ? d.error : '';
    }
    send('reject', PRODUCT + ':' + reason, (reason === 'too_long' && isFinite(h)) ? h : undefined);
    rejectRecord(reason, d, +d.w, h, errMsg);
  });

  // REJECT (unsupported file type). ver = product:bad_type.
  document.addEventListener('bsv4:file-rejected', function (ev) {
    var d = (ev && ev.detail) || {};
    if (!once('r' + (d.id || d.name || Math.random()))) return;
    send('reject', PRODUCT + ':bad_type');
    rejectRecord('bad_type', d);
  });

  // HANDOFF: a rejected design the shopper sends on via the chooser card. SPLIT by
  // destination so Labs can compare PASSED TO BY SIZE vs PASSED TO BUILDER (Owen
  // 2026-10-05): "Order ... by Size" = <a data-gserr-dtf>, "Build a ... Gang Sheet" =
  // <a data-gserr-builder>. ver = product:dest (e.g. uv:bysize / uv:builder). sendBeacon
  // survives the navigation; once per destination per page.
  document.addEventListener('click', function (ev) {
    try {
      var t = ev.target && ev.target.closest && ev.target.closest('[data-gserr-dtf], [data-gserr-builder]');
      if (!t) return;
      var dest = t.hasAttribute('data-gserr-builder') ? 'builder' : 'bysize';
      // The file being handed off (set by the engine when the chooser is shown).
      var url = '';
      try { var st = (window.__bsv4 && window.__bsv4.getState) ? window.__bsv4.getState() : null; url = (st && st.gangHandoffUrl) || ''; } catch (e2) {}
      var fk = rejKey(url);
      // Per-FILE record (correlates to the reject row). Per-destination COUNT keeps its
      // own once-per-page dedup, unchanged.
      if (fk && once('ho-' + dest + '-' + fk)) handoffRecord(dest, url);
      if (!once('handoff-' + dest)) return;
      send('handoff', PRODUCT + ':' + dest);
    } catch (e) {}
  }, true);
})();
