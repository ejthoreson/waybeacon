# References

## Agentic repository architecture
- [Matt Pocock, AGENTS.md guide](https://www.aihero.dev/a-complete-guide-to-agents-md): concise root instructions; progressive disclosure to domain docs.
- [AAIF, Writing an effective AGENTS.md](https://aaif.io/blog/writing-an-effective-agents-md): explicit hard boundaries, actionable exceptions, and observable checks.
- [Lauren Tan, All Code Is Slop (Except Mine)](https://ai.engineer/code/2026/talks/lauren-tan): encode recurring constraints in scripts and tests rather than prose; verify runtime behavior.
- [OpenAI, Using PLANS.md](https://developers.openai.com/cookbook/articles/codex_exec_plans): persistent living execution plans with progress, discoveries, decisions, and recovery.

## Domain, safety and data sources (to verify live in M3)
- **HRSA Data Warehouse (FQHCs):** `https://data.hrsa.gov/` (Section 330 Community Health Centers bulk datasets & Health Center Data Web Service).
- **SAMHSA Treatment Locator:** `https://findtreatment.gov/` and public OpenAPI endpoint `https://findtreatment.gov/locator/listing`.
- **HUD Exchange (CoC / YHDP Youth Housing):** `https://www.hudexchange.info/` (Continuum of Care & Youth Homelessness Demonstration Program Coordinated Entry directories).
- **ACL Independent Living (CILs):** `https://acl.gov/` and Data.gov Independent Living datasets.
- **Crisis hotlines (verified US national numbers):**
  - National Human Trafficking Hotline: `1-888-373-7888` / text `HELP` or `INFO` to `233733`
  - Suicide & Crisis Lifeline: `988`
  - National Runaway Safeline: `1-800-786-2929`
- **Fallback social directories:** `https://www.211.org/`, `https://www.findhelp.org/`, `https://www.feedingamerica.org/`.
- **Accessibility & typography:** WCAG 2.1 AAA/AA guidelines; Braille Institute `Atkinson Hyperlegible`; `Plus Jakarta Sans`.
