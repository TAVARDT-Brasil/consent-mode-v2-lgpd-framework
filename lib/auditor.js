'use strict';

/**
 * TAVARDT Brasil — Auditor Estático & Live de Google Consent Mode v2 + LGPD
 * Zero dependências externas (Node.js >= 18).
 */

const V2_SIGNALS = [
  'ad_storage',
  'ad_user_data',
  'ad_personalization',
  'analytics_storage'
];

const UNBLOCKED_TRACKERS = [
  { name: 'Meta Pixel', pattern: /connect\.facebook\.net\/[^"'\s]+\/fbevents\.js|fbq\s*\(\s*['"]init['"]/i },
  { name: 'TikTok Pixel', pattern: /analytics\.tiktok\.com\/i18n\/pixel/i },
  { name: 'LinkedIn Insight', pattern: /snap\.licdn\.com\/li\.lms-analytics\/insight\.min\.js/i },
  { name: 'Hotjar', pattern: /static\.hotjar\.com\/c\/hotjar-/i },
  { name: 'Microsoft Clarity', pattern: /www\.clarity\.ms\/tag\//i }
];

function gradeFromScore(score) {
  if (score >= 95) return 'A+';
  if (score >= 85) return 'A';
  if (score >= 70) return 'B';
  if (score >= 50) return 'C';
  if (score >= 30) return 'D';
  return 'F';
}

/**
 * Audita o HTML bruto de uma página em busca de sinais do Google Consent Mode v2 e conformidade LGPD.
 * @param {string} html
 * @param {string} [url='local-html']
 */
function auditHtml(html, url = 'local-html') {
  const source = String(html || '');
  const checks = [];
  let score = 0;

  // 1. Consent default declaration (25 pts)
  const consentDefaultRe = /gtag\s*\(\s*['"]consent['"]\s*,\s*['"]default['"]\s*,\s*\{([\s\S]*?)\}\s*\)/i;
  const tavardtScriptRe = /consent-mode-v2(?:\.min)?\.js/i;
  const consentDefaultMatch = source.match(consentDefaultRe);
  const hasDefaultDecl = Boolean(consentDefaultMatch) || tavardtScriptRe.test(source);

  if (hasDefaultDecl) {
    score += 25;
    checks.push({
      id: 'consent_default',
      label: 'Declaração consent default presente',
      passed: true,
      points: 25,
      detail: consentDefaultMatch
        ? 'Bloco inline gtag("consent", "default", ...) detectado.'
        : 'Script consent-mode-v2.js detectado.'
    });
  } else {
    checks.push({
      id: 'consent_default',
      label: 'Declaração consent default presente',
      passed: false,
      points: 0,
      detail: 'Nenhuma declaração gtag("consent", "default", ...) encontrada no HTML.'
    });
  }

  // 2. Execution order: consent default BEFORE GTM/gtag.js (20 pts)
  const gtmRe = /googletagmanager\.com\/(?:gtm|gtag\/js)/i;
  const gtmMatch = source.match(gtmRe);
  const defaultIdx = consentDefaultMatch
    ? source.indexOf(consentDefaultMatch[0])
    : source.search(tavardtScriptRe);

  if (!gtmMatch) {
    score += 20;
    checks.push({
      id: 'execution_order',
      label: 'Ordem de execução antes do GTM/gtag.js',
      passed: true,
      points: 20,
      detail: 'Nenhuma tag Google (GTM/gtag.js) exposta sem bloqueio prévio no HTML inicial.'
    });
  } else if (defaultIdx !== -1 && defaultIdx < gtmMatch.index) {
    score += 20;
    checks.push({
      id: 'execution_order',
      label: 'Ordem de execução antes do GTM/gtag.js',
      passed: true,
      points: 20,
      detail: 'Consent default declarado antes do carregamento de googletagmanager.com.'
    });
  } else {
    checks.push({
      id: 'execution_order',
      label: 'Ordem de execução antes do GTM/gtag.js',
      passed: false,
      points: 0,
      detail: 'RISCO LGPD: GTM/gtag.js carrega antes da declaração de consent default.'
    });
  }

  // 3. All 4 Consent Mode v2 signals set to 'denied' (25 pts)
  const blockToInspect = consentDefaultMatch ? consentDefaultMatch[1] : '';
  const missingSignals = [];
  const nonDeniedSignals = [];

  if (tavardtScriptRe.test(source) && !consentDefaultMatch) {
    // TAVARDT runtime guarantees all 4 signals denied
  } else {
    const scriptContext = consentDefaultMatch
      ? source.slice(Math.max(0, source.indexOf(consentDefaultMatch[0]) - 600), source.indexOf(consentDefaultMatch[0]))
      : '';

    for (const sig of V2_SIGNALS) {
      const literalRe = new RegExp(`['"]?${sig}['"]?\\s*:\\s*['"](granted|denied)['"]`, 'i');
      const mLit = blockToInspect.match(literalRe);
      if (mLit) {
        if (mLit[1].toLowerCase() !== 'denied') nonDeniedSignals.push(sig);
        continue;
      }

      const varRe = new RegExp(`['"]?${sig}['"]?\\s*:\\s*([a-zA-Z_$][\\w$]*)`, 'i');
      const mVar = blockToInspect.match(varRe);
      if (mVar) {
        const varName = mVar[1];
        const varDefRe = new RegExp(`${varName}\\s*=[^;\\n]*['"]denied['"]`, 'i');
        if (!varDefRe.test(scriptContext)) {
          nonDeniedSignals.push(sig);
        }
      } else {
        missingSignals.push(sig);
      }
    }
  }

  if (missingSignals.length === 0 && nonDeniedSignals.length === 0 && hasDefaultDecl) {
    score += 25;
    checks.push({
      id: 'v2_signals_denied',
      label: '4 sinais obrigatórios v2 em "denied"',
      passed: true,
      points: 25,
      detail: 'ad_storage, ad_user_data, ad_personalization e analytics_storage iniciam bloqueados.'
    });
  } else {
    const reasons = [];
    if (missingSignals.length) reasons.push(`ausentes: ${missingSignals.join(', ')}`);
    if (nonDeniedSignals.length) reasons.push(`não negados: ${nonDeniedSignals.join(', ')}`);
    if (!hasDefaultDecl) reasons.push('bloco default ausente');
    checks.push({
      id: 'v2_signals_denied',
      label: '4 sinais obrigatórios v2 em "denied"',
      passed: false,
      points: 0,
      detail: `Falha nos sinais v2 (${reasons.join('; ')}).`
    });
  }

  // 4. ads_data_redaction & url_passthrough (10 pts)
  const hasRedaction = /ads_data_redaction['"]?\s*,\s*true/i.test(source) || tavardtScriptRe.test(source);
  const hasPassthrough = /url_passthrough['"]?\s*,\s*true/i.test(source) || tavardtScriptRe.test(source);

  if (hasRedaction && hasPassthrough) {
    score += 10;
    checks.push({
      id: 'redaction_passthrough',
      label: 'ads_data_redaction & url_passthrough ativos',
      passed: true,
      points: 10,
      detail: 'Proteção de GCLID/DCLID e atribuição cookieless habilitadas.'
    });
  } else {
    checks.push({
      id: 'redaction_passthrough',
      label: 'ads_data_redaction & url_passthrough ativos',
      passed: false,
      points: 0,
      detail: `Configuração incompleta (ads_data_redaction=${hasRedaction}, url_passthrough=${hasPassthrough}).`
    });
  }

  // 5. No unblocked third-party tracking pixels in initial HTML (15 pts)
  const leakedTrackers = UNBLOCKED_TRACKERS
    .filter((t) => t.pattern.test(source))
    .map((t) => t.name);

  if (leakedTrackers.length === 0) {
    score += 15;
    checks.push({
      id: 'no_unblocked_pixels',
      label: 'Sem pixels de terceiros disparando antes do aceite',
      passed: true,
      points: 15,
      detail: 'Nenhum pixel direto (Meta, TikTok, LinkedIn, Hotjar, Clarity) encontrado sem bloqueio no HTML.'
    });
  } else {
    checks.push({
      id: 'no_unblocked_pixels',
      label: 'Sem pixels de terceiros disparando antes do aceite',
      passed: false,
      points: 0,
      detail: `Pixels expostos no HTML inicial: ${leakedTrackers.join(', ')}.`
    });
  }

  // 6. LGPD / Privacy policy reference (5 pts)
  const hasPrivacyRef = /lgpd|privacidade|privacy|cookies/i.test(source);
  if (hasPrivacyRef) {
    score += 5;
    checks.push({
      id: 'lgpd_privacy_notice',
      label: 'Referência de Privacidade / LGPD detectada',
      passed: true,
      points: 5,
      detail: 'Menção a política de privacidade, cookies ou LGPD presente.'
    });
  } else {
    checks.push({
      id: 'lgpd_privacy_notice',
      label: 'Referência de Privacidade / LGPD detectada',
      passed: false,
      points: 0,
      detail: 'Nenhuma referência visível a privacidade/cookies/LGPD encontrada.'
    });
  }

  return {
    url,
    score,
    grade: gradeFromScore(score),
    compliant: score >= 80,
    checks,
    timestamp: new Date().toISOString()
  };
}

/**
 * Busca uma URL real e executa a auditoria de Consent Mode v2 + LGPD.
 * @param {string} targetUrl
 */
async function auditUrl(targetUrl) {
  let normalized = targetUrl;
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }

  const res = await fetch(normalized, {
    redirect: 'follow',
    headers: {
      'User-Agent': 'TAVARDT-ConsentMode-Auditor/1.1 (+https://github.com/TAVARDT-Brasil/consent-mode-v2-lgpd-framework)'
    }
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ao acessar ${normalized}`);
  }

  const html = await res.text();
  return auditHtml(html, res.url || normalized);
}

function formatMarkdown(report) {
  const statusIcon = report.compliant ? 'PASS' : 'NEEDS WORK';
  const lines = [
    `### Auditoria Consent Mode v2 & LGPD — ${report.url}`,
    ``,
    `**Score:** \`${report.score}/100\` (**Nota ${report.grade}**) | **Status:** \`${statusIcon}\``,
    ``,
    `| Critério | Status | Pontos | Detalhe |`,
    `| :--- | :---: | :---: | :--- |`
  ];
  for (const c of report.checks) {
    lines.push(`| ${c.label} | ${c.passed ? 'OK' : 'FALHA'} | ${c.points} | ${c.detail} |`);
  }
  lines.push(``);
  lines.push(`> Gerado por \`@tavardt-br/consent-mode-v2-framework\` · Validador web: https://tools.tavardt.com/br/validador-consent-mode-v2-lgpd/`);
  return lines.join('\n');
}

module.exports = {
  auditHtml,
  auditUrl,
  formatMarkdown,
  gradeFromScore
};
