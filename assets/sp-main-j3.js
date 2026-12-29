
  (function () {
    var el = document.getElementById('ntppt-price_per_transfer');
    if (!el || el.__ntppt) return;
    el.__ntppt = true;
    var bands = [];
    try { bands = JSON.parse(el.querySelector('[data-ntppt-bands]').textContent) || []; } catch (e) {}
    bands.sort(function (a, b) { return a[0] - b[0]; });
    if (!bands.length) return;
    var cur = el.getAttribute('data-ntppt-cur') || '$';
    var MIN = 0.5, SHORT = 22, LONG = 360, STEP = 0.5;
    var ins = { w: el.querySelector('[data-ntppt-in="w"]'), h: el.querySelector('[data-ntppt-in="h"]') };
    var val = { w: parseFloat(ins.w.value) || 2, h: parseFloat(ins.h.value) || 2 };
    function other(ax) { return ax === 'w' ? 'h' : 'w'; }
    /* the short side tops out at 22 in, the long side at 360 in (By Size) */
    function cap(ax) { return val[other(ax)] > SHORT ? SHORT : LONG; }
    function clamp(ax, n) { return Math.min(Math.max(n, MIN), cap(ax)); }
    function fmtIn(n) { var s = String(Math.round(n * 100) / 100); return s.indexOf('.') < 0 ? s + '.0' : s; }
    function money(c) { return cur + (c / 100).toFixed(2); }
    function fit(inp) { inp.style.width = Math.max(3, inp.value.length) + 'ch'; }
    /* the band for ceil(W x H) sq in, as matchCustomVariant: past the top band = the top band */
    function unitCents() {
      var area = Math.max(1, Math.ceil(Math.round(val.w * val.h * 1e6) / 1e6));
      var top = bands[bands.length - 1];
      if (area > top[1]) return top[2];
      for (var i = 0; i < bands.length; i++) if (area >= bands[i][0] && area <= bands[i][1]) return bands[i][2];
      return bands[0][2];
    }
    function paint() {
      var c = unitCents();
      [].forEach.call(el.querySelectorAll('[data-ntppt-pct]'), function (t) {
        var pct = +t.getAttribute('data-ntppt-pct') || 0;
        var now = t.querySelector('[data-ntppt-now]');
        [].forEach.call(t.querySelectorAll('[data-ntppt-was]'), function (w) { w.textContent = money(c); });
        if (now) now.textContent = money(c - Math.floor(c * pct / 100));
      });
      [].forEach.call(el.querySelectorAll('.ntppt__step'), function (s) {
        var ax = s.querySelector('[data-ntppt-in]').getAttribute('data-ntppt-in');
        s.querySelector('[data-ntppt-step="-1"]').disabled = val[ax] <= MIN;
        s.querySelector('[data-ntppt-step="1"]').disabled = val[ax] >= cap(ax);
      });
      /* the popular size that matches the boxes (typed or clicked) shows selected */
      [].forEach.call(el.querySelectorAll('[data-ntppt-pop]'), function (b) {
        var p = b.getAttribute('data-ntppt-pop').split('x'), on = Math.abs(+p[0] - val.w) < 0.01 && Math.abs(+p[1] - val.h) < 0.01;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function set(ax, n) {
      if (!(n > 0)) n = val[ax];
      val[ax] = clamp(ax, n);
      ins[ax].value = fmtIn(val[ax]);
      fit(ins[ax]);
      paint();
    }
    /* a click lands on the next half inch: 2.3 + = 2.5, 2.3 - = 2.0 */
    function step(ax, d) {
      var n = d > 0 ? (Math.floor(val[ax] / STEP + 1e-9) + 1) * STEP : (Math.ceil(val[ax] / STEP - 1e-9) - 1) * STEP;
      set(ax, n);
    }
    el.addEventListener('click', function (e) {
      var pb = e.target.closest ? e.target.closest('[data-ntppt-pop]') : null;
      if (pb) {   /* a popular size: both boxes at once (the height's cap follows the new width) */
        var pp = pb.getAttribute('data-ntppt-pop').split('x');
        val.w = +pp[0]; val.h = +pp[1];
        set('w', val.w); set('h', val.h);
        return;
      }
      var b = e.target.closest ? e.target.closest('[data-ntppt-step]') : null;
      if (!b || b.disabled) return;
      step(b.closest('.ntppt__step').querySelector('[data-ntppt-in]').getAttribute('data-ntppt-in'), +b.getAttribute('data-ntppt-step'));
    });
    ['w', 'h'].forEach(function (ax) {
      var inp = ins[ax];
      inp.addEventListener('input', function () {
        fit(inp);
        var n = parseFloat(inp.value);
        if (n > 0) { val[ax] = clamp(ax, n); paint(); }
      });
      inp.addEventListener('change', function () { set(ax, parseFloat(inp.value)); });
      /* a click or tab into the box selects the whole value, so typing replaces it (Justin 11-17). Deferred a tick:
         the click's own caret placement (and iOS's) lands after focus and would undo a synchronous select. */
      function selectAll() { setTimeout(function () { try { inp.setSelectionRange(0, inp.value.length); } catch (e) { inp.select(); } }, 0); }
      inp.addEventListener('focus', selectAll);
      inp.addEventListener('click', selectAll);
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); step(ax, e.key === 'ArrowUp' ? 1 : -1); }
        else if (e.key === 'Enter') { e.preventDefault(); set(ax, parseFloat(inp.value)); }
      });
    });
    set('w', val.w);
    set('h', val.h);
  })();
