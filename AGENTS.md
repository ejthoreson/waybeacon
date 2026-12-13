# Agent instructions

WayBeacon is an offline-first, zero-knowledge progressive web application (PWA) and static local resource graph for youth aging out of foster care, disabled young adults seeking autonomy, and housing-unstable teens, hosted at $0/month.

## Start here

The plan in charge is the working plan—the single `NN-*.md` file directly in `plans/`, or `plans/MASTER_PLAN.md` when there is none. Do not open `plans/backburner/` or `plans/archive/` unless the task cannot be done without them. Read the `Outcomes & Retrospective` section of the plan in charge first: its `Current work mode:` line says what you may change, and its `Next action:` line says what to do; if that action waits on the owner, say so and stop. Then read only the docs named by the current milestone.

Work modes: *documentation edit only* (Markdown only), *investigation only* (read-only research and API/data verification recorded in docs, plan and log), *implementation* (code, scripts, assets and tests within the authorized milestone). Only the owner sets or ends a mode, and each milestone requires the owner's go-ahead before starting. Multi-step work follows `PLANS.md`; at every stopping point update the active plan's living sections and add a short entry to `docs/LOG.md`.

## Hard boundaries

- **Zero surveillance, zero accounts, zero user DB:** Never add logins, auth providers, analytics, telemetry, error trackers, or remote user databases. All user state lives in browser `localStorage` with 1-click "Clear My Info" + Quick Exit. Full rules: `docs/SAFETY-PRIVACY.md`.
- **Verified sources only; no host boards:** Never build or link community forums, couch-surfing directories, or informal roommate finders. Only verified federal registries, state/county agencies, FQHCs/CCBHCs, and established 501(c)(3)s.
- **Safety honesty & address protection:** Never claim Quick Exit erases prior browser history or network/router logs; never publish street addresses withheld for shelter/DV safety.
- **Shard & token discipline:** Never output 50 state JSON shards in LLM text. Author only `states_index.json`, three mock shards (`OH.json`, `CA.json`, `TX.json`), and `pipeline/build_graph.py`; compile all 51 shards locally on disk. Cap automated fix retries at 2 consecutive attempts before stopping with a concise 5-line diagnostic.
- **Owner approvals:** Ask the owner before committing, pushing, deploying/publishing, fetching from a new unapproved external host/API, or adding third-party dependencies outside the active milestone plan.
- **Reference files untouched:** Never edit or commit the original reference files (`OpenLantern Prompt.docx`, `Agentic-guidance-kotor-modding/`, `Agentic-guidance-kotor-modding.zip`).

## Checks

From the repository root, before finishing any change:

    python3 tools/check_repo.py
    python3 -m unittest discover -s tests

After changing frontend (`waybeacon-client/`) or pipeline (`pipeline/`) files, also run the verification commands in `docs/QUALITY.md`. Report failures, not just edits, and never weaken a check to make it pass. When a rule can be checked by a script, add it to `tools/check_repo.py` with a unit test instead of adding prose here.

## Where things live

Each topic has one home; link to it instead of copying it. Plans: `PLANS.md`. Safety, privacy and crisis rules: `docs/SAFETY-PRIVACY.md`. Visual design, WayBeacon brand and neurodivergent UX: `docs/DESIGN-UX.md`. Data pipeline, schemas and real-world source strategy: `docs/DATA-PIPELINE.md`. Quality, testing and CI commands: `docs/QUALITY.md`. Sources and architecture principles: `docs/REFERENCES.md`. Session index: `docs/LOG.md`. Brand assets: `assets/brand/`.

Explain results to the owner in plain language. `CLAUDE.md` contains only the line `@AGENTS.md`.
