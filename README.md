<p align="center">
  <a href="https://ag.tavardt.com/br/">
    <img src="https://ag.tavardt.com/assets/img/tavardt-banner.png" alt="TAVARDT" width="1024" />
  </a>
</p>

# Framework Consent Mode v2 & Auditor LGPD & ANPD (`@tavardt-br/consent-mode-v2-framework`)

[![CI](https://github.com/TAVARDT-Brasil/consent-mode-v2-lgpd-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/TAVARDT-Brasil/consent-mode-v2-lgpd-framework/actions/workflows/ci.yml)
[![TAVARDT Validador Web](https://img.shields.io/badge/TAVARDT-Validador%20Web-1e00ff.svg)](https://tools.tavardt.com/br/validador-consent-mode-v2-lgpd/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Lei Geral de Proteção de Dados (LGPD: Lei nº 13.709/2018, Art. 7º e 8º) e orientações orientativas sobre cookies e dados pessoais da ANPD: runtime em JavaScript sem dependências + **Auditor CLI via `npx`** + **GitHub Action**.

## Requisitos Legais Locais

" + "
".join(f"* {it}" for it in r['checklist_items']) + "

***

## 1. Teste seu site agora em 5 segundos (CLI)

Sem clonar repositório nem instalar dependências:

```bash
npx @tavardt-br/consent-mode-v2-framework https://ag.tavardt.com/br/
```

### Exemplo real de saída no terminal

```text
==============================================================
  TAVARDT: Auditor Consent Mode v2 & LGPD & ANPD
==============================================================
  Alvo:  https://ag.tavardt.com/br/
  Score:   [####################] 100/100 (Nota A+)
  Status:  CONFORME (>= 80)
--------------------------------------------------------------
  [OK]    Declaração consent default presente (+25 pts)
  [OK]    Ordem de execução antes do GTM / gtag.js (+20 pts)
  [OK]    4 sinais obrigatórios v2 em "denied" (+25 pts)
  [OK]    ads_data_redaction & url_passthrough ativos (+10 pts)
  [OK]    Sem pixels de terceiros disparando antes do aceite (+15 pts)
  [OK]    Referência de Privacidade / LGPD & ANPD detectada (+5 pts)
--------------------------------------------------------------
  Validador web: https://tools.tavardt.com/br/validador-consent-mode-v2-lgpd/
==============================================================
```

### Opções do CLI (pronto para CI/CD e relatórios)

* `--markdown`: gera tabela pronta para colar em Pull Requests, Notion ou relatórios de cliente.
* `--json`: saída estruturada para automações e monitoramento.
* `--strict`: retorna exit code `1` se o score for menor que `80` (bloqueia deploy fora de conformidade).

***

## 2. Automação no GitHub Actions (Bloqueio em PRs)

Adicione ao `.github/workflows/consent-audit.yml` do seu projeto:

```yaml
name: Consent Mode v2 Audit
on: [push, pull_request]

jobs:
  consent-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: TAVARDT-Brasil/consent-mode-v2-lgpd-framework@v1
        with:
          target: https://ag.tavardt.com/br/
          strict: 'true'
          format: 'markdown'
```

***

## 3. Implementação do Runtime no `<head>`

Insira `consent-mode-v2.js` estritamente **antes** do Google Tag Manager ou `gtag.js`:

```html
<script src="consent-mode-v2.js"></script>
```

### Bloqueio declarativo de pixels de terceiros (`Meta`, `TikTok`, `Hotjar`, etc.)

Pixels de terceiros sem suporte nativo ao Consent Mode devem usar `type="text/plain"` e `data-tavardt-consent`:

```html
<script type="text/plain" data-tavardt-consent="marketing">
  fbq('init', 'SEU_PIXEL_ID');
  fbq('track', 'PageView');
</script>
```

### API no navegador / npm (persistência automática e TypeScript)

```javascript
window.tavardtUpdateConsent({
  marketing: true,
  analytics: true,
  preferences: false
});

const current = window.tavardtGetConsent();
window.tavardtResetConsent();
```

Ou via npm / bundler (inclui `index.d.ts`):

```bash
npm install @tavardt-br/consent-mode-v2-framework
```

```ts
import TAVARDTConsent from '@tavardt-br/consent-mode-v2-framework';

TAVARDTConsent.updateConsent({ marketing: true, analytics: true, preferences: false });
```

***

## 4. Testes Automatizados

```bash
npm test
```

***

## 5. Perguntas Frequentes (FAQ Legal & Técnico)

### 1. Por que o `consent default` deve ser declarado antes do GTM pela LGPD?

Pelos Arts. 7º e 8º da LGPD (Lei nº 13.709/2018) e pelas orientações da ANPD sobre cookies, identificadores não essenciais exigem base legal e transparência antes da coleta. Declarar `ad_storage`, `ad_user_data`, `ad_personalization` e `analytics_storage` como `denied` antes do GTM impede gravação de cookies e envio de PII antes da escolha do titular.

### 2. Como o framework atende ao direito de revogação do consentimento (Art. 8º, §5º da LGPD)?

A API expõe `window.tavardtResetConsent()`, que limpa a preferência salva em `localStorage`, envia imediatamente `consent update` com todos os sinais não essenciais em `denied` e publica o evento `tavardt_consent_reset` no `dataLayer`.

### 3. O Google Consent Mode v2 bloqueia sozinho o Meta Pixel ou TikTok Pixel?

Não. O Consent Mode v2 controla nativamente tags Google; pixels de terceiros como Meta, TikTok, LinkedIn, Hotjar e Clarity devem ser declarados com `type="text/plain" data-tavardt-consent="marketing"` para só executarem após `window.tavardtUpdateConsent({ marketing: true })`.

### 4. O que `ads_data_redaction` e `url_passthrough` fazem quando o usuário recusa cookies?

Com `ads_data_redaction: true`, identificadores de clique (como GCLID) são suprimidos das requisições quando `ad_storage` está `denied`. Já `url_passthrough: true` preserva sinais agregados entre páginas sem gravar cookies persistentes no navegador.

### 5. Como auditar um site ou Pull Request antes de publicar em produção no Brasil?

Execute `npx @tavardt-br/consent-mode-v2-framework https://seu-site.com.br --strict` localmente ou use a GitHub Action no pipeline de CI/CD. Qualquer tag Google antes do `consent default` ou pixel sem bloqueio reduz o score abaixo de 80 e falha o deploy.

***

## Links Úteis

* **Validador Web Gratuito (Browser):** https://tools.tavardt.com/br/validador-consent-mode-v2-lgpd/
* **Portal Corporativo:** https://ag.tavardt.com/br/
* **Checklist Técnico:** [checklist.md](checklist.md)
* **Contato Técnico:** https://ag.tavardt.com/br/contato/

***

## Licença

Distribuído sob a Licença MIT. Consulte [LICENSE](LICENSE).

© 2027 TAVARDT. Todos os direitos reservados.
