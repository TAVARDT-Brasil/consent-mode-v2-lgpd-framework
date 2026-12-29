/**
 * Framework Consent Mode v2 & Conformidade LGPD | TAVARDT Brasil
 * Technical Standard: Lei Geral de Proteção de Dados (LGPD - Lei 13.709/2018) e Diretrizes ANPD
 * Engineered by TAVARDT (https://ag.tavardt.com/br/)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(root);
  } else {
    var api = factory(root);
    if (root) {
      root.tavardtUpdateConsent = api.updateConsent;
      root.tavardtGetConsent = api.getConsent;
      root.tavardtResetConsent = api.resetConsent;
      root.TAVARDTConsent = api;
    }
  }
})(typeof window !== 'undefined' ? window : globalThis, function (win) {
  var STORAGE_KEY = 'tavardt_consent_v2';
  var DEFAULT_TTL_DAYS = 180;

  function ensureGtag() {
    if (!win) return function () {};
    win.dataLayer = win.dataLayer || [];
    if (typeof win.gtag !== 'function') {
      win.gtag = function () {
        win.dataLayer.push(arguments);
      };
    }
    return win.gtag;
  }

  function buildSignals(preferences) {
    var prefs = preferences || {};
    return {
      ad_storage: prefs.marketing ? 'granted' : 'denied',
      ad_user_data: prefs.marketing ? 'granted' : 'denied',
      ad_personalization: prefs.marketing ? 'granted' : 'denied',
      analytics_storage: prefs.analytics ? 'granted' : 'denied',
      functionality_storage: 'granted',
      personalization_storage: prefs.preferences ? 'granted' : 'denied',
      security_storage: 'granted'
    };
  }

  function activateDeferredScripts(preferences) {
    if (!win || !win.document || typeof win.document.querySelectorAll !== 'function') return 0;
    var prefs = preferences || {};
    var nodes = win.document.querySelectorAll('script[type="text/plain"][data-tavardt-consent]');
    var activated = 0;

    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var category = el.getAttribute('data-tavardt-consent');
      if (!category || !prefs[category]) continue;

      var script = win.document.createElement('script');
      for (var a = 0; a < el.attributes.length; a++) {
        var attr = el.attributes[a];
        if (attr.name === 'type' || attr.name === 'data-tavardt-consent') continue;
        script.setAttribute(attr.name, attr.value);
      }
      script.type = 'text/javascript';
      if (!el.src && el.textContent) {
        script.textContent = el.textContent;
      }
      el.parentNode.replaceChild(script, el);
      activated++;
    }
    return activated;
  }

  function savePreferences(preferences, ttlDays) {
    if (!win || !win.localStorage) return;
    try {
      var days = typeof ttlDays === 'number' && ttlDays > 0 ? ttlDays : DEFAULT_TTL_DAYS;
      var payload = {
        preferences: {
          marketing: Boolean(preferences && preferences.marketing),
          analytics: Boolean(preferences && preferences.analytics),
          preferences: Boolean(preferences && preferences.preferences)
        },
        expiresAt: Date.now() + days * 86400000,
        updatedAt: new Date().toISOString()
      };
      win.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {
      // Ignore storage quota or private browsing errors
    }
  }

  function getConsent() {
    if (!win || !win.localStorage) return null;
    try {
      var raw = win.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.expiresAt || Date.now() > parsed.expiresAt) {
        win.localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return parsed.preferences || null;
    } catch (_) {
      return null;
    }
  }

  function resetConsent() {
    if (win && win.localStorage) {
      try {
        win.localStorage.removeItem(STORAGE_KEY);
      } catch (_) {}
    }
    var gtag = ensureGtag();
    var deniedSignals = buildSignals({ marketing: false, analytics: false, preferences: false });
    gtag('consent', 'update', deniedSignals);
    if (win && win.dataLayer) {
      win.dataLayer.push({
        event: 'tavardt_consent_reset',
        consent_signals: deniedSignals
      });
    }
    return deniedSignals;
  }

  function updateConsent(preferences, options) {
    var opts = options || {};
    var gtag = ensureGtag();
    var updatedSignals = buildSignals(preferences);

    gtag('consent', 'update', updatedSignals);

    if (opts.persist !== false) {
      savePreferences(preferences, opts.ttlDays);
    }

    var activated = activateDeferredScripts(preferences);

    if (win && win.dataLayer) {
      win.dataLayer.push({
        event: 'tavardt_consent_updated',
        consent_signals: updatedSignals,
        scripts_activated: activated
      });
    }

    return updatedSignals;
  }

  function init() {
    var gtag = ensureGtag();
    var saved = getConsent();

    // Always enforce default denied state before any marketing scripts execute
    gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
      functionality_storage: 'granted',
      personalization_storage: 'denied',
      security_storage: 'granted',
      wait_for_update: 500
    });

    gtag('set', 'ads_data_redaction', true);
    gtag('set', 'url_passthrough', true);

    if (saved) {
      updateConsent(saved, { persist: false });
    }
  }

  if (typeof window !== 'undefined') {
    init();
  }

  return {
    init: init,
    buildSignals: buildSignals,
    updateConsent: updateConsent,
    getConsent: getConsent,
    resetConsent: resetConsent,
    activateDeferredScripts: activateDeferredScripts
  };
});
