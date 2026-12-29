
(function () {
  var THRESHOLD = 5900; /* cents */
  var IS_SANMAR = false; /* sanmar-tagged products track their own bucket */
  var _cartTotal = 0; /* cached cart blanks total in cents */

  function getLocalTotal() {
    var total = 0;
    document.querySelectorAll('input.itemQuantity').forEach(function(inp) {
      var qty = parseInt(inp.value) || 0;
      var price = parseInt(inp.getAttribute('data-price')) || 0;
      total += qty * price;
    });
    return total;
  }

  /* Same result as text.innerHTML = html. When only the dollar amount differs, the amount's
     text node is edited in place instead of rebuilding the line (a rebuild re-styles the page). */
  function setShipHtml(text, html, amount) {
    if (text.innerHTML === html) return;
    var amt = amount != null && text.querySelector('.fs-card__amount');
    var c = amt && amt.firstChild;
    if (c && c === amt.lastChild && c.nodeType === 3) {
      var was = c.nodeValue;
      c.nodeValue = amount;
      if (text.innerHTML === html) return;
      c.nodeValue = was;
    }
    text.innerHTML = html;
  }

  function updateBar(cartCents) {
    var el     = document.getElementById('pdp-free-shipping-blanks');
    var fill   = document.getElementById('pdp-ship-bar-fill');
    var text   = document.getElementById('pdp-ship-text');
    if (!el || !fill || !text) return;

    var combined = cartCents + getLocalTotal();
    var pct      = Math.min(100, Math.round(combined / THRESHOLD * 100));

    /* update the custom element attr so component-shipping-notice.js stays in sync */
    /* (perf: every write below is skipped when it would not change anything; see __ntSetText) */
    if (el.getAttribute('data-cart-total') !== String(combined)) el.setAttribute('data-cart-total', combined);

    /* also drive the bar directly so it updates even without MutationObserver support */
    if (fill.style.width !== pct + '%') fill.style.width = pct + '%';

    var bucketSuffix = IS_SANMAR ? ' on <strong>Manufacturer Direct</strong>' : ' on <strong>Ninja Blanks</strong>';
    if (combined >= THRESHOLD) {
      setShipHtml(text, '<strong>Free Shipping</strong> Unlocked' + bucketSuffix);
    } else {
      var remaining = (THRESHOLD - combined) / 100;
      var dollars   = Math.floor(remaining);
      var cents     = Math.round((remaining - dollars) * 100);
      var formatted = '$' + dollars + '.' + (cents < 10 ? '0' : '') + cents;
      setShipHtml(text, 'Add <strong class="fs-card__amount">' + formatted + '</strong> for <strong>Free Shipping</strong>' + bucketSuffix, formatted);
    }
  }

  function fetchCartAndUpdate() {
    fetch('?section_id=helper-blanks-freeship')
      .then(function(r) { return r.text(); })
      .then(function(html) {
        var tmp = document.createElement('div');
        tmp.innerHTML = html;
        var el = tmp.querySelector('[data-pdp-blanks-freeship-helper]');
        var totalAttr = IS_SANMAR ? 'data-sanmar-total' : 'data-blanks-total';
        _cartTotal = el ? parseInt(el.getAttribute(totalAttr)) || 0 : 0;
        updateBar(_cartTotal);
      })
      .catch(function() { updateBar(0); });
  }

  /* initial load */
  fetchCartAndUpdate();

  /* update on every stepper click / qty input change */
  document.addEventListener('input', function(e) {
    if (e.target && e.target.classList.contains('itemQuantity')) {
      updateBar(_cartTotal);
    }
  });

  /* re-fetch after successful Add to Cart */
  document.addEventListener('cart:updated', fetchCartAndUpdate);
  document.addEventListener('cart:add', fetchCartAndUpdate);
  /* hook into the ajax success used by addToCart() in this file */
  var _origATC = window.addToCart;
  if (typeof _origATC === 'function') {
    window.addToCart = function() {
      _origATC.apply(this, arguments);
      setTimeout(fetchCartAndUpdate, 1500);
    };
  }
}());
