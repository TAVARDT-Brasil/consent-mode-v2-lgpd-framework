# Checklist Técnico LGPD, ANPD e Governança de Tags (Brasil)

**Marco Regulatório:** Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018, Art. 7º e 8º) e orientações orientativas sobre cookies e dados pessoais da ANPD  
**Mantido por:** [TAVARDT Brasil](https://ag.tavardt.com/br/)

---

## Controles Técnicos e Legais Obrigatórios

* **LGPD Art. 7º, I e Art. 8º (Consentimento Prévio e Inequívoco):** Manter `ad_storage`, `ad_user_data`, `ad_personalization` e `analytics_storage` em `denied` antes do carregamento de GTM/`gtag.js`.
* **Princípios da Transparência e Livre Acesso (Art. 6º, IV e VI):** Apresentar política de privacidade e finalidade de cookies antes da ativação de pixels de mídia e analytics.
* **Bloqueio Declarativo de Pixels de Terceiros:** Diferir Meta, TikTok, LinkedIn, Hotjar e Clarity com `type="text/plain" data-tavardt-consent="..."` até autorização expressa.
* **Minimização e Revogação Facilitada (Art. 8º, §5º):** Ativar `ads_data_redaction` e permitir revogação imediata a qualquer momento via `tavardtResetConsent()`.

---

## Ferramentas de Diagnóstico Online

Valide a implementação das suas etiquetas utilizando a suíte de diagnósticos da TAVARDT:

* [Consent Mode v2 & LGPD & ANPD Validator](https://tools.tavardt.com/br/validador-consent-mode-v2-lgpd/)
* [TAVARDT Brasil Diagnostic Portal](https://tools.tavardt.com/br/)

---

## Consultoria Especializada

Para auditoria LGPD/ANPD e governança de etiquetas no Brasil, entre em contato com a **[TAVARDT Brasil](https://ag.tavardt.com/br/contato/)**.
