'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const consent = require('../consent-mode-v2');
const { auditHtml, formatMarkdown } = require('../lib/auditor');

test('buildSignals returns all v2 signals denied by default', () => {
  const signals = consent.buildSignals({});
  assert.equal(signals.ad_storage, 'denied');
  assert.equal(signals.ad_user_data, 'denied');
  assert.equal(signals.ad_personalization, 'denied');
  assert.equal(signals.analytics_storage, 'denied');
  assert.equal(signals.functionality_storage, 'granted');
  assert.equal(signals.security_storage, 'granted');
});

test('buildSignals grants marketing and analytics when authorized', () => {
  const signals = consent.buildSignals({ marketing: true, analytics: true, preferences: true });
  assert.equal(signals.ad_storage, 'granted');
  assert.equal(signals.ad_user_data, 'granted');
  assert.equal(signals.ad_personalization, 'granted');
  assert.equal(signals.analytics_storage, 'granted');
  assert.equal(signals.personalization_storage, 'granted');
});

test('auditHtml scores 100/100 (A+) for compliant Consent Mode v2 + LGPD HTML', () => {
  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
      <head>
        <script>
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('consent', 'default', {
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied',
            analytics_storage: 'denied'
          });
          gtag('set', 'ads_data_redaction', true);
          gtag('set', 'url_passthrough', true);
        </script>
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-XXXX"></script>
      </head>
      <body><a href="/privacidade">Política de Privacidade e LGPD</a></body>
    </html>
  `;
  const report = auditHtml(html, 'https://exemplo.com.br');
  assert.equal(report.score, 100);
  assert.equal(report.grade, 'A+');
  assert.equal(report.compliant, true);
});

test('auditHtml detects GTM before consent default and unblocked Meta Pixel', () => {
  const html = `
    <html>
      <head>
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-XXXX"></script>
        <script src="https://connect.facebook.net/en_US/fbevents.js"></script>
        <script>
          gtag('consent', 'default', { ad_storage: 'granted', analytics_storage: 'denied' });
        </script>
      </head>
      <body></body>
    </html>
  `;
  const report = auditHtml(html, 'https://risco.com.br');
  assert.equal(report.compliant, false);
  assert.ok(report.score < 50);

  const md = formatMarkdown(report);
  assert.match(md, /NEEDS WORK/);
  assert.match(md, /Meta Pixel/);
});

test('auditHtml recognizes dynamic variable assignments defaulting to denied', () => {
  const html = `
    <html>
      <head>
        <script>
          var _a=(_tc&&_tc.analytics)?'granted':'denied',_m=(_tc&&_tc.marketing)?'granted':'denied';
          gtag('consent','default',{'ad_storage':_m,'analytics_storage':_a,'ad_user_data':_m,'ad_personalization':_m,'wait_for_update':500});
        </script>
      </head>
      <body><a href="/privacidade">LGPD</a></body>
    </html>
  `;
  const report = auditHtml(html, 'https://dinamico.com.br');
  assert.equal(report.score, 90);
  assert.equal(report.compliant, true);
});
