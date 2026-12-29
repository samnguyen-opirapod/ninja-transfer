
(function () {
  if (window.NTBMA) return;
  var MQ = window.matchMedia('(max-width: 767px)'), RET = 1.96;
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function money(c) { return '$' + (Math.round(c) / 100).toFixed(2); }
  function cents(t) { var n = parseFloat(String(t || '').replace(/[^0-9.]/g, '')); return isNaN(n) ? 0 : Math.round(n * 100); }
  function light(hex) { hex = String(hex || '').replace('#', ''); if (hex.length < 6) return false; var r = parseInt(hex.substr(0, 2), 16), g = parseInt(hex.substr(2, 2), 16), b = parseInt(hex.substr(4, 2), 16); return (r * 299 + g * 587 + b * 114) / 1000 > 170; }
  function fire(el, t) { el.dispatchEvent(new Event(t, { bubbles: true })); }

  function colors() {
    var box = q('.colorOptions'); if (!box) return [];
    var cur = (q('#hf_productColor') || {}).value || '';
    return qa('.colorOption', box).map(function (a) {
      var name = a.getAttribute('data-colorname') || '', btn = q('.colorButton', a);
      var hex = a.getAttribute('data-color') || '';
      return { a: a, name: name, hex: hex, bg: (btn && btn.getAttribute('style')) || '', on: name.toUpperCase() === cur.toUpperCase(), fam: family(hex, name), lum: lum(hex) };
    }).filter(function (c) { return c.name; });
  }
  /* order: most purchased first (data-bma-rank, best seller first), then the rest by color family, light to dark */
  var FAMS = ['Whites & neutrals', 'Greys & blacks', 'Blues', 'Greens', 'Reds & pinks', 'Oranges & yellows', 'Purples & browns'];
  function rgb(hex) { hex = String(hex || '').replace('#', ''); if (hex.length < 6) hex = '000000'; return [0, 2, 4].map(function (i) { return parseInt(hex.substr(i, 2), 16) / 255; }); }
  function lum(hex) { var c = rgb(hex); return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; }
  var NAMEFAM = [[0, /WHITE|NATURAL|CORNSILK|SAND|CREAM|IVORY|BONE|OATMEAL/], [6, /BROWN|CHOCOLATE|SAVANA|KHAKI|\bTAN\b|COCOA|ESPRESSO/],
    [3, /GREEN|GRN|KIWI|LIME|JADE|OLIVE|SAGE/], [6, /PURPLE|VIOLET|ORCHID|LILAC|BLACKBERRY|HELICONIA|PLUM|LAVENDER|MIDNIGHT/],
    [5, /ORANGE|SUNSET|GOLD|DAISY|YELLOW|MUSTARD|TANGERINE/], [4, /PINK|RED\b|RD\b|MAROON|GARNET|CORAL|AZALEA|CHERRY|BERRY|BURGUNDY/],
    [2, /BLUE|NAVY|ROYAL|SAPPHIRE|COBALT|SKY|INDIGO|TEAL|AQUA/], [1, /GREY|GRAY|HEATHER|CHARCOAL|BLACK|GRAVEL|TWEED|SMOKE|PEPPER/]];
  function family(hex, name) {
    name = String(name || '').toUpperCase();
    for (var i = 0; i < NAMEFAM.length; i++) if (NAMEFAM[i][1].test(name)) return NAMEFAM[i][0];   /* the name says it best */
    var c = rgb(hex), mx = Math.max.apply(null, c), mn = Math.min.apply(null, c), l = (mx + mn) / 2, d = mx - mn, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = 0;
    if (d) { h = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4; h = (h * 60 + 360) % 360; }
    if (s < 0.14 || d < 0.08) return l > 0.78 ? 0 : 1;
    if (l > 0.82 && s < 0.6) return 0;                                   /* cream, natural, pale pastels read as neutrals */
    if (h >= 15 && h < 50 && l < 0.42) return 6;                         /* browns */
    if (h < 15 || h >= 330) return 4;
    if (h < 65) return 5;
    if (h < 170) return 3;
    if (h < 255) return 2;
    return 6;
  }
  /* spectrum order (2026-11-24, per Matt's reference): White, Black, greys light->dark, then hue from navy/blue
     through teal, green, yellow, orange, red, burgundy, pink, purple; browns/tans/naturals and olive greens last */
  var EARTH = /NATURAL|CORNSILK|SAND|BROWN|CHOCOLATE|SAVANA|\bTAN\b|KHAKI|MILITARY|MILITRY|OLIVE|OATMEAL|COCOA/,
      REDS = /\bRED\b|\bRD\b|GARNET|MAROON|CARDINAL|CHERRY|BURGUNDY|CRIMSON/, PURPS = /PURPLE|VIOLET|LILAC|MIDNIGHT|BLACKBERRY|ORCHID|PLUM|LAVENDER/, PINKS = /PINK|AZALEA|CORAL|BERRY|HELICONIA|FUCHSIA|MAGENTA/;
  function hsl(hex) { var c = rgb(hex), mx = Math.max.apply(null, c), mn = Math.min.apply(null, c), l = (mx + mn) / 2, d = mx - mn, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = 0;
    if (d) { h = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4; h = (h * 60 + 360) % 360; } return [h, s, l]; }
  function ordered(cs, r) {
    var PIN = ['WHITE', 'BLACK'], pinned = PIN.map(function (n) { return cs.filter(function (c) { return c.name.toUpperCase() === n; })[0]; }).filter(Boolean);
    var greys = [], earth = [], hue = [], reds = [], purps = [], pinks = [];
    cs.forEach(function (c) {
      if (pinned.indexOf(c) >= 0) return;
      var x = hsl(c.hex), n = c.name.toUpperCase(); c._h = x[0]; c._s = x[1]; c._l = x[2];
      if (EARTH.test(n) || (x[0] >= 15 && x[0] < 60 && x[1] < 0.4 && x[1] >= 0.12)) earth.push(c);
      else if (PURPS.test(n)) purps.push(c);
      else if (REDS.test(n)) reds.push(c);
      else if (PINKS.test(n)) pinks.push(c);
      else if (x[1] < 0.12 || (x[2] > 0.15 && x[2] < 0.85 && x[1] < 0.16)) greys.push(c);
      else if (x[0] >= 255 && x[0] < 330) purps.push(c);   /* violet to magenta by shade, even when the name doesn't say purple */
      else hue.push(c);
    });
    greys.sort(function (a, b) { return b._l - a._l; });
    hue.sort(function (a, b) { var ka = (255 - a._h + 360) % 360, kb = (255 - b._h + 360) % 360; return ka - kb || a._l - b._l; });   /* starts at blue-violet (255) so dark navies sit with the blues, not after orange */
    earth.sort(function (a, b) { var ma = /MILITARY|MILITRY|OLIVE/.test(a.name.toUpperCase()), mb = /MILITARY|MILITRY|OLIVE/.test(b.name.toUpperCase()); return (ma - mb) || a._l - b._l; });
    reds.sort(function (a, b) { return b._l - a._l; }); purps.sort(function (a, b) { return a._l - b._l; }); pinks.sort(function (a, b) { return a._l - b._l; });
    var all = pinned.concat(greys, hue, reds, purps, pinks, earth);
    return { all: all, top: all, rest: [], pinned: pinned };
  }

  function sizes() {
    return qa('.apparel-product-child-wrapper .variantsData .flex-item').map(function (t) {
      var i = q('input.itemQuantity', t), lab = i ? i.getAttribute('data-label') : ((q('label', t) || {}).textContent || '');
      var p = i ? +i.getAttribute('data-price') || 0 : 0, lp = q('.label-price', t), u = lp ? cents(lp.textContent) || p : p;
      return { src: i, label: String(lab).trim(), price: p, unit: u, max: i ? +i.getAttribute('data-max') || 0 : 0 };
    });
  }

  function swatchBtn(c) {
    var style = c.bg ? c.bg.replace(/width:[^;]*;?|height:[^;]*;?/g, '') : 'background:#' + c.hex;
    return '<button type="button" class="bma-s' + (c.on ? ' on' : '') + '" data-bma-c="' + c.name.replace(/"/g, '&quot;') + '" title="' + c.name.toLowerCase() + '" aria-label="' + c.name.toLowerCase() + '" aria-pressed="' + c.on + '" style="' + style + ';--bma-ck:' + (light(c.hex) ? '#111' : '#fff') + '"></button>';
  }
  function drawSwatches(r, all) {
    var cs = colors(), box = q('[data-bma-sw]', r), btn = q('[data-bma-all]', r);
    if (!cs.length) return;
    var o = ordered(cs, r), cur = cs.filter(function (c) { return c.on; })[0];
    if (all) {
      box.innerHTML = '<div class="bma-grid">' + o.all.map(swatchBtn).join('') + '</div>';   /* same order as the swipe rows, one grid */
    } else {
      var arr = o.all.slice(), per = Math.max(1, Math.floor(((box.clientWidth || 320) + 8) / 45)), rows = Math.min(3, Math.ceil(arr.length / per));   /* 37px swatch + 8px gap */
      box.style.gridTemplateRows = 'repeat(' + rows + ',37px)';
      box.style.minHeight = rows < 3 ? '0' : '';
      if (o.pinned.length === 2 && rows === 3) { arr.splice(1, 1); arr.splice(3, 0, o.pinned[1]); }   /* rows fill column by column: Black at #4 = top of column 2, right of White */
      box.innerHTML = arr.map(swatchBtn).join('');
    }
    box.classList.toggle('is-all', !!all);
    box.classList.toggle('is-swipe', !all);
    btn.setAttribute('aria-expanded', all ? 'true' : 'false');
    btn.innerHTML = all ? 'Show fewer &#9652;' : 'See all <span data-bma-count>' + cs.length + '</span> colors &rsaquo;';
    btn.hidden = !all && cs.length <= Math.max(1, Math.floor(((box.clientWidth || 320) + 8) / 45)) * 3;   /* nothing hidden off to the right: no "See all" */
    if (cur) {
      q('[data-bma-cn]', r).textContent = cur.name.toLowerCase();
      var dot = q('[data-bma-cdot]', r), bgs = (cur.bg.match(/background[^;]*;?/g) || []).join('');   /* heathers keep their texture */
      if (dot) dot.setAttribute('style', bgs || 'background:#' + cur.hex);
    }
    badges(r);
    setTimeout(function () { swEdges(r); }, 0);
    if (!all && cur) {   /* bring the picked color into view without moving the page */
      var b = q('.bma-s.on', box); if (b && b.offsetLeft + b.offsetWidth > box.clientWidth) box.scrollLeft = Math.max(0, b.offsetLeft - box.clientWidth / 2);
    } else if (!all) box.scrollLeft = 0;
  }
  function swEdges(r) {
    var w = q('[data-bma-swwrap]', r), sw = q('[data-bma-sw]', r); if (!w || !sw) return;
    var all = sw.classList.contains('is-all'), max = sw.scrollWidth - sw.clientWidth;
    w.classList.toggle('is-all', all);
    w.classList.toggle('at-start', all || sw.scrollLeft <= 10);   /* snap can rest a few px off 0 */
    w.classList.toggle('at-end', all || sw.scrollLeft >= max - 10);
  }
  function swNudge(r) {   /* once per visit: slide the row a little and back, so it reads as swipeable */
    try { if (sessionStorage.getItem('bma-nudged')) return; } catch (e) {}
    var sw = q('[data-bma-sw]', r); if (!sw || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return; io.disconnect();
      if (!sw.classList.contains('is-swipe') || sw.scrollLeft > 10) return;
      try { sessionStorage.setItem('bma-nudged', '1'); } catch (e) {}
      setTimeout(function () { sw.scrollTo({ left: 64, behavior: 'smooth' }); setTimeout(function () { if (sw.scrollLeft <= 70) sw.scrollTo({ left: 0, behavior: 'smooth' }); }, 650); }, 700);
    }, { threshold: 0.8 });
    io.observe(sw);
  }
  var PEND = null;   /* QA-053: the color tapped while the last one is still loading (cleared when the new section is wired) */
  function pickColor(r, name) {
    var c = colors().filter(function (x) { return x.name === name; })[0];
    if (!c || (PEND ? PEND === name : c.on)) return;
    if (!PEND) snap();
    PEND = name;
    /* QA-053 (2026-12-15): show the pick at once (check + name) and keep the swatches tappable, so a 2nd and 3rd quick tap
       count right away. loadColor() drops the slower answers and swaps in only the last pick. Only the sizes wait. */
    qa('.bma-s', r).forEach(function (b) { var on = b.getAttribute('data-bma-c') === name; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    var cn = q('[data-bma-cn]', r), dot = q('[data-bma-cdot]', r), bgs = (c.bg.match(/background[^;]*;?/g) || []).join('');
    if (cn) cn.textContent = name.toLowerCase();
    if (dot) dot.setAttribute('style', bgs || 'background:#' + c.hex);
    q('[data-bma-strip]', r).classList.add('bma-busy');
    c.a.click();   /* live loadColor(): swaps the section, observer re-wires */
  }
  /* Photo lightbox (Owen 12-15): every photo this color has = the model shot + the front/back/side flats the
     (phone-hidden) desktop gallery already renders. Built on tap, appended to <body> (no ancestor transform can trap
     position:fixed), removed on close. */
  function lbUrl(u) { try { var x = new URL(u, location.href); x.searchParams.set('width', '1000'); return x.href; } catch (e) { return u; } }
  function openLB(btn) {
    var seen = {}, pics = [], add = function (u) { if (!u) return; var k = u.split('?')[0].replace(/^https?:/, ''); if (seen[k]) return; seen[k] = 1; pics.push(u); };
    add(btn.getAttribute('data-bma-full'));
    qa('.mount-product-page .product-gallery img, .mount-product-page .product-gallery__thumbnails-holder img').forEach(function (i) { var u = i.getAttribute('src') || i.getAttribute('data-src'); if (u && !/^data:/.test(u)) add(lbUrl(u)); });
    if (!pics.length) return;
    var alt = (q('.bma-title') || {}).textContent || '', esc = function (v) { return String(v).replace(/"/g, '&quot;'); };
    var lb = document.createElement('div'); lb.className = 'bma-lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Product photos');
    lb.innerHTML = '<div class="bma-lb-card"><button type="button" class="bma-lb-x" aria-label="Close photos"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '<div class="bma-lb-main"><div class="bma-lb-track">' + pics.map(function (u, k) { return '<img src="' + esc(u) + '" alt="' + esc(alt) + ' photo ' + (k + 1) + '"' + (k ? ' loading="lazy"' : '') + '>'; }).join('') + '</div>' +
      (pics.length > 1 ? '<div class="bma-lb-dots">' + pics.map(function (u, k) { return '<i' + (k ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' : '') + '</div>' +
      (pics.length > 1 ? '<div class="bma-lb-th">' + pics.map(function (u, k) { return '<button type="button" data-k="' + k + '" aria-label="Photo ' + (k + 1) + '"' + (k ? '' : ' class="on"') + '><img src="' + esc(u.replace(/width=1000/, 'width=200')) + '" alt=""></button>'; }).join('') + '</div>' : '') + '</div>';
    document.body.appendChild(lb);
    var de = document.documentElement, ov = de.style.overflow; de.style.overflow = 'hidden';
    var tr = lb.querySelector('.bma-lb-track'), dots = lb.querySelectorAll('.bma-lb-dots i'), ths = lb.querySelectorAll('.bma-lb-th button');
    var mark = function () { var k = Math.round(tr.scrollLeft / (tr.clientWidth || 1)); [dots, ths].forEach(function (l) { Array.prototype.forEach.call(l, function (e, j) { e.classList.toggle('on', j === k); }); }); };
    var close = function () { document.removeEventListener('keydown', key); lb.remove(); de.style.overflow = ov; try { btn.focus({ preventScroll: true }); } catch (e) {} };
    var key = function (e) { if (e.key === 'Escape') close(); };
    tr.addEventListener('scroll', function () { clearTimeout(tr.t); tr.t = setTimeout(mark, 60); });
    lb.addEventListener('click', function (e) {
      var th = e.target.closest('.bma-lb-th button');
      if (th) { tr.scrollTo({ left: +th.getAttribute('data-k') * tr.clientWidth, behavior: 'smooth' }); return; }
      if (e.target === lb || e.target.closest('.bma-lb-x')) close();
    });
    document.addEventListener('keydown', key);
    lb.querySelector('.bma-lb-x').focus({ preventScroll: true });
  }
  function openAZ(r) {
    var list = q('[data-bma-azl]', r), cs = colors().slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    list.innerHTML = cs.map(function (c) { return '<button type="button" class="bma-azr' + ((PEND ? c.name === PEND : c.on) ? ' on' : '') + '" data-bma-c="' + c.name.replace(/"/g, '&quot;') + '"><i style="background:#' + c.hex + '"></i>' + c.name.toLowerCase() + '</button>'; }).join('');
    q('[data-bma-az]', r).hidden = false; document.documentElement.style.overflow = 'hidden';
    list.scrollTop = 0;   /* always open at A (Matt 11-25), not scrolled to the picked color */
  }
  function closeAZ(r) { q('[data-bma-az]', r).hidden = true; document.documentElement.style.overflow = ''; }

  function drawStrip(r) {
    var ss = sizes(), box = q('[data-bma-strip]', r);
    box.innerHTML = ss.map(function (s, k) {
      var wide = ss.length === 1 && s.label.length > 7 ? ' style="flex-basis:' + Math.max(58, Math.round(s.label.length * 7 + 8)) + 'px"' : '';   /* single-size items only ("Adjustable", "One Size"): a wider tile so the label stays on one line */
      return '<div class="bma-z"' + wide + '><b>' + s.label + '</b>' + (s.src
        ? '<input data-bma-q="' + k + '" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="Quantity ' + s.label + '" value="' + (s.src.value || '') + '"' + (s.src.value ? ' class="has"' : '') + '>'
        : '<span class="bma-out">OUT</span>') + (s.src ? '<s>' + money(s.price * RET) + '</s><em data-bma-u="' + k + '">' + money(s.unit) + '</em>' : '<s>&nbsp;</s><em>&nbsp;</em>') + '</div>';   /* sold out: no $0.00 under OUT; blank lines keep the row heights even */
    }).join('');
    totals(r);
  }
  /* multi-color order (2026-11-24): typed sizes stay with their color. ORDER lives for the page view
     (this script survives loadColor's section swaps) and in sessionStorage, so a reload keeps it too. */
  var PID = (q('[data-bma]') || { getAttribute: function () { return ''; } }).getAttribute('data-bma-pid'), SKEY = 'bma-order:' + PID, ORDER = {};
  try { ORDER = JSON.parse(sessionStorage.getItem(SKEY) || '{}') || {}; } catch (e) { ORDER = {}; }
  function save() { try { sessionStorage.setItem(SKEY, JSON.stringify(ORDER)); } catch (e) {} }
  function curColor() { return colors().filter(function (c) { return c.on; })[0]; }
  function snap() {   /* copy the boxes of the color on screen into ORDER */
    var c = curColor(); if (!c) return;
    var lines = sizes().filter(function (s) { return s.src && (parseInt(s.src.value, 10) || 0) > 0; }).map(function (s) {
      return { id: s.src.getAttribute('data-id'), label: s.label, qty: parseInt(s.src.value, 10), price: s.price, unit: s.unit, tp: s.src.getAttribute('data-tp') || '', max: s.max };
    });
    ORDER = {};   /* 2026-12-14 (Justin): one color per add; switching colors drops the other color's sizes */
    if (lines.length) ORDER[c.name] = { hex: c.hex, bg: c.bg, lines: lines, t: ORDER[c.name] ? ORDER[c.name].t : Date.now() }; else delete ORDER[c.name];
    save();
  }
  function restore(r) {   /* after a color loads, put back what was typed for it earlier */
    var c = curColor(), o = c && ORDER[c.name]; if (!o) return;
    sizes().forEach(function (s) {
      if (!s.src) return;
      var l = o.lines.filter(function (x) { return x.label === s.label; })[0], v = l ? Math.min(l.qty, s.max || l.qty) : 0;
      s.src.value = v ? v : ''; fire(s.src, 'input'); fire(s.src, 'change'); fire(s.src, 'keyup');
    });
  }
  function entries() { return Object.keys(ORDER).map(function (k) { return { name: k, o: ORDER[k] }; }).sort(function (a, b) { return a.o.t - b.o.t; }); }
  var BAR = { inlineOn: true, n: 0 };
  function bar(r, n, ours, ret, cs) {   /* sticky bar: shows once a quantity is in AND the in-page Add to cart is off screen */
    var b = q('[data-bma-bar]', r); if (!b) return;
    if (n !== undefined) {
      BAR.n = n;
      q('[data-bma-barpcs]', b).textContent = n + ' pcs' + (cs > 1 ? ' \u00b7 ' + cs + ' colors' : '');
      q('[data-bma-bartot]', b).textContent = money(ours);
      q('[data-bma-barsave]', b).innerHTML = n ? '<b>You save ' + money(ret - ours) + '</b> vs retail ' + money(ret) : '';
    }
    var on = BAR.n > 0 && !BAR.inlineOn;
    var pv = document.getElementById('PBarNextFrameWrapper'), pvh = pv && pv.offsetHeight ? pv.offsetHeight : 0;   /* theme previews only: sit above Shopify's preview bar, which covers the bottom of the screen */
    b.style.bottom = pvh ? pvh + 'px' : '';
    b.classList.toggle('on', on); b.setAttribute('aria-hidden', on ? 'false' : 'true');
    document.body.classList.toggle('bma-bar-on', on);
    if (on) document.documentElement.style.setProperty('--bma-barh', (b.offsetHeight + pvh) + 'px');
  }
  function drawOrder(r, saveHTML) {
    var box = q('[data-bma-order]', r), cur = curColor(), es = entries();
    if (es.length < 2 && !(es.length === 1 && cur && es[0].name !== cur.name)) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = '<p class="bma-oh">In this order</p>' + es.map(function (e) {
      var n = 0, t = 0; e.o.lines.forEach(function (l) { n += l.qty; t += l.qty * l.unit; });
      var editing = cur && cur.name === e.name, style = e.o.bg ? e.o.bg.replace(/width:[^;]*;?|height:[^;]*;?/g, '') : 'background:#' + e.o.hex;
      return '<div class="bma-ol' + (editing ? ' on' : '') + '"><i style="' + style + '"></i><span class="bma-on"><b>' + e.name.toLowerCase() + '</b> <small>' + e.o.lines.map(function (l) { return l.label + '&nbsp;' + l.qty; }).join(' &middot; ') + '</small></span><span class="bma-ot">' + money(t) + '</span>' +
        (editing ? '<span class="bma-oe">editing</span>' : '<button type="button" class="bma-ob" data-bma-edit="' + e.name.replace(/"/g, '&quot;') + '">Edit</button>') +
        '<button type="button" class="bma-ox" data-bma-del="' + e.name.replace(/"/g, '&quot;') + '" aria-label="Remove ' + e.name.toLowerCase() + '">&times;</button></div>';
    }).join('') + (saveHTML ? '<p class="bma-save has bma-save--order" aria-live="polite">' + saveHTML + '</p>' : '');
  }
  function badges(r) {   /* shirt count on swatches of colors already in the order */
    qa('.bma-s', r).forEach(function (b) {
      var o = ORDER[b.getAttribute('data-bma-c')], n = o ? o.lines.reduce(function (a, l) { return a + l.qty; }, 0) : 0;
      if (n) b.setAttribute('data-n', n > 999 ? '999+' : n); else b.removeAttribute('data-n');
    });
  }
  function totals(r) {
    snap();
    var ss = sizes(), min = 0, minR = 0, n = 0, ret = 0, ours = 0;
    ss.forEach(function (s, k) {
      var u = s.src && q('[data-bma-u="' + k + '"]', r); if (u) u.textContent = money(s.unit);
      if (s.src && s.price && (!min || s.price < min)) { min = s.price; minR = s.price * RET; }
    });
    entries().forEach(function (e) { e.o.lines.forEach(function (l) { n += l.qty; ret += l.qty * l.price * RET; ours += l.qty * l.unit; }); });
    var cs = entries().length, save = q('[data-bma-save]', r), atc = q('[data-bma-atc]', r);
    var saveHTML = n ? '<b>You save ' + money(ret - ours) + '</b> vs retail ' + money(ret) : '';   /* count + total live on the Add to cart button and sticky bar */
    /* one color: savings line sits in the size card; several colors: it moves under the "In this order" rows (drawOrder) */
    if (n && cs < 2) { save.classList.add('has'); save.innerHTML = saveHTML; }
    else { save.classList.remove('has'); save.textContent = ''; }
    if (!atc.classList.contains('is-loading')) atc.textContent = n ? 'Add ' + n + ' to cart · ' + money(ours) : 'Add to cart';
    if (min) { var pr = q('[data-bma-price]', r); q('b', pr).textContent = money(min); q('s', pr).textContent = money(minR); }
    drawOrder(r, cs > 1 ? saveHTML : ''); badges(r); bar(r, n, ours, ret, cs);
  }
  function onQty(r, inp) {
    var s = sizes()[+inp.getAttribute('data-bma-q')]; if (!s || !s.src) return;
    var v = inp.value.replace(/\D/g, '').slice(0, 4), n = parseInt(v, 10) || 0, err = q('[data-bma-err]', r);
    if (s.max > 0 && n > s.max) { n = s.max; v = String(n); err.textContent = 'Only ' + s.max + ' ' + s.label + ' left.'; err.hidden = false; } else err.hidden = true;
    if (inp.value !== v) inp.value = v;
    inp.classList.toggle('has', n > 0);
    s.src.value = n ? n : '';
    fire(s.src, 'input'); fire(s.src, 'change'); fire(s.src, 'keyup');
    totals(r); setTimeout(function () { totals(r); }, 60);   /* tier price relabel runs on keyup */
  }
  function addToCart(r) {
    snap();
    var err = q('[data-bma-err]', r), items = [], bad = [], ca = window.Shopify && Shopify.country === 'CA';
    entries().forEach(function (e) { e.o.lines.forEach(function (l) {
      if (l.max > 0 && l.qty > l.max) bad.push(e.name.toLowerCase() + ' ' + l.label + ' only has ' + l.max + ' in stock.');
      var props = { _tp: (function () { try { return atob(l.tp); } catch (x) { return ''; } })() }; if (ca) props._caInventory = l.max;
      items.push({ id: +l.id, quantity: l.qty, properties: props });
    }); });
    if (bad.length) { err.textContent = bad.join(' '); err.hidden = false; return; }
    if (!items.length) { err.textContent = 'Enter a quantity for at least one size.'; err.hidden = false; var f = q('[data-bma-q]', r); if (f) f.focus(); return; }
    var atc = q('[data-bma-atc]', r), atc2 = q('[data-bma-atc2]', r); atc.classList.add('is-loading'); atc.textContent = 'Adding...'; if (atc2) { atc2.classList.add('is-loading'); atc2.textContent = 'Adding...'; } err.hidden = true;
    /* same request and line properties as the live addToCart() in apparel-variant.liquid, but for every color at once */
    fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify({ items: items }) })
      .then(function (res) { return res.json().then(function (j) { if (!res.ok) throw j; return j; }); })
      .then(function (resp) {
        var added = {}; items.forEach(function (it) { added[String(it.id)] = (added[String(it.id)] || 0) + it.quantity; });
        ORDER = {}; save();
        qa('.apparel-product-child-wrapper input.itemQuantity').forEach(function (i) { i.value = ''; });
        if (typeof window.resetPrices === 'function') { try { window.resetPrices(); } catch (x) {} }
        if (typeof window.refreshCart === 'function') window.refreshCart(undefined, { cartResponse: resp, addedIds: added });
        else { var sb = document.querySelector('[data-js-site-cart-sidebar]'); if (sb && sb.show) sb.show(); }
        document.dispatchEvent(new Event('cart:updated'));
        var r2 = q('[data-bma]'); if (r2) { q('[data-bma-atc]', r2).classList.remove('is-loading'); var b2 = q('[data-bma-atc2]', r2); if (b2) { b2.classList.remove('is-loading'); b2.textContent = 'Add to Cart'; } drawStrip(r2); }
        window.scrollTo({ top: 0, behavior: 'smooth' });   /* BLANKS CLEANUP (Owen 12-15) DO NOT REVERT: back to the top after an add (the toast shows under the header) */
      })
      .catch(function (e) {
        atc.classList.remove('is-loading'); if (atc2) { atc2.classList.remove('is-loading'); atc2.textContent = 'Add to Cart'; } totals(r);
        err.textContent = (e && (e.description || e.message)) || 'Could not add to cart. Please try again.'; err.hidden = false;
      });
  }
  function removeColor(r, name) {
    delete ORDER[name]; save();
    var c = curColor();
    if (c && c.name === name) { sizes().forEach(function (s) { if (s.src && s.src.value) { s.src.value = ''; fire(s.src, 'input'); fire(s.src, 'keyup'); } }); drawStrip(r); }
    else totals(r);
  }

  function mirrorErrors(r) {
    var em = q('.apparel-product-child-wrapper .errorMessages'); if (!em) return;
    new MutationObserver(function () {
      var err = q('[data-bma-err]', r), vis = em.style.display !== 'none' && em.textContent.trim();
      if (vis) { err.textContent = em.innerText.replace(/\s+/g, ' ').trim(); err.hidden = false; q('[data-bma-atc]', r).classList.remove('is-loading'); totals(r); }
    }).observe(em, { attributes: true, childList: true, subtree: true });
  }
  function sizeChart(r) {
    var t = qa('summary, .collapsible-trigger, .accordion__title, [class*="collapsible"] button').filter(function (e) { return /size\s*(chart|guide)|sizing/i.test(e.textContent); })[0];
    var a = q('[data-bma-chart]', r); if (!t) return;
    a.hidden = false;
    a.addEventListener('click', function (e) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); if (t.getAttribute('aria-expanded') !== 'true' && !(t.parentElement && t.parentElement.open)) t.click(); });
  }

  function flagOn() {   /* set in <head> by snippets/blanks-phone-flag (?bma=on) or by the Optimizely variation; ?bma=off wins */
    var d = document.documentElement;
    return d.getAttribute('data-blanks-phone') === 'on' && d.getAttribute('data-bma-force') !== 'off';
  }
  function init() {
    if (!MQ.matches || !flagOn()) return;
    var r = q('[data-bma]');
    if (!r || r.getAttribute('data-w') || !q('.colorOptions .colorOption, .apparel-product-child-wrapper .variantsData')) return;
    r.setAttribute('data-w', '1'); PEND = null;
    if (!(window.CSS && CSS.supports && CSS.supports('selector(:has(*))'))) {   /* iOS < 15.4: same hides without :has() */
      var g = q('.product-gallery'), y = q('.product-text .yotpo-widget-instance'), up = function (el, sel) { while (el && el.parentElement && !el.parentElement.matches(sel)) el = el.parentElement; return el; };
      [g && g.parentElement, q('.product-text > .product__subtitle'), q('.product-text > h1.product__title'), q('.sc-brief') && q('.sc-brief').parentElement,
       y && up(y, '.product-text'), q('.bpdp-cards') && q('.bpdp-cards').parentElement].forEach(function (e) { if (e) e.classList.add('bma-hide'); });
    }
    qa('.mount-product-page h1.product__title, .mount-product-page .product__subtitle').forEach(function (e) { e.classList.add('bma-hide'); });   /* belt and braces: the real title stays hidden on phones wherever a script puts it */
    restore(r); drawSwatches(r, false); drawStrip(r); mirrorErrors(r); sizeChart(r);
    var swEl = q('[data-bma-sw]', r), swT; swEl.addEventListener('scroll', function () { swEdges(r); clearTimeout(swT); swT = setTimeout(function () { swEdges(r); }, 150); }, { passive: true }); swEdges(r); swNudge(r);
    if ('IntersectionObserver' in window) { var io2 = new IntersectionObserver(function (en) { BAR.inlineOn = en[0].isIntersecting; bar(r); }, { threshold: 0 }); io2.observe(q('[data-bma-atc]', r)); }   /* re-check once scrolling stops; w3_bg is pre-set so the lazy loader leaves the class list alone */   /* restore BEFORE drawStrip: drawStrip -> totals -> snap() would save the empty boxes */
    if (document.readyState !== 'complete') window.addEventListener('load', function () { var r2 = q('[data-bma]'); if (r2 === r && q('[data-bma-all]', r).getAttribute('aria-expanded') !== 'true') drawSwatches(r, false); }, { once: true });   /* sortColors() reorders the live swatches by lightness */
    r.addEventListener('click', function (e) {
      var t = e.target.closest('button, a'); if (!t || !r.contains(t)) return;
      if (t.hasAttribute('data-bma-c')) { closeAZ(r); pickColor(r, t.getAttribute('data-bma-c')); }
      else if (t.hasAttribute('data-bma-all')) drawSwatches(r, t.getAttribute('aria-expanded') !== 'true');
      else if (t.hasAttribute('data-bma-azopen')) openAZ(r);
      else if (t.hasAttribute('data-bma-azx')) closeAZ(r);
      else if (t.hasAttribute('data-bma-swr') || t.hasAttribute('data-bma-swl')) { var sw2 = q('[data-bma-sw]', r); sw2.scrollBy({ left: (t.hasAttribute('data-bma-swr') ? 1 : -1) * 45 * 4, behavior: 'smooth' }); }
      else if (t.hasAttribute('data-bma-atc') || t.hasAttribute('data-bma-atc2')) addToCart(r);
      else if (t.hasAttribute('data-bma-edit')) pickColor(r, t.getAttribute('data-bma-edit'));
      else if (t.hasAttribute('data-bma-del')) removeColor(r, t.getAttribute('data-bma-del'));
      else if (t.hasAttribute('data-bma-zoomopen')) openLB(t);
    });
    r.addEventListener('input', function (e) { if (e.target.hasAttribute('data-bma-q')) onQty(r, e.target); });
    /* sizes are typed in the live grid now: keep the button total, savings and sticky bar in step with it */
    var wr = q('.apparel-product-child-wrapper'), wrT;
    if (wr) ['input', 'change', 'keyup', 'click'].forEach(function (ev) { wr.addEventListener(ev, function () { clearTimeout(wrT); wrT = setTimeout(function () { var r2 = q('[data-bma]'); if (r2) totals(r2); }, 80); }); });
    /* tap a size box = select what's in it, so typing replaces the number (iOS drops a focus-time selection, so set it again after the tap) */
    var selAll = function (t) { if (!t.value) return; setTimeout(function () { try { t.setSelectionRange(0, t.value.length); } catch (x) { t.select(); } }, 0); };
    r.addEventListener('focusin', function (e) { if (e.target.hasAttribute('data-bma-q')) { e.target._bmaSel = true; selAll(e.target); } });
    r.addEventListener('pointerup', function (e) { var t = e.target; if (t.hasAttribute && t.hasAttribute('data-bma-q') && t._bmaSel) { t._bmaSel = false; e.preventDefault(); selAll(t); } });
    r.addEventListener('click', function (e) { var t = e.target; if (t.hasAttribute && t.hasAttribute('data-bma-q') && t.value) { try { t.setSelectionRange(0, t.value.length); } catch (x) { t.select(); } } });   /* same tap, right away: a fast first keystroke replaces too */
  }

  window.NTBMA = { init: init };
  var mount = document.querySelector('.mount-product-page');
  if (mount) new MutationObserver(function () { init(); clearTimeout(init.t); init.t = setTimeout(init, 0); }).observe(mount, { childList: true });   /* QA-053: wire the new color box right after the swap, before the next tap is handled (the timer stays as a fallback) */
  if (MQ.addEventListener) MQ.addEventListener('change', init);
  new MutationObserver(init).observe(document.documentElement, { attributes: true, attributeFilter: ['data-blanks-phone', 'data-bma-force'] });   /* safety net if the flag lands late */
})();
