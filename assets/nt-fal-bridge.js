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
    abort: function (channel) {
      if (channel) {
        seq[channel] = (seq[channel] || 0) + 1;
        if (inflight[channel]) {
          try { inflight[channel].abort(); } catch (_) {}
          inflight[channel] = null;
        }
        return;
      }
      Object.keys(inflight).forEach(function (k) {
        seq[k] = (seq[k] || 0) + 1;
        if (inflight[k]) {
          try { inflight[k].abort(); } catch (_) {}
          inflight[k] = null;
        }
      });
    },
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
})();
