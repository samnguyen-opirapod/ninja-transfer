
      // $(function(){
      //   var _thumb = $(".product-gallery__thumbnails-holder").find(".thumbnail")
      //   var _active = $(".product-gallery__thumbnails-holder").find(".thumbnail.active").index()

      //   if(_active == 0){
      //     $(".arrow-key.prev").addClass("disable")
      //   }
      //   if(_active == (_thumb.lenth - 1)){
      //     $(".arrow-key.next").addClass("disable")
      //   }

      //   console.log(_active,"currIndex")
      //   $(".arrow-key.next").click(function(){
      //     var _active = $(".product-gallery__thumbnails-holder").find(".thumbnail.active");
      //     var _obj = $(_active).next();
      //     console.log(_obj," =====_obj====",_obj.length,_obj.prev())
      //     _obj.attr("data","hari").trigger("click")

      //     if(_obj.next().length < 1){
      //       $(".arrow-key.next").addClass("disable")
      //     }else{
      //       $(".arrow-key").removeClass("disable")
      //     }
      //   })
      //   $(".arrow-key.prev").click(function(){
      //     var _active = $(".product-gallery__thumbnails-holder").find(".thumbnail.active");
      //     var _obj = $(_active).prev();
      //     console.log(_obj," =====_obj====",_obj.length,_obj.prev())
      //     _obj.attr("data","hari").trigger("click");

      //     if(_obj.prev().length < 1){
      //       $(".arrow-key.prev").addClass("disable")
      //     }else{
      //       $(".arrow-key").removeClass("disable")
      //     }
      //   })
      // })
      function setupThumbnailNavigation() {
          var _thumb = $(".product-gallery__thumbnails-holder").find(".thumbnail");
          var _thumbLength = _thumb.length;
      
          function updateButtons() {
              var _activeIndex = $(".product-gallery__thumbnails-holder").find(".thumbnail.active").index();
      
              if (_activeIndex === 0) {
                  $(".arrow-key.prev").addClass("disable");
              } else {
                  $(".arrow-key.prev").removeClass("disable");
              }
      
              if (_activeIndex === (_thumbLength - 1)) {
                  $(".arrow-key.next").addClass("disable");
              } else {
                  $(".arrow-key.next").removeClass("disable");
              }
          }
      
          function moveToNextSlide() {
              var _active = $(".product-gallery__thumbnails-holder").find(".thumbnail.active");
              var _next = _active.next(".thumbnail");
      
              if (_next.length) {
                  _active.removeClass("active");
                  _next.addClass("active");
                  _next.trigger("click");
              }
      
              updateButtons();
          }
      
          function moveToPrevSlide() {
              var _active = $(".product-gallery__thumbnails-holder").find(".thumbnail.active");
              var _prev = _active.prev(".thumbnail");
      
              if (_prev.length) {
                  _active.removeClass("active");    
                  _prev.addClass("active");         
                  _prev.trigger("click");           
              }
      
              updateButtons();
          }
          updateButtons();
      
          $(".arrow-key.next").off("click").on("click", function () {
              moveToNextSlide();
          });
      
          $(".arrow-key.prev").off("click").on("click", function () {
              moveToPrevSlide();
          });
      }
      $(function(){
          setupThumbnailNavigation();
      });
    