
  function collectionItemsLoaded() {
  
    $(".deliveryEstimateContainer").show();
  
    const locationPermissionDenied = window.localStorage.getItem(
      "locationPermissionDenied"
    );
    if (locationPermissionDenied === "true") {
      $(".deliveryEstimateZip").val("78701");
      estimateDeliveryDate();
    } else {
      const savedZipCode = window.localStorage.getItem("deliveryPostalCode");
      if (savedZipCode) {
        $(".deliveryEstimateZip").val(savedZipCode);
        estimateDeliveryDate();
      } else {
        $(".deliveryEstimateZip").val("78701");
        estimateDeliveryDate();
        requestLocationAccess();
      }
    }
  }

  function resetEstimateDeliveryDate () {
    $(".popup-overlay").removeClass('popup-overlay-hidden');
  }

  function estimateDeliveryDate_Static () {
    const getNextWorkDate = (date) => {
      let day = date.getDay(), add = 1;
      if (day === 6)           add = 2; else 
      if (day === 5)           add = 3;
      const newDate = new Date(date);
      newDate.setDate(newDate.getDate() + add); // will correctly handle 31+1 > 32 > 1st next month
      return newDate;
    };

    const curDate = new Date();
    let cutoffDate = new Date(`${curDate.getMonth()+1}/${curDate.getDate()}/${curDate.getFullYear()} 16:30`);
    const originalCutoffDate = cutoffDate;
    if (curDate.getTime() >= cutoffDate.getTime()) {
      cutoffDate = new Date(cutoffDate.getTime()+86400000);
      if (cutoffDate.getDay() == 0) cutoffDate = new Date(cutoffDate.getTime()+86400000);
      else if (cutoffDate.getDay() == 6) cutoffDate = new Date(cutoffDate.getTime()+172800000);
    }
    console.log("cutoffDate: " + cutoffDate)
    
    const daysOfWeek = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const monthsOfYear = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    let shipDate = curDate;
    if (shipDate.getTime() >= originalCutoffDate.getTime()) shipDate = getNextWorkDate(shipDate);
    const nextWorkDate = getNextWorkDate(shipDate);
    const deliveryDateText = `${daysOfWeek[nextWorkDate.getDay()]}, ${monthsOfYear[nextWorkDate.getMonth()]} ${nextWorkDate.getDate()}`;    

    $(".deliveryEstimateDate").show();
    $(".estimatedDeliveryDate").html(`Get it by ${deliveryDateText}`);
    
    let cutoffDesc = '';
    console.log("cutoffDate: " + cutoffDate + ", curDate: " + curDate)
    const cutoffDifference = Math.floor((cutoffDate.getTime() - curDate.getTime()) / 1000);
    console.log("cutoffDifference: " + cutoffDifference)
    let cutoffHours = Math.floor(cutoffDifference / 3600);
    if (cutoffHours >= 24) {
      const cutoffDays = Math.floor(cutoffHours/24);
      const cutoffHoursRemaining = Math.floor(cutoffHours % 24);          
      if (cutoffDays > 0) cutoffDesc += cutoffDays + ' day';
      if (cutoffDays > 1) cutoffDesc += 's';
      if (cutoffHoursRemaining > 0) cutoffDesc += ' ' + cutoffHoursRemaining + ' hour';
      if (cutoffHoursRemaining > 1) cutoffDesc += 's';
    }
    else {
      let cutoffMinutes = Math.floor((cutoffDifference % 3600) / 60);
      if (cutoffHours > 0) cutoffDesc += cutoffHours + ' hour';
      if (cutoffHours > 1) cutoffDesc += 's';
      if (cutoffMinutes > 0) cutoffDesc += ' ' + cutoffMinutes + ' minute';
      if (cutoffMinutes > 1) cutoffDesc += 's';
    }
    cutoffDesc = cutoffDesc.trim();
    $(".estimatedCutoffTime").html(cutoffDesc)
  }
  
  function estimateDeliveryDate () {
    function toggleLoading (isLoading) {
      if (isLoading) $(".estimateDeliveryDateButton").addClass("working")
      else $(".estimateDeliveryDateButton").removeClass("working")
      
      return;
      
      if (isLoading) {
        $(".estimateDeliveryDateButton").addClass("loading");
        $(".estimateDeliveryDateButton span").addClass("hidden");
        $(".estimateDeliveryDateButton .loading-overlay__spinner").removeClass("hidden");
      }
      else {
        $(".estimateDeliveryDateButton").removeClass("loading");
        $(".estimateDeliveryDateButton span").removeClass("hidden");
        $(".estimateDeliveryDateButton .loading-overlay__spinner").addClass("hidden");
      }
    }

    function showError (error) {
      $(".deliveryEstimateError").html(error);
      $(".deliveryEstimateError").show();
    }
    
    $(".deliveryEstimateError").hide();
    const deliveryPostalCode = $(".deliveryEstimateZip").val().trim()
    console.log("estimateDeliveryDate: " + deliveryPostalCode);
    var validZipTest = /(^\d{5}$)|(^\d{5}-\d{4}$)/;
    if (!validZipTest.test(deliveryPostalCode)) {
      showError("Please enter a valid zip code");
      return;
    }

    let defaultLineItem = null;
    const lineItems = [];
    $("input.itemQuantity").each(function () {
      const quantity = parseInt($(this).val());
      const gtin = $(this).attr("data-gtin");
      if (defaultLineItem == null) defaultLineItem = {gtin, quantity: 1};
      if (quantity > 0) lineItems.push({gtin,quantity});
    })
    if (lineItems.length == 0 && defaultLineItem) lineItems.push(defaultLineItem);
    if (lineItems.length == 0) {
      $(".deliveryEstimateError").html("No sizes in stock to delivery");
      $(".deliveryEstimateError").show();
      return;
    }

    toggleLoading(true);    
    console.log("lineItems: " + JSON.stringify(lineItems));
    $.ajax({
      type: "POST",
      url: 'https://hpz51rjda5.execute-api.us-east-1.amazonaws.com/production/estimateDeliveryDate',
      data: JSON.stringify({ lineItems, deliveryPostalCode }),
      contentType: "application/json; charset=utf-8",
      dataType: 'json',
      success: function (response) {
        console.log("estimateDeliveryDate response: " + JSON.stringify(response))
        toggleLoading(false);
        if (response.success && response.estimatedDeliveryDate) {
          const weekday = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
          const month = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
          const tomorrow = new Date(new Date().getTime()+86400000);
          const estimatedDeliveryDate = new Date(response.estimatedDeliveryDate+"T00:00:00");
          let day = weekday[estimatedDeliveryDate.getDay()];
          if (estimatedDeliveryDate.getDate() == tomorrow.getDate()) day = "Tomorrow";
          $(".shippingToZipCode").html(deliveryPostalCode)
          // $(".deliveryEstimateZipNeeded").hide();
          $(".popup-overlay").addClass('popup-overlay-hidden');
          $(".deliveryEstimateDate").show();
          $(".estimatedDeliveryDate").html(`Get it by ${day}, ${month[estimatedDeliveryDate.getMonth()]} ${estimatedDeliveryDate.getDate()}`);
          $(".estimatedCutoffTime").html("calculating time"); 
          const curDate = new Date();
          let cutoffDate = new Date(`${curDate.getMonth()+1}/${curDate.getDate()}/${curDate.getFullYear()} 16:30`);
          if (curDate.getTime() >= cutoffDate.getTime()) {
            cutoffDate = new Date(cutoffDate.getTime()+86400000);
            if (cutoffDate.getDay() == 0) cutoffDate = new Date(cutoffDate.getTime()+86400000);
            else if (cutoffDate.getDay() == 6) cutoffDate = new Date(cutoffDate.getTime()+172800000);
          }
          let cutoffDesc = '';
          const cutoffDifference = Math.floor((cutoffDate.getTime() - curDate.getTime()) / 1000);
          let cutoffHours = Math.floor(cutoffDifference / 3600);
          if (cutoffHours >= 24) {
            const cutoffDays = Math.floor(cutoffHours/24);
            const cutoffHoursRemaining = Math.floor(cutoffHours % 24);          
            if (cutoffDays > 0) cutoffDesc += cutoffDays + ' day';
            if (cutoffDays > 1) cutoffDesc += 's';
            if (cutoffHoursRemaining > 0) cutoffDesc += ' ' + cutoffHoursRemaining + ' hour';
            if (cutoffHoursRemaining > 1) cutoffDesc += 's';
          }
          else {
            let cutoffMinutes = Math.floor((cutoffDifference % 3600) / 60);
            if (cutoffHours > 0) cutoffDesc += cutoffHours + ' hour';
            if (cutoffHours > 1) cutoffDesc += 's';
            if (cutoffMinutes > 0) cutoffDesc += ' ' + cutoffMinutes + ' minute';
            if (cutoffMinutes > 1) cutoffDesc += 's';
          }
          cutoffDesc = cutoffDesc.trim();
          $(".estimatedCutoffTime").html(cutoffDesc)
          window.localStorage.setItem("deliveryPostalCode",deliveryPostalCode);
        }
        else {
          console.log("Could not add items: " + JSON.stringify(response));
          showError("Estimated delivery date unavailable at the moment");          
        }
      },
      error: function (response) {
        console.log("Could not add items: " + response);
        showError("Estimated delivery date unavailable at the moment");
        toggleLoading(false);
      }
    });
  }

  $( document ).ready(function() {
    estimateDeliveryDate();

    /*
    const savedZipCode = window.localStorage.getItem("deliveryPostalCode");
    if (savedZipCode) {
      $(".deliveryEstimateZip").val(savedZipCode);
      estimateDeliveryDate();
    }
    else {
      $.ajax({
        type: "GET",
        //url: 'http://ipwho.is',
        url: 'http://ipwhois.pro/?key=YGjaRyEWIW8Y8MLO',
        contentType: "application/json; charset=utf-8",
        dataType: 'json',
        success: function (response) {
          console.log("ipwho response: " + JSON.stringify(response,null,2))
          try {
            if (response.success && response.country_code == "US") {
              console.log("Retrieved geolocation postal code " + response.postal)
              estimateDeliveryDate();
            } else {
               $(".deliveryEstimateZip").val('78701');
               estimateDeliveryDate();
            }
          }
          catch (error) {
            console.log("Could not determine geolocation (error: " + error + "): " + response);  
          }
        },
        error: function (response) {
          console.log("Could not determine geolocation: " + response);
        }
      });
    }
    */
  });



