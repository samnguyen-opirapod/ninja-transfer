
  // Perf (CWV P2 #4): one shared, debounced /cart.js read for the tier-price code
  // below. Every caller used to fetch /cart.js on its own (2-3 per keystroke, one
  // per size input on load). Calls made within 150 ms of each other now share one
  // request, and their callbacks run in the order they were made, so the last
  // write wins exactly as before. Tier math and prices are unchanged.
  window.__ntBlanksCartTotal = window.__ntBlanksCartTotal || (function () {
    var queue = [];
    var timer = null;
    function flush() {
      timer = null;
      var callbacks = queue;
      queue = [];
      fetch('/cart.js')
        .then(function (response) { return response.json(); })
        .then(function (data) {
          var totalOriginalPrice = data.total_price;
          callbacks.forEach(function (cb) {
            try { cb(totalOriginalPrice); } catch (error) { console.error('Error fetching cart data:', error); }
          });
        })
        .catch(function (error) { console.error('Error fetching cart data:', error); });
    }
    return function (callback) {
      queue.push(callback);
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, 150);
    };
  })();

  // Perf (INP, blanks qty typing): this page carries body-level :has() rules, so ANY class,
  // inline-style or child-node change on the page re-styles the whole document (~2,800
  // elements: ~17 ms on a fast laptop, 70-150 ms on a phone). The tier-price code below used
  // to make such writes after every keystroke even when nothing changed (the active tier
  // row was removed and re-added; button/price text was replaced with a new text node).
  // These helpers produce exactly the same DOM, but skip a write that changes nothing and
  // change text in place (a text-node edit does not trigger the :has() re-style).
  window.__ntSetText = window.__ntSetText || function (el, text) {
    if (!el) return;
    text = String(text);
    var c = el.firstChild;
    if (c && c === el.lastChild && c.nodeType === 3) {
      if (c.nodeValue !== text) {
        if (text === '') el.textContent = ''; else c.nodeValue = text;
      }
      return;
    }
    if (!c && text === '') return;
    el.textContent = text;
  };
  window.__ntSetActiveTierRow = window.__ntSetActiveTierRow || function (tierLevel) {
    // Same end state as $('.tierPricingBulkGridTable .tierRow').removeClass('active') followed by
    // $('.tierPricingBulkGridTable .tier' + tierLevel).addClass('active') (when tierLevel > 0).
    var on = tierLevel > 0 ? document.querySelectorAll('.tierPricingBulkGridTable .tier' + tierLevel) : [];
    var onSet = [];
    for (var i = 0; i < on.length; i++) onSet.push(on[i]);
    document.querySelectorAll('.tierPricingBulkGridTable .tierRow').forEach(function (row) {
      if (onSet.indexOf(row) === -1 && row.classList.contains('active')) row.classList.remove('active');
    });
    onSet.forEach(function (el) { if (!el.classList.contains('active')) el.classList.add('active'); });
  };

  let lastAddToCartTime = 0;
  function addToCart () {
    const curTime = new Date().getTime();
    console.log("AddToCartDetails: lastAddToCartTime=" + lastAddToCartTime + ", curTime=" + curTime + ", diff=" + (curTime - lastAddToCartTime))
    if (lastAddToCartTime > 0 && (curTime - lastAddToCartTime) <= 3000) {
      console.log("addtoCart DISALLOWED")
      return; // prevent multiple AddToCarts from being called within x ms
    }
    lastAddToCartTime = curTime;

    console.log("addToCart called")
    $(".errorMessages").hide();
    const itemsToAdd = [];
    const errorMessages = [];
    $(".itemQuantity").each(function () {
      var id = $(this).attr("data-id");
      var label = $(this).attr("data-label");
      var quantity = parseInt($(this).val());
      var quantityMax = parseInt($(this).attr("data-max"));
      var tp = atob($(this).attr("data-tp"));
      const properties = {
        //'Color': $("#hf_productColor").val(),
        
        '_tp': tp
      }
      console.log("Adding line item properties");
      console.log(JSON.stringify(properties,null,2))
      $(this).css("border","1px solid #e0e0e0")
      if (quantity > 0) {
        if (quantity > quantityMax) {
          errorMessages.push(`Size ${label} only has ${quantityMax} items in stock.`)
          $(this).css("border","2px solid #ff0000")
        }
        else {
          itemsToAdd.push({ id, quantity, properties });
        }
      }
    });

    if (errorMessages.length == 0 && itemsToAdd.length == 0) {
      errorMessages.push("No quantities chosen")
    }

    if (errorMessages.length) {
      $(".errorMessages").show();
      $(".errorMessages .errorList").html("<li>"+errorMessages.join("</li><li>")+"</li>");
    }
    else if (itemsToAdd.length) {
      console.log("Adding items to cart: " + JSON.stringify(itemsToAdd))
      $(".addToCartSection button").addClass("working");

      $.ajax({
        type: "POST",
        url: '/cart/add.js',
        data: { items: itemsToAdd },
        dataType: 'json',
        success: function (response) {
          var _addedIds = {};
          for (var i = 0; i < itemsToAdd.length; i++) {
            _addedIds[String(itemsToAdd[i].id)] = itemsToAdd[i].quantity;
          }
          if (typeof window.refreshCart === 'function') {
            window.refreshCart(undefined, { cartResponse: response, addedIds: _addedIds });
          } else {
            var sidebarEl = document.querySelector('[data-js-site-cart-sidebar]');
            if (sidebarEl) sidebarEl.show();
          }
          $(".addToCartSection button").removeClass("working");
          $(".itemQuantity").val("");
          var _btnEl = document.querySelector('.addToCartSection button .button__text');
          if (_btnEl) _btnEl.textContent = ' Add To Cart ';
          resetPrices();
          // BLANKSMOBILE (2026-11-27) + BLANKS CLEANUP (Owen 12-15) DO NOT REVERT: after a successful add, go back to
          // the top of the page, at EVERY width (was phones only). The phone layout (data-blanks-phone) has its own
          // Add to cart in snippets/blanks-mobile-atf.liquid, which scrolls up itself. See .claude/rules/blanks-mobile-scroll.md.
          if (document.body.classList.contains('template-product-blanks') && !(document.documentElement.getAttribute('data-blanks-phone') === 'on' && document.documentElement.getAttribute('data-bma-force') !== 'off')) window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        error: function (response) {
          console.log("Could not add items: " + response);
          $(".errorMessages").show();
          $(".errorMessages .errorList").html("<li>An error has occurred.  Please try again.</li>");
        }
      });
    }
  }

  function initColors () {
    
  }

  function refreshItemPrices() {
    getCartTotalOriginalPrice(function(cartTotal) {
        let formTotalOriginal = 0;
        $(".itemQuantity").each(function () {
            const $itemQuantity = $(this);
            const quantity = parseInt($itemQuantity.val());
            if (!isNaN(quantity)) {
                const originalPrice = parseInt($itemQuantity.attr("data-price"));
                formTotalOriginal += originalPrice * quantity;
            }
        });

        const virtualTotal = (cartTotal + formTotalOriginal) / 100;
        let tierLevel = 0;
        if (virtualTotal >= 3800) tierLevel = 7;
        else if (virtualTotal >= 1750) tierLevel = 6;
        else if (virtualTotal >= 1000) tierLevel = 5;
        else if (virtualTotal >= 500) tierLevel = 4;
        else if (virtualTotal >= 250) tierLevel = 3;
        else if (virtualTotal >= 150) tierLevel = 2;
        else if (virtualTotal >= 99) tierLevel = 1;

        window.__ntSetActiveTierRow(tierLevel);

        $(".itemQuantity").each(function () {
            const $itemQuantity = $(this);
            let itemPrice = parseInt($itemQuantity.attr("data-price"));
            if (tierLevel > 0) {
                const itemTierLevels = $itemQuantity.attr("data-tiers").split(',');
                if (itemTierLevels.length == 7) itemPrice = parseInt(itemTierLevels[tierLevel - 1]);
            }
            const labelHtml = "$" + (parseFloat(itemPrice) / 100.0).toFixed(2);
            $(".label-price", $itemQuantity.parent()).each(function () {
                if (this.innerHTML !== labelHtml) $(this).html(labelHtml);
            });
        });
    });
  }

  function getCartTotalOriginalPrice(callback) {
      window.__ntBlanksCartTotal(callback);
  }

  initColors()

  let estimateDeliveryDateRefreshPending = false;
  function checkEstimateDeliveryDateRefreshPending () {
    if (estimateDeliveryDateRefreshPending) {
      estimateDeliveryDateRefreshPending = false;
      estimateDeliveryDate();
    }
    setTimeout(checkEstimateDeliveryDateRefreshPending, 1000);
  }

  function updateButtonTotal() {
    var totalQty = 0;
    var formTotalOriginal = 0;
    $(".itemQuantity").each(function() {
      var qty = parseInt($(this).val()) || 0;
      if (qty > 0) {
        totalQty += qty;
        formTotalOriginal += parseInt($(this).attr("data-price")) * qty;
      }
    });
    var btnText = document.querySelector('.addToCartSection button .button__text');
    if (!btnText) return;
    if (totalQty === 0) {
      window.__ntSetText(btnText, ' Add To Cart ');
      return;
    }
    getCartTotalOriginalPrice(function(cartTotal) {
      var virtualTotal = (cartTotal + formTotalOriginal) / 100;
      var tierLevel = 0;
      if (virtualTotal >= 3800) tierLevel = 7;
      else if (virtualTotal >= 1750) tierLevel = 6;
      else if (virtualTotal >= 1000) tierLevel = 5;
      else if (virtualTotal >= 500) tierLevel = 4;
      else if (virtualTotal >= 250) tierLevel = 3;
      else if (virtualTotal >= 150) tierLevel = 2;
      else if (virtualTotal >= 99) tierLevel = 1;
      var totalPrice = 0;
      $(".itemQuantity").each(function() {
        var qty = parseInt($(this).val()) || 0;
        if (qty > 0) {
          var itemPrice = parseInt($(this).attr("data-price"));
          if (tierLevel > 0) {
            var tiers = $(this).attr("data-tiers").split(',');
            if (tiers.length === 7) itemPrice = parseInt(tiers[tierLevel - 1]);
          }
          totalPrice += qty * itemPrice;
        }
      });
      var totalDollars = (totalPrice / 100).toFixed(2);
      window.__ntSetText(btnText, 'Add ' + totalQty + ' item' + (totalQty !== 1 ? 's' : '') + ' \u2014 $' + totalDollars);
    });
  }

  $(".itemQuantity").on("keyup", function () {
    refreshItemPrices();
    updateButtonTotal();
    // estimateDeliveryDateRefreshPending = true;
  })
  refreshItemPrices();
  checkEstimateDeliveryDateRefreshPending();
  function updatePrices() {
    const inputs = document.querySelectorAll('input.itemQuantity');

    inputs.forEach(input => {
        input.addEventListener('input', () => {
            function getCartTotalOriginalPrice(callback) {
                window.__ntBlanksCartTotal(callback);
            }

            getCartTotalOriginalPrice(function(cartTotalActual) {
                const cartTotal = cartTotalActual;
                const enteredQuantity = parseFloat(input.value) || 0;
                let variantPrice = parseFloat(input.getAttribute('data-price'));
                let actualPrice = parseFloat(input.getAttribute('data-variant-price'));

                const newPrice = (enteredQuantity * variantPrice);
                const virtualTotal = (cartTotal + newPrice) / 100;
                let tierLevel = 0;

                if (virtualTotal >= 3800) tierLevel = 7;
                else if (virtualTotal >= 1750) tierLevel = 6;
                else if (virtualTotal >= 1000) tierLevel = 5;
                else if (virtualTotal >= 500) tierLevel = 4;
                else if (virtualTotal >= 250) tierLevel = 3;
                else if (virtualTotal >= 150) tierLevel = 2;
                else if (virtualTotal >= 99) tierLevel = 1;

                if (tierLevel > 0) {
                    const itemTierLevels = input.getAttribute("data-tiers").split(',');
                    if (itemTierLevels.length === 7) variantPrice = parseInt(itemTierLevels[tierLevel - 1], 10);
                }

                const currentPriceSpan = input.nextElementSibling.querySelector('span.money');
                if (currentPriceSpan) {
                    if (enteredQuantity <= 0 && cartTotal <= 0) {
                        window.__ntSetText(currentPriceSpan, `$${actualPrice}`);
                    } else if (cartTotal > 0 && enteredQuantity <= 0){
                      const newCartTotal = cartTotal / 100
                      let newTierLevel = 0;
                      if (newCartTotal >= 3800) newTierLevel = 7;
                      else if (newCartTotal >= 1750) newTierLevel = 6;
                      else if (newCartTotal >= 1000) newTierLevel = 5;
                      else if (newCartTotal >= 500) newTierLevel = 4;
                      else if (newCartTotal >= 250) newTierLevel = 3;
                      else if (newCartTotal >= 150) newTierLevel = 2;
                      else if (newCartTotal >= 99) newTierLevel = 1;
                      if (newTierLevel > 0) {
                          const itemTierLevels = input.getAttribute("data-tiers").split(',');
                          if (itemTierLevels.length === 7) variantPrice = parseInt(itemTierLevels[newTierLevel - 1], 10);                        
                      }
                      const formattedPrice = (variantPrice / 100).toFixed(2);
                      window.__ntSetText(currentPriceSpan, `$${formattedPrice}`);
                    } else {
                        const formattedPrice = (variantPrice / 100).toFixed(2);
                        window.__ntSetText(currentPriceSpan, `$${formattedPrice}`);
                    }
                }

                inputs.forEach(otherInput => {
                    if (otherInput !== input) {
                        let otherVariantPrice = parseFloat(otherInput.getAttribute('data-price'));
                        let otherVariantActualPrice = parseFloat(otherInput.getAttribute('data-variant-price'));
                        const otherNewPrice = (enteredQuantity * otherVariantPrice);
                        const virtualTotal = (cartTotal + otherNewPrice) / 100;
                        let tierLevel = 0;

                        if (virtualTotal >= 3800) tierLevel = 7;
                        else if (virtualTotal >= 1750) tierLevel = 6;
                        else if (virtualTotal >= 1000) tierLevel = 5;
                        else if (virtualTotal >= 500) tierLevel = 4;
                        else if (virtualTotal >= 250) tierLevel = 3;
                        else if (virtualTotal >= 150) tierLevel = 2;
                        else if (virtualTotal >= 99) tierLevel = 1;

                        if (tierLevel > 0) {
                            const itemTierLevels = otherInput.getAttribute("data-tiers").split(',');
                            if (itemTierLevels.length === 7) otherVariantPrice = parseInt(itemTierLevels[tierLevel - 1], 10);
                        }

                        const otherPriceSpan = otherInput.nextElementSibling.querySelector('span.money');
                        if (otherPriceSpan) {
                            if (enteredQuantity <= 0 && cartTotal <= 0) {
                                window.__ntSetText(otherPriceSpan, `$${otherVariantActualPrice}`);
                            } else if (cartTotal > 0 && enteredQuantity <= 0) {
                              const newCartTotal = cartTotal / 100
                              let newTierLevel = 0;
                              if (newCartTotal >= 3800) newTierLevel = 7;
                              else if (newCartTotal >= 1750) newTierLevel = 6;
                              else if (newCartTotal >= 1000) newTierLevel = 5;
                              else if (newCartTotal >= 500) newTierLevel = 4;
                              else if (newCartTotal >= 250) newTierLevel = 3;
                              else if (newCartTotal >= 150) newTierLevel = 2;
                              else if (newCartTotal >= 99) newTierLevel = 1;
                              if (newTierLevel > 0) {
                                  const itemTierLevels = otherInput.getAttribute("data-tiers").split(',');
                                  if (itemTierLevels.length === 7) otherVariantPrice = parseInt(itemTierLevels[newTierLevel - 1], 10);                        
                              }
                              const formattedPrice = (otherVariantPrice / 100).toFixed(2);
                              window.__ntSetText(otherPriceSpan, `$${formattedPrice}`);
                            } else {
                                const formattedPrice = (otherVariantPrice / 100).toFixed(2);
                                window.__ntSetText(otherPriceSpan, `$${formattedPrice}`);
                            }
                        }
                    }
                });
            });
        });
    });
  }

  updatePrices(); 
  resetPrices();
  
    collectionItemsLoaded();
  
  function resetPrices() {
    document.querySelectorAll('.itemQuantity').forEach(input => {

      function getCartTotalOriginalPrice(callback) {
          window.__ntBlanksCartTotal(callback);
          }

          getCartTotalOriginalPrice(function(cartTotalActual) {
            const cartTotal = cartTotalActual;
            let variantPrice = parseFloat(input.getAttribute('data-price'));
            const nextLabel = input.nextElementSibling;

            const newCartTotal = cartTotal / 100;
            let newTierLevel = 0;
            if (newCartTotal >= 3800) newTierLevel = 7;
            else if (newCartTotal >= 1750) newTierLevel = 6;
            else if (newCartTotal >= 1000) newTierLevel = 5;
            else if (newCartTotal >= 500) newTierLevel = 4;
            else if (newCartTotal >= 250) newTierLevel = 3;
            else if (newCartTotal >= 150) newTierLevel = 2;
            else if (newCartTotal >= 99) newTierLevel = 1;
            if (newTierLevel > 0) {
                const itemTierLevels = input.getAttribute("data-tiers").split(',');
                if (itemTierLevels.length === 7) variantPrice = parseInt(itemTierLevels[newTierLevel - 1], 10);                        
            }
          if (cartTotal <= 0 ){
            const pricePerUnit = parseFloat(input.getAttribute('data-variant-price'));
            if (nextLabel && nextLabel.tagName === 'LABEL') {
                const priceSpan = nextLabel.querySelector('.money');
                if (priceSpan) {
                    window.__ntSetText(priceSpan, `$${pricePerUnit}`);
                }
            }                
          } else {
            if (nextLabel && nextLabel.tagName === 'LABEL') {
                const priceSpan = nextLabel.querySelector('.money');
                const formattedPrice = (variantPrice / 100).toFixed(2);
                if (priceSpan) {
                    window.__ntSetText(priceSpan, `$${formattedPrice}`);
                }
            }
          }
        })
    });
  }
