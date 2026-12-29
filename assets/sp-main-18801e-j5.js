
                  
                        let rowIndex__1 = `9`;
                  window.addEventListener('load', function() {
                    setTimeout(() => {
                      setSelectedRow();
                    }, 2000);
                  })
                  $( document )
                  .on(`click`, `.customTabelPlace__itemWrapViewAll`, function( e ) {
                    try {
                      e.stopImmediatePropagation();
                      const isViewAll = $( this ).closest( `.customTabelPlace__itemsWrap.vAll` ).length;
                      let qty = $( `.customQtyFile__qty` ).val() * 1;
                      if ( typeof alreadyCartItems !== 'undefined' && alreadyCartItems.length > 0 ) {
                        selectedCartItem = findObjectByKey( alreadyCartItems, 'pid', currentPID );
                        if ( typeof selectedCartItem !== 'undefined' && selectedCartItem ) {
                          qty = qty + selectedCartItem.qty;
                        }
                      }

                      if ( typeof rowIndex__1 !== 'undefined' && rowIndex__1 ) {
                        rowIndex__1 = rowIndex__1 * 1;
                      } else {
                        rowIndex__1 = 14;
                      }

                      if ( qty > rowIndex__1 ) {
                        $( this ).removeClass( `hidden` );
                        if ( isViewAll > 0 ) {
                          $( this ).closest( `.customTabelPlace__itemsWrap.vAll` ).removeClass( `vAll` );
                          $( `.customTabelPlace__itemWrapViewAll > span` ).text( `hide` );
                        } else {
                          $( this ).closest( `.customTabelPlace__itemsWrap` ).addClass( `vAll` );
                          $( `.customTabelPlace__itemWrapViewAll > span` ).text( `view all` );
                        }
                        const getHeight = $( `.customTabelPlace .customTabelPlace__item.selected` ).outerHeight();
                        let getTopPosition = $( `.customTabelPlace .customTabelPlace__item.selected` ).position().top;

                        $( `.customTabelPlace__item__selectedBar` ).css({
                          "top": `${ getTopPosition }px`,
                          "height": `${ getHeight }px`
                        });
                      } else {
                        $( this ).addClass( `hidden` );
                      }
                    } catch ( err ) {
                      console.log( `ERROR .customTabelPlace__itemWrapViewAll`, err.message );
                    }
                  })
                  $(document)
                  .ready(function () {
                    customTabelManage( 45253166039123 );
                  })

                  .on(`click`, `product-variants .product-variant .product-variant__item.product-variant__item--radio`, function( e ) {
                    try {
                      e.stopImmediatePropagation();
                      setTimeout(()=>{
                        let vid = $( `[name="id"]` ).val() * 1;
                        let getVariantParam = getParam( `variant` );
                        getVariantParam = getVariantParam * 1;
                        //console.log ( 'vid', vid, getVariantParam );
                        if ( typeof customTabelManage === 'function' ) {
                          if ( getVariantParam != vid ) {
                            vid = getVariantParam;
                          }
                          customTabelManage( vid, 'applyImg' );
                        }
                      }, 300);
                    } catch ( err ) {
                      //console.log( `ERROR product-variants .product-variant .product-variant__item.product-variant__item--radio`, err.message );
                    }
                  })

                  
                  

                  
                  ;
                  function customTabelManage( vid, changeImg = '' ) {
                    try {
                      //console.log ( 'chaaaaa' );
                      const currentVariant = findObjectByKey( allVariants, `id`, vid );
                      if ( typeof currentVariant !== 'undefined' && currentVariant ) {
                        //console.log ( 'currentVariant', currentVariant );

                        const vPrice      = currentVariant.price * 1;
                        const percent_100 = 100;
                        $( `.customTabelPlace .customTabelPlace__item` ).each(function() {
                          let getOff  = $( this ).attr( `off` ) * 1;
                          getOff      = ( percent_100 - getOff ) / 100;
                          $( this )
                            .find( `discount` )
                            .text( `${ ( vPrice * getOff ).toFixed(2) }` );
                        })
                      }
                      if ( changeImg == 'applyImg' ) {
                        $( `.product__mainImg` )
                          .attr( `src`, currentVariant.large )
                          .fadeIn();
                        $( `.product__mainImgWrap iframe` )
                          .fadeOut();
                        $( `media-gallery .product__thumbItem` )
                          .removeClass( `selected` );
                        $( `.product__thumbItem.currentVariant` )
                          .attr( `img`, currentVariant.large )
                          .addClass( `selected` )
                          .find( `img` )
                          .attr( `src`, currentVariant.thumb );

                        
                      }

                      if ( typeof manageQuantities === 'function' ) {
                        manageQuantities();
                      } else {
                        let qty         = $( `.customQtyFile__qty` ).val();
                        if ( typeof qty !== 'undefined' && qty ) {
                          qty = qty * 1;
                        } else {
                          const qty__ = $( `product-quantity .qty[name="quantity"]` ).val();
                          if ( typeof qty__ !== 'undefined' && qty__ ) {
                            qty = qty__ * 1;
                          }
                        }
                        let selectedIndex = 0;
                        $( `.customTabelPlace .customTabelPlace__item` ).each(function() {
                          const min     = $( this ).attr( `min` ) * 1;
                          const max     = $( this ).attr( `max` ) * 1;
                          const indexNo = $( this ).attr( `index` ) * 1;
                          if ( qty >= min && qty <= max ) {
                            selectedIndex = indexNo;
                            const percentage  = $( this ).find( `.customTabelPlace__item_2` ).text().trim();
                            const unitPrice   = $( this ).find( `.customTabelPlace__item_3` ).text().trim();
                            $( `.customQtyFile__selectedData.percentage` ).html( `${ percentage !== '' ? percentage : `&nbsp;` }` );
                            $( `.customQtyFile__selectedData.unitPrice > span` ).html( `${ unitPrice !== '' ? unitPrice : `&nbsp;` }` );
                          }
                        })
                      }
                    }
                    catch ( err ) {
                      //console.log( `ERROR customTabelManage()`, err.message );
                    }
                  }
                