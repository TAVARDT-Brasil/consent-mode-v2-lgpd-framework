#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { auditHtml, auditUrl, formatMarkdown } = require('../lib/auditor');

function printHelp() {
  console.log(`
TAVARDT Brasil — Auditor Consent Mode v2 & LGPD & ANPD

Uso:
  npx @tavardt-br/consent-mode-v2-framework <url-or-html-file> [options]

Opções:
  --json       Saída estruturada em JSON
  --markdown   Saída em Markdown pronta para Pull Requests / relatórios
  --strict     Retorna exit code 1 se o score for menor que 80
  -h, --help   Exibe esta ajuda

Exemplos:
  npx @tavardt-br/consent-mode-v2-framework https://ag.tavardt.com/br/
  npx @tavardt-br/consent-mode-v2-framework ./index.html --markdown
`);
}

function printScorecard(report) {
  const barFilled = Math.round(report.score / 5);
  const bar = '#'.repeat(barFilled) + '-'.repeat(20 - barFilled);
  console.log('');
  console.log('==============================================================');
  console.log('  TAVARDT Brasil — Auditor Consent Mode v2 & LGPD & ANPD');
  console.log('==============================================================');
  console.log(`  Alvo:  ${report.url}`);
  console.log(`  Score:   [${bar}] ${report.score}/100 (Nota ${report.grade})`);
  console.log(`  Status:  ${report.compliant ? "CONFORME (>= 80)" : "ATENCAO — RISCO LGPD / ADS (< 80)"}`);
  console.log('--------------------------------------------------------------');
  for (const c of report.checks) {
    const badge = c.passed ? '[OK]   ' : '[FAIL] ';
    console.log(`  ${badge} ${c.label} (+${c.points} pts)`);
    console.log(`           ${c.detail}`);
  }
  console.log('--------------------------------------------------------------');
  console.log('  Validador web: https://tools.tavardt.com/br/validador-consent-mode-v2-lgpd/');
  console.log('==============================================================');
  console.log('');
}

function looksLikeLocalPath(target) {
  return (
    target.startsWith('./') ||
    target.startsWith('../') ||
    target.startsWith('/') ||
    /^[a-zA-Z]:[\\/]/.test(target) ||
    /\.html?$/i.test(target)
  );
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('-h') || args.includes('--help')) {
    printHelp();
    process.exit(0);
  }

  const target = args.find((a) => !a.startsWith('-'));
  if (!target) {
    console.error("Erro: informe uma URL ou caminho de arquivo HTML local.");
    process.exit(1);
  }

  const useJson = args.includes('--json');
  const useMarkdown = args.includes('--markdown');
  const strict = args.includes('--strict');

  let report;
  const localPath = path.resolve(process.cwd(), target);
  if (fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
    const html = fs.readFileSync(localPath, 'utf8');
    report = auditHtml(html, localPath);
  } else if (!/^https?:\/\//i.test(target) && looksLikeLocalPath(target)) {
    throw new Error("Arquivo HTML local não encontrado: {path}".replace('{path}', localPath));
  } else {
    report = await auditUrl(target);
  }

  if (useJson) {
    console.log(JSON.stringify(report, null, 2));
  } else if (useMarkdown) {
    console.log(formatMarkdown(report));
  } else {
    printScorecard(report);
  }

  if (strict && !report.compliant) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`Erro na auditoria: ${err.message}`);
  process.exit(1);
});
