
  // BLANKSAB (2026-12-15): Owen's COLOR SPEED work (from his 2026-12-02 staging theme). On for EVERY shopper,
  // A and B alike (Justin 12-15: A and B match except the size steppers, which stay B only).
  // A color's section is fetched ahead when the shopper hovers (100ms) or presses a swatch and kept for a
  // minute, so the pick swaps in with no wait. loadColor() below uses the same cache.
  (function () {
    if (window.__ntGetColorSection) return;
    var cache = {}, TTL = 60000;
    function b() { return true; }   /* color speed is on for A and B (Justin 12-15) */
    window.__ntGetColorSection = function (u) {
      var hit = cache[u];
      if (hit && Date.now() - hit.t < TTL) return hit.p;
      var p = fetch(u, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('section ' + r.status);
        return r.text();
      });
      cache[u] = { p: p, t: Date.now() };
      p.catch(function () { delete cache[u]; });
      return p;
    };
    function prefetch(a) {
      if (!a || !b()) return;
      var m = /loadColor\('([^']+)'/.exec(a.getAttribute('onclick') || '');
      var s = document.querySelector('.mount-product-page[id^="shopify-section-"]');
      if (!m || !s) return;
      var u = m[1] + (m[1].indexOf('?') > -1 ? '&' : '?') + 'section_id=' + encodeURIComponent(s.id.replace('shopify-section-', ''));
      window.__ntGetColorSection(u).catch(function () {});
    }
    var hoverTimer = null;
    document.addEventListener('mouseover', function (e) {
      if (!b()) return;
      var a = e.target.closest && e.target.closest('.mount-product-page .colorOptions .colorOption');
      clearTimeout(hoverTimer);
      if (a) hoverTimer = setTimeout(function () { prefetch(a); }, 100);
    });
    /* The phone layout (snippets/blanks-mobile-atf.liquid) draws its own swatches and A to Z rows ([data-bma-c] = color
       name) and clicks the matching .colorOption for the shopper. Start the fetch on the press there too (rescope 12-15).
       Nothing in that layout is changed; this only reads the color name. */
    function fromPhoneSwatch(t) {
      var s = t && t.closest && t.closest('.bma [data-bma-c]'); if (!s) return null;
      var name = s.getAttribute('data-bma-c'), all = document.querySelectorAll('.mount-product-page .colorOptions .colorOption');
      for (var i = 0; i < all.length; i++) if (all[i].getAttribute('data-colorname') === name) return all[i];
      return null;
    }
    ['touchstart', 'mousedown'].forEach(function (type) {
      document.addEventListener(type, function (e) {
        if (b()) prefetch((e.target.closest && e.target.closest('.mount-product-page .colorOptions .colorOption')) || fromPhoneSwatch(e.target));
      }, { passive: true });
    });
  })();

  function loadColor(url,colorName) {
    console.log("loadColor: " + url + ", colorName: " + colorName)

    // Perf (INP): keep the Yotpo star rating that is already drawn near the title
    // (instance 447610) so it can be moved into the swapped-in markup below,
    // instead of re-initialising every Yotpo widget on the page. Same product,
    // so the rating is the same for every colour.
    var _ntYotpo = {};
    $('.mount-product-page .yotpo-widget-instance[data-yotpo-instance-id]').each(function () {
      if (this.childElementCount) _ntYotpo[this.getAttribute('data-yotpo-instance-id')] = this;
    });

    /*
    $(".colorOption svg").hide();
    $(".colorOption .colorButton").removeClass("outline-rush-blue-500");
    $(".colorOption button").removeClass("outline-transparent");
    $(".colorOption button").addClass("outline-transparent");
    
    const $el = $(".colorOption[data-colorname='" + colorName + "']");    
    $(".colorButton",$el).addClass("outline-rush-blue-500")
    $(".colorButton",$el).removeClass("outline-transparent")    
    $(".colorButton",$el).hide();
    setTimeout(function () {
      $(".colorButton",$el).show();
    },1)
    $("svg",$el).show();
    */

    // BLANKSAB color speed (A and B, Justin 12-15): show the pick right away (ring + check); the section swap below redraws it for real.
    var _ntB = true;
    if (_ntB) {
      var $ntAll = $('.mount-product-page .colorOptions .colorOption');
      var $ntPick = $ntAll.filter(function () { return this.getAttribute('data-colorname') === colorName; });
      if ($ntPick.length) {
        $ntAll.find('.colorButton').removeClass('outline-rush-blue-500').addClass('outline-transparent').attr('aria-pressed', 'false');
        $ntAll.find('.colorButton svg').hide();
        $ntPick.find('.colorButton').removeClass('outline-transparent').addClass('outline-rush-blue-500').attr('aria-pressed', 'true');
        $ntPick.find('.colorButton svg').show();
      }
    }
    
    const helperUrl = `/pages/blanks-pdp-helper?variant=${encodeURIComponent(colorName)}_0_gildan-g500`
    console.log("Loading helper URL " + helperUrl)
    
    // BLANKSMOBILE (2026-11-27) DO NOT REVERT: the section swap below replaces the phone color
    // scroller with a new one that starts at the far left, so the tapped color jumped out of view.
    // Phones only (the same 749px breakpoint that makes the colors a scroller), control only
    // (off when the B arm flag is on). See .claude/rules/blanks-mobile-scroll.md.
    var _ntKeepSwatch = window.matchMedia && window.matchMedia('(max-width: 749px)').matches && document.body.classList.contains('template-product-blanks') && !(document.documentElement.getAttribute('data-blanks-phone') === 'on' && document.documentElement.getAttribute('data-bma-force') !== 'off');
    var _ntOldSwatches = _ntKeepSwatch ? document.querySelector('.mount-product-page .colorOptions') : null;
    var _ntSwatchLeft = _ntOldSwatches ? _ntOldSwatches.scrollLeft : 0;
    window.history.replaceState(null, null, url);
    // Perf (CWV P2 #4): fetch only the main product section through the Section
    // Rendering API instead of the whole ~2.7 MB page. The section response is the
    // same .mount-product-page wrapper and markup the full page carries, so the
    // .load() selector below swaps exactly the same nodes. Falls back to the full
    // page if the section id cannot be read.
    var _ntMount = document.querySelector('.mount-product-page[id^="shopify-section-"]');
    var _ntSectionId = _ntMount ? _ntMount.id.replace('shopify-section-', '') : '';
    var _ntFetchUrl = _ntSectionId
      ? url + (url.indexOf('?') > -1 ? '&' : '?') + 'section_id=' + encodeURIComponent(_ntSectionId)
      : url;
    //$('#hf_productStyle').parent().load(helperUrl + ' .main-content', function() { 
    // Swap the wrapper's CHILDREN (' > *'). Loading ' .mount-product-page' put a
    // second wrapper inside the first, so from the second colour tap on this
    // callback ran once per wrapper (twice) and bound every listener twice.
    // BLANKSAB: the callback is named so the B version can run the very same steps after its own swap.
    var _ntAfterSwap = function() {
      // Put the already-drawn star rating back (no Yotpo requests, no 30px jump).
      // Only if it had not drawn yet, start just that widget. The reviews and Q&A
      // widgets sit outside this section and are left alone.
      $('.mount-product-page .yotpo-widget-instance[data-yotpo-instance-id]').each(function () {
        var _id = this.getAttribute('data-yotpo-instance-id'), _old = _ntYotpo[_id];
        if (_old && _old !== this && !_old.isConnected) {
          this.parentNode.replaceChild(_old, this);
        } else if (!_old && window.yotpoWidgetsContainer && typeof window.yotpoWidgetsContainer.initWidget === 'function') {
          try { window.yotpoWidgetsContainer.initWidget(_id, this); } catch (e) {}
        }
      });
      document.dispatchEvent(new Event('cart:updated'));
      sortColors();
      // BLANKSMOBILE: put the new color scroller where the shopper left the old one (same task as the swap, so it never paints at the start).
      if (_ntSwatchLeft) {
        var _ntNewSwatches = document.querySelector('.mount-product-page .colorOptions');
        if (_ntNewSwatches) {
          _ntNewSwatches.scrollLeft = _ntSwatchLeft;
          var _ntWrap = _ntNewSwatches.closest('.colorOptions-wrap');
          if (_ntWrap) {   /* same edge fades the scroller shows when scrolled by hand */
            _ntWrap.classList.toggle('is-scrolled', _ntNewSwatches.scrollLeft > 0);
            _ntWrap.classList.toggle('is-at-end', _ntNewSwatches.scrollLeft + _ntNewSwatches.clientWidth >= _ntNewSwatches.scrollWidth - 5);
          }
        }
      }
      refreshItemPrices();
      const popupOverlay = document.querySelector(".popup-overlay");
      const closeButton = document.querySelector(".close-button");
      if (closeButton) {
        closeButton.addEventListener("click", function () {
          popupOverlay.classList.add("popup-overlay-hidden");
        });
      }
      
      // Perf (CWV P2 #4): the zip lookup that used to run here is dropped.
      // collectionItemsLoaded() below already sets the zip (saved zip, or 78701)
      // and runs estimateDeliveryDate(), so the saved-zip branch was a duplicate
      // POST, and the http:// ipwhois.pro call is mixed content that the browser
      // blocks on https.
      // Bind updatePrices()' input listeners once for the swapped-in inputs.
      // It used to be called from every keyup, which stacked one more input
      // listener (and one more /cart.js fetch per keystroke) on each key press.
      updatePrices();
      $(".itemQuantity").on("keyup", function () {
        refreshItemPrices();
        estimateDeliveryDateRefreshPending = true;
      })
            const directionWrapper = document.querySelector(".getDirectionWrapperInner");
      if (directionWrapper) {
        directionWrapper.addEventListener("click", () => {
          const locationPermissionDenied = window.localStorage.getItem("locationPermissionDenied");
          if (locationPermissionDenied === "true") {
            showError("Location services are required to get your current zip code. Please enable location services in your browser.");
          } else {
            requestLocationAccess();
          }
        });
      }

      collectionItemsLoaded();
      resetPrices();
      $(function(){
        setupThumbnailNavigation();
      });
      if (window.__ntBlanksB) window.__ntBlanksB.marks();   /* BLANKSAB: grey 0 in the new steppers (B only) */
    };
    if (!_ntB) {
      // Today's page (control): unchanged.
      $('.mount-product-page').load(_ntFetchUrl + ' .mount-product-page > *', _ntAfterSwap);
    } else {
      // BLANKSAB (B version only), Owen's COLOR SPEED: take the section from the hover/press cache (or fetch it
      // now), swap its children into the one wrapper, mount the Favorite heart in the same frame, then run the
      // same steps as above. A token drops a slower response when a newer color was picked meanwhile.
      // BLANKS CLEANUP (Owen 12-15, A and B, phone + desktop) DO NOT REVERT: no flicker on a color swap.
      //  1. The new color's photos load BEFORE the swap (at most 700 ms), so the old photo stays up instead of a
      //     blank box; desktop gallery figures start as .lazyloaded so they skip the 350 ms fade-in from 0.
      //     (The phone color box redraws itself right after the swap: its own MutationObserver, QA-053 #1569.)
      //  2. Stylesheets <link>ed INSIDE the section (the upload box's __blanksUploadHelper.css) get a lasting copy
      //     in <head> before the first swap. Swapping removes and re-adds the in-section <link>, and the browser
      //     could paint a frame without its rules (both upload-box images at full size, the page ~1200 px taller).
      //     The in-section copy still comes later in the cascade, so once loaded nothing changes.
      var _ntSwapToken = (window.__ntColorSwapToken = (window.__ntColorSwapToken || 0) + 1);
      var _ntKeepCss = [];
      Array.prototype.forEach.call(document.querySelectorAll('.mount-product-page link[rel="stylesheet"]'), function (l) {
        var h = l.getAttribute('href'), kept = document.head.querySelectorAll('link[data-nt-keep]');
        if (!h) return;
        for (var i = 0; i < kept.length; i++) if (kept[i].getAttribute('data-nt-keep') === h) return;
        var k = document.createElement('link'); k.rel = 'stylesheet'; k.href = h; k.setAttribute('data-nt-keep', h);
        _ntKeepCss.push(new Promise(function (ok) { k.onload = k.onerror = ok; }));
        document.head.appendChild(k);
      });
      var _ntWarm = function (root) {
        var d = document.documentElement;
        var phone = d.getAttribute('data-blanks-phone') === 'on' && d.getAttribute('data-bma-force') !== 'off' && window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
        var imgs = Array.prototype.slice.call(root.querySelectorAll(phone ? '.bma-photo img' : '.product-gallery img, .product-gallery__thumbnails-holder img'))
          .filter(function (i) { return i.getAttribute('src'); }).slice(0, 10);
        var ready = {}, jobs = {};
        imgs.forEach(function (i) {
          var src = i.getAttribute('src'); if (jobs[src]) return;
          var im = new Image(); im.src = src;
          jobs[src] = (im.decode ? im.decode() : new Promise(function (ok, no) { im.onload = ok; im.onerror = no; }))
            .then(function () { ready[src] = true; }, function () {});
        });
        var all = Object.keys(jobs).map(function (k) { return jobs[k]; }).concat(_ntKeepCss);
        return Promise.race([Promise.all(all), new Promise(function (ok) { setTimeout(ok, 700); })]).then(function () {
          imgs.forEach(function (i) {
            if (!ready[i.getAttribute('src')]) return;   /* still loading: leave it to the normal lazy fade */
            i.removeAttribute('loading');
            var f = i.parentNode; if (f && f.classList && f.classList.contains('lazy-image')) f.classList.add('lazyloaded');
          });
        });
      };
      window.__ntGetColorSection(_ntFetchUrl).then(function (html) {
        if (_ntSwapToken !== window.__ntColorSwapToken) return;
        var $fresh = $('<div>').append($.parseHTML(html)).find('.mount-product-page').first();
        if (!$fresh.length) { window.location.href = url; return; }
        _ntWarm($fresh[0]).then(function () {
          if (_ntSwapToken !== window.__ntColorSwapToken) return;   /* a newer color was picked while photos loaded */
          $('.mount-product-page').first().html($fresh.children());
          if (window.NTFav && typeof window.NTFav.scan === 'function') { try { window.NTFav.scan(); } catch (e) {} }
          _ntAfterSwap();
        });
      }, function () { window.location.href = url; });
    }
  }
