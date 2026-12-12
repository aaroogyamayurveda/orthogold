/*
 * Ortho Gold Meta Pixel events.
 * Uses the Pixel ID configured in marketing-config.js. Avoid sending customer or health details.
 */
(function () {
  var pixelId = String(window.ORTHOGOLD_META_PIXEL_ID || "").trim();
  var validId = /^\\d{6,20}$/.test(pixelId);
  var ready = false;

  if (validId) {
    !function(f,b,e,v,n,t,s) {
      if(f.fbq)return;
      n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;
      n.push=n;n.loaded=true;n.version='2.0';n.queue=[];
      t=b.createElement(e);t.async=true;t.src=v;
      s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s);
    }(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', pixelId);
    window.fbq('track', 'PageView');
    ready = true;
  }

  window.OrthoMarketing = {
    active: ready,
    track: function (eventName, params) {
      if (!ready || typeof window.fbq !== 'function') return false;

      // Contact is being suppressed by Meta for this dataset. Send a clearly
      // named custom interaction event instead of the restricted standard event.
      if (eventName === 'Contact') {
        window.fbq('trackCustom', 'ContactClick', params || {});
      } else if (eventName === 'OutboundClick') {
        window.fbq('trackCustom', 'OutboundClick', params || {});
      } else {
        window.fbq('track', eventName, params || {});
      }
      return true;
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-track="contact"]').forEach(function (el) {
      el.addEventListener('click', function () {
        window.OrthoMarketing.track('Contact');
      });
    });
    document.querySelectorAll('[data-track="marketplace"]').forEach(function (el) {
      el.addEventListener('click', function () {
        window.OrthoMarketing.track('OutboundClick');
      });
    });
    if (document.getElementById('products')) {
      window.OrthoMarketing.track('ViewContent');
    }
  });
})();
