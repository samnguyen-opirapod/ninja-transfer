/**
 * Ninja fal.ai Proxy Bridge (zero secrets in theme!)
 * Talks ONLY to the merchant's hardened Cloudflare Worker proxy.
 * Includes:
 *   - Race-condition protection (AbortController + monotonic requestId + button disable)
 *   - Optional customer login requirement (Theme Settings -> Fal.ai Proxy)
 *   - Cloudflare Turnstile invisible human verification (X-Turnstile-Token)
 */
(function () {
  var inflight = {};
  var seq = {};
  var turnstileLoadPromise = null;
  var turnstileWidgetId = null;
  var turnstilePending = null;

  function getProxyBase() {
    var raw = String(window.__NT_FAL_PROXY_URL || '').trim();
    return raw.replace(/\/+$/, '');
  }

  function getTurnstileSiteKey() {
    return String(window.__NT_TURNSTILE_SITE_KEY || '').trim();
  }

  function loadTurnstileApi() {
    if (window.turnstile && typeof window.turnstile.render === 'function') {
      return Promise.resolve(window.turnstile);
    }
    if (!turnstileLoadPromise) {
      turnstileLoadPromise = new Promise(function (resolve, reject) {
        var script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.onload = function () {
          if (window.turnstile && typeof window.turnstile.render === 'function') {
            resolve(window.turnstile);
          } else {
            turnstileLoadPromise = null;
            reject(new Error('Bot verification failed to initialize.'));
          }
        };
        script.onerror = function () {
          turnstileLoadPromise = null;
          reject(new Error('Could not load bot verification. Please disable ad blockers or retry.'));
        };
        document.head.appendChild(script);
      });
    }
    return turnstileLoadPromise;
  }

  function getTurnstileContainer() {
    var el = document.getElementById('nt-turnstile-box');
    if (!el) {
      el = document.createElement('div');
      el.id = 'nt-turnstile-box';
      el.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483647;';
      document.body.appendChild(el);
    }
    return el;
  }

  function getTurnstileToken() {
    var siteKey = getTurnstileSiteKey();
    if (!siteKey) return Promise.resolve('');

    return loadTurnstileApi().then(function (ts) {
      return new Promise(function (resolve, reject) {
        var settled = false;
        var timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          if (turnstilePending && turnstilePending.timer === timer) turnstilePending = null;
          reject(new Error('Bot verification timed out. Please try again.'));
        }, 15000);

        var finishOk = function (token) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          turnstilePending = null;
          resolve(String(token || ''));
        };
        var finishErr = function (msg) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          turnstilePending = null;
          reject(new Error(msg || 'Bot verification failed. Please refresh and try again.'));
        };

        turnstilePending = { ok: finishOk, err: finishErr, timer: timer };

        try {
          if (turnstileWidgetId === null) {
            turnstileWidgetId = ts.render(getTurnstileContainer(), {
              sitekey: siteKey,
              execution: 'execute',
              appearance: 'interaction-only',
              callback: function (token) {
                if (turnstilePending) turnstilePending.ok(token);
              },
              'error-callback': function () {
                if (turnstilePending) turnstilePending.err('Bot verification failed. Please try again.');
              },
              'expired-callback': function () {
                if (turnstilePending) turnstilePending.err('Verification expired. Please try again.');
              },
            });
          } else {
            ts.reset(turnstileWidgetId);
          }
          ts.execute(turnstileWidgetId);
        } catch (_) {
          finishErr('Bot verification could not execute. Please refresh and try again.');
        }
      });
    });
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

    if (window.__NT_FAL_REQUIRE_LOGIN && !window.__NT_IS_LOGGED_IN) {
      return Promise.reject(new Error('Please sign in to your account to use AI design tools.'));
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

    return getTurnstileToken()
      .then(function (token) {
        if (seq[channel] !== reqId) {
          throw Object.assign(new Error('stale'), { isStale: true });
        }
        var headers = { 'Content-Type': 'application/json' };
        if (token) headers['X-Turnstile-Token'] = token;
        return fetch(base + path, {
          method: 'POST',
          headers: headers,
          body: JSON.stringify(payload),
          signal: controller ? controller.signal : undefined,
        });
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
