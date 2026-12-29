/**
 * Ninja fal.ai Proxy Bridge (zero secrets in theme!)
 * Talks ONLY to the merchant's Cloudflare Worker proxy (or Shopify App Proxy path like /apps/fal-ai).
 * Includes race-condition protection (AbortController + monotonic requestId + button disable).
 */
(function () {
  var inflight = {};
  var seq = {};

  function getProxyBase() {
    var raw = String(window.__NT_FAL_PROXY_URL || '').trim();
    return raw.replace(/\/+$/, '');
  }

  function fileToDataUri(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(new Error('Could not read file.')); };
      reader.readAsDataURL(file);
    });
  }

  function callProxy(channel, path, payload, opts) {
    opts = opts || {};
    var base = getProxyBase();
    if (!base) {
      return Promise.reject(new Error('Fal.ai proxy URL is not configured in Theme settings -> Fal.ai Proxy.'));
    }

    // Cancel any previous in-flight request on this channel (race-condition guard)
    if (inflight[channel]) {
      try { inflight[channel].abort(); } catch (_) {}
    }
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    inflight[channel] = controller;
    var reqId = (seq[channel] || 0) + 1;
    seq[channel] = reqId;

    var btn = opts.button || null;
    if (btn) btn.disabled = true;

    return fetch(base + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined,
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (seq[channel] !== reqId) {
            throw Object.assign(new Error('stale'), { isStale: true });
          }
          if (!res.ok || !data || data.ok === false) {
            throw new Error((data && data.error) || ('Proxy returned HTTP ' + res.status));
          }
          return data;
        });
      })
      .finally(function () {
        if (seq[channel] === reqId) {
          inflight[channel] = null;
          if (btn) btn.disabled = false;
        }
      });
  }

  window.NTFalClient = {
    isConfigured: function () { return Boolean(getProxyBase()); },
    getProxyBase: getProxyBase,
    removeBg: function (imageOrFile, opts) {
      var p = (typeof Blob !== 'undefined' && imageOrFile instanceof Blob)
        ? fileToDataUri(imageOrFile)
        : Promise.resolve(String(imageOrFile || ''));
      return p.then(function (image_url) {
        return callProxy('remove-bg', '/api/remove-bg', { image_url: image_url }, opts);
      });
    },
    upscale: function (imageOrFile, opts) {
      var p = (typeof Blob !== 'undefined' && imageOrFile instanceof Blob)
        ? fileToDataUri(imageOrFile)
        : Promise.resolve(String(imageOrFile || ''));
      return p.then(function (image_url) {
        return callProxy('upscale', '/api/upscale', { image_url: image_url }, opts);
      });
    },
    generate: function (prompt, imageSize, opts) {
      var payload = { prompt: String(prompt || '') };
      if (imageSize) payload.image_size = String(imageSize);
      return callProxy('generate', '/api/generate', payload, opts);
    },
  };

  // Auto-hook captured Background Remover / Upscaler tool sections (works for both static load AND dynamic tab injection in free-design-tools!)
  function runToolOnRoot(root, file) {
    if (!root || !file || !getProxyBase()) return;
    var tool = root.getAttribute('data-tool');
    if (tool !== 'bg' && tool !== 'upscale') return;

    var errEl = root.querySelector('[data-ntt-err]');
    var origEl = root.querySelector('[data-ntt-orig]');
    var resEl = root.querySelector('[data-ntt-res]');
    var dlEl = root.querySelector('[data-ntt-dl], a[download]');
    var cmpEl = root.querySelector('[data-ntt-cmp]');
    if (errEl) { errEl.hidden = true; errEl.textContent = ''; }

    var localPreview = URL.createObjectURL(file);
    if (origEl) origEl.src = localPreview;
    root.setAttribute('data-state', 'processing');

    var fn = tool === 'upscale' ? window.NTFalClient.upscale : window.NTFalClient.removeBg;
    fn(file).then(function (data) {
      if (resEl) resEl.src = data.url;
      if (dlEl) {
        if (dlEl.tagName === 'A') {
          dlEl.href = data.url;
          dlEl.setAttribute('target', '_blank');
          dlEl.setAttribute('download', (tool === 'upscale' ? 'upscaled-' : 'no-bg-') + (file.name || 'image.png').replace(/\.[^.]+$/, '') + '.png');
        }
        dlEl.setAttribute('data-fal-result-url', data.url);
      }
      if (cmpEl) cmpEl.style.setProperty('--split', '50%');
      root.setAttribute('data-state', 'done');
    }).catch(function (err) {
      if (err && (err.isStale || err.name === 'AbortError')) return;
      root.setAttribute('data-state', 'empty');
      if (errEl) {
        errEl.textContent = (err && err.message) || 'Image processing failed.';
        errEl.hidden = false;
      }
    });
  }

  // Document-level capture delegation catches static AND dynamically-injected tools
  document.addEventListener('change', function (ev) {
    if (!getProxyBase()) return;
    var input = ev.target;
    if (!input || input.type !== 'file' || !input.matches('[data-ntt-file]')) return;
    var root = input.closest('[data-ntt][data-tool]');
    if (!root) return;
    var tool = root.getAttribute('data-tool');
    if (tool !== 'bg' && tool !== 'upscale') return;
    var file = input.files && input.files[0];
    if (!file) return;
    ev.stopImmediatePropagation();
    ev.preventDefault();
    runToolOnRoot(root, file);
  }, true);

  document.addEventListener('drop', function (ev) {
    if (!getProxyBase()) return;
    var root = ev.target && ev.target.closest && ev.target.closest('[data-ntt][data-tool]');
    if (!root) return;
    var tool = root.getAttribute('data-tool');
    if (tool !== 'bg' && tool !== 'upscale') return;
    var file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
    if (!file) return;
    ev.stopImmediatePropagation();
    ev.preventDefault();
    runToolOnRoot(root, file);
  }, true);

  // Clean one-click download for cross-origin fal.media result PNGs
  document.addEventListener('click', function (ev) {
    var dl = ev.target && ev.target.closest && ev.target.closest('[data-fal-result-url]');
    if (!dl) return;
    var url = dl.getAttribute('data-fal-result-url');
    if (!url) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    fetch(url).then(function (r) { return r.blob(); }).then(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = dl.getAttribute('download') || 'processed-image.png';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }).catch(function () { window.open(url, '_blank', 'noopener'); });
  }, true);
})();
