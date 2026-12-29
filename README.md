<p align="center">
  <a href="https://ag.tavardt.com/br/">
    <img src="https://ag.tavardt.com/assets/img/tavardt-banner.png" alt="TAVARDT" width="1024" />
  </a>
</p>

# Framework Consent Mode v2 & Auditor LGPD (`@tavardt-br/consent-mode-v2-framework`)

[![CI](https://github.com/TAVARDT-Brasil/consent-mode-v2-lgpd-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/TAVARDT-Brasil/consent-mode-v2-lgpd-framework/actions/workflows/ci.yml)
[![Diagnóstico Web](https://img.shields.io/badge/TAVARDT-Validador%20Web-1e00ff.svg)](https://tools.tavardt.com/br/validador-consent-mode-v2-lgpd/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Runtime em JavaScript puro + **Auditor CLI em 1 comando (`npx`)** + **GitHub Action** para implementar e auditar o **Google Consent Mode v2**, bloqueio prévio de pixels e conformidade técnica com a **LGPD (Lei nº 13.709/2018)** e **ANPD** — com zero dependências externas.

***

## 1. Teste seu site agora em 5 segundos (CLI Auditor)

Sem clonar repositório nem instalar dependências:

```bash
npx @tavardt-br/consent-mode-v2-framework https://seu-site.com.br
```

### Exemplo real de saída no terminal

```text
==============================================================
  TAVARDT Brasil — Auditor Consent Mode v2 & LGPD
==============================================================
  Alvo:   https://ag.tavardt.com/br/
  Score:  [####################] 100/100 (Nota A+)
  Status: CONFORME (>= 80)
--------------------------------------------------------------
  [OK]    Declaração consent default presente (+25 pts)
           Bloco inline gtag("consent", "default", ...) detectado.
  [OK]    Ordem de execução antes do GTM/gtag.js (+20 pts)
           Consent default declarado antes do carregamento de googletagmanager.com.
  [OK]    4 sinais obrigatórios v2 em "denied" (+25 pts)
           ad_storage, ad_user_data, ad_personalization e analytics_storage iniciam bloqueados.
  [OK]    ads_data_redaction & url_passthrough ativos (+10 pts)
           Proteção de GCLID/DCLID e atribuição cookieless habilitadas.
  [OK]    Sem pixels de terceiros disparando antes do aceite (+15 pts)
           Nenhum pixel direto (Meta, TikTok, LinkedIn, Hotjar, Clarity) encontrado sem bloqueio no HTML.
  [OK]    Referência de Privacidade / LGPD detectada (+5 pts)
           Menção a política de privacidade, cookies ou LGPD presente.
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

Adicione ao `.github/workflows/lgpd-audit.yml` do seu projeto:

```yaml
name: LGPD & Consent Mode v2 Audit
on: [push, pull_request]

jobs:
  consent-audit:
    runs-on: ubuntu-latest
    steps:
      - name: Auditar produção
        uses: TAVARDT-Brasil/consent-mode-v2-lgpd-framework@v1
        with:
          target: https://seu-site.com.br
          strict: 'true'
          format: 'markdown'
```

***

## 3. Implementação do Runtime no `<head>`

Insira `consent-mode-v2.js` **antes** do Google Tag Manager ou `gtag.js`:

```html
<script src="consent-mode-v2.js"></script>
```

### Bloqueio declarativo de pixels de terceiros (`Meta`, `TikTok`, `Hotjar`, etc.)

Pixels de terceiros que não suportam Consent Mode nativamente devem usar `type="text/plain"` e `data-tavardt-consent`:

```html
<script type="text/plain" data-tavardt-consent="marketing">
  // Só executa no instante em que marketing: true for concedido
  fbq('init', 'SEU_PIXEL_ID');
  fbq('track', 'PageView');
</script>
```

### API no navegador / npm (com persistência automática e TypeScript)

```javascript
// Atualiza o Consent Mode v2, persiste em localStorage (180 dias) e ativa scripts bloqueados
window.tavardtUpdateConsent({
  marketing: true,
  analytics: true,
  preferences: false
});

// Lê preferências salvas
const current = window.tavardtGetConsent();

// Revoga tudo e limpa persistência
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

## Links Úteis

* **Validador Web Gratuito (Browser):** https://tools.tavardt.com/br/validador-consent-mode-v2-lgpd/
* **Portal Corporativo:** https://ag.tavardt.com/br/
* **Checklist Técnico:** [checklist.md](checklist.md)
* **Contato Técnico:** https://ag.tavardt.com/br/contato/

***

## Licença

Distribuído sob a Licença MIT. Consulte [LICENSE](LICENSE).

© 2026 TAVARDT. Todos os direitos reservados.
