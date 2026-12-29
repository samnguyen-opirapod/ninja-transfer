
  var __cartreward = 0;
  var qty_field = 1;
  var _bysize = 0;
  var _dyn_price =2124;
    $(function(){
      
      if(document.querySelector('.customQtyFile__qty')){
        qty_field = document.querySelector('.customQtyFile__qty').value;  
      }

      
        $(document).on("input keyup change", ".widthHeight__value", function () {
          _qtyupdate();
        });
        
        $(document).on("input keyup change", ".customQtyFile__qty", function () {
          _qtyupdate();
        });
      

      $(".product__quantity").on("keyup",function(){
        if (typeof _qtyupdate === 'function') _qtyupdate();
      })
      $(".qty-button").on("click",function(){
        if (typeof _qtyupdate === 'function') _qtyupdate();
      })
      
    })
    
    var _grtrewardtotalprice = 0;
    function _qtyupdate(){
      
      if($("line-items-custom .customQtyFile__qty").length > 1){
        _bysize = 1;
      }
      //console.log("_bysize: ",_bysize);
      if(_bysize == 0){
        if($(".customTabelPlace__item.selected,.pricesTable__item.selected").length){
          var _dyn = parseFloat($(".customTabelPlace__item.selected,.pricesTable__item.selected").find("discount").text());
          if (!isNaN(_dyn)) {
            _dyn_price = _dyn * 100
          }
        }
      }
      if(_bysize == 1){
        _grtrewardtotalprice = 0;
        $("line-items-custom .widthHeight__custom .precut-unit-logic__total .__discountedPrice").each(function(){
          var grt_text = $(this).text();
          grt_text = grt_text.replace("$","");
          var grt_lineprice = parseFloat(grt_text);
          if (!isNaN(grt_lineprice)) {
            _grtrewardtotalprice = _grtrewardtotalprice + grt_lineprice
          }
          //console.log(_grtrewardtotalprice,"grt_intial: ",grt_lineprice,$(this))
        })
      }
      
      if(document.querySelector('.main-product .customQtyFile__qty')){
        qty_field = document.querySelector('.main-product .customQtyFile__qty').value;
      }

      if(document.querySelector('.main-product .product__quantity')){
        qty_field = document.querySelector('.main-product .product__quantity').value;
      }
      
      product__reward_func();  
    }
    $(function(){
      /* Section files (bySizeNew.liquid, main-product.liquid, etc.) render
         reward-point-info as both a fileupload-block child AND a
         buy_buttons-block child, which produces two <div id="product_reward-
         point-block"> elements in the DOM with the same id. Each rendered
         copy of this snippet also runs this $(function(){…}) — and each
         jQuery .after() / .append() CLONES its argument for every target
         beyond the first. Multi-upload-wrapper renders three <proceed-to-
         checkout> elements (mobile footer + desktop sidebar + main); the
         multiplication produced the duplicate cashback chip the user
         reported once they switched into multi-upload mode.

         Fix: a one-shot guard ensures the placement logic runs once per
         page load, all original copies are removed (so no stale id-twin
         is left in the DOM), and every target selector is :first-only. */
      if (window.__rewardPointBlockPlaced) return;
      window.__rewardPointBlockPlaced = true;

      var $originals = $("[id='product_reward-point-block']");
      if (!$originals.length) return;

      var product_reward = $originals.first().clone(true);
      $originals.remove();

      if ($(".grt-rewardpointinfo").length) {
        $(".grt-rewardpointinfo:first").append(product_reward);
      } else if ($(".customQtyFile").length) {
        $(".customQtyFile:first").after(product_reward);
      } else if ($("proceed-to-checkout").length) {
        $("proceed-to-checkout:first").after(product_reward);
      } else if ($("product-quantity").length) {
        $("[data-main-product-add-to-cart]:first").after(product_reward);
      } else if ($(".gs--wrapper").length) {
        $(".gs--wrapper:first").after(product_reward);
      } else {
        product_reward.addClass("spacingfixed");
      }
    })
    
    
  function product__reward_func(){
      var points_per_dollar = 50;
      
        var __point_x = 1;
        var __point_price = 0.10;
        var __reward_msg = "false"; 
      
        // Read the reward message from the HTML attribute
        var reward_msg_holder = document.querySelector('.__product-page');
        var __reward_msg = reward_msg_holder ? reward_msg_holder.getAttribute('data-reward-msg') : "Earning [_point] Ninja Rewards Points ([_savemoney])";
    
        var __price = _dyn_price;
    
      //console.log("__cartreward: ",__cartreward)
      __cartreward = 0;
      if(_bysize == 0){
        var p__price = _dyn_price
        var __selected_qty = qty_field || 1;
        __price = p__price * __selected_qty
      }
      if(_bysize == 1){
        __price = _grtrewardtotalprice * 100
        //console.log("_grtrewardtotalprice: ",_grtrewardtotalprice)
      }
      __price = __price + parseFloat(__cartreward);
    
    
      
      
        // Calculate reward points and round up if the decimal part is greater than 0.5
        //console.log("==============================================__point_x:",__point_x,"_bysize: ",_bysize,"__price:",__price,);

        var __reward_point_raw = (__price * __point_x) / 100;
        var __reward_point = Math.floor(__reward_point_raw) + ((__reward_point_raw % 1) > 0.5 ? 1 : 0);
        var __product_reward_raw = (__reward_point / points_per_dollar);

        var __reward_price = (__price * __point_price) / 100;
        if (isNaN(__reward_price)) __reward_price = 0;
        // a half cent shows the lower amount: $7.725 is $7.72, never $7.73 (QA-093). The inner round only clears float noise.
        var __reward_price_amount = (Math.floor(Math.round(__reward_price * 10000) / 100) / 100).toFixed(2);
        //console.log("__reward_price:",__reward_price,"| __point_price:",__point_price," | __reward_price_amount:",__reward_price_amount)


        var __product_reward = Math.floor(__product_reward_raw) + ((__product_reward_raw % 1) > 0.5 ? 1 : 0);
        __reward_msg = __reward_msg.replace('[_point]', __reward_point);
        __reward_msg = __reward_msg.replace('[_savemoney]', "$" +__reward_price_amount);
    
      //if(__product_reward > 0){
        
        // Multi-upload renders the reward block more than once (mobile + desktop footers),
        // so fill EVERY ".__product-page #__reward_info" and show EVERY matching block — not
        // just the first. Otherwise the visible (mobile) footer's belt cashback stays empty
        // while only the off-screen desktop copy gets filled, leaving just the Ninja Cash card.
        var __reward_infos = document.querySelectorAll('.__product-page #__reward_info');
        if (__reward_infos.length) {
          __reward_infos.forEach(function (el) { $(el).html(__reward_msg); });
          document.querySelectorAll(".__product-page.reward-point-block").forEach(function (b) { b.style.display = "flex"; });
        } else {
          console.log("Element with id '__reward_info' not found.");
        }
      //}
    }
  
  (function() {
    
      $(window).on("load",function(){
    
        product__reward_func();
    
      })
    
  })();

  /* Stop "Learn more" clicks from bubbling up to ancestor click handlers
     (e.g., the __validate_upload delegated handler on gang-sheet PDPs that
     shows "Please check the box above to continue"). The link's default
     navigation (target="_blank" → /pages/ninja-rewards) runs as normal. */
  $(document).on('click', 'a.reward-crest__signin', function(e) {
    e.stopPropagation();
  });
