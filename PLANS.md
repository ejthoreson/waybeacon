# Execution plans

Use an ExecPlan for work that spans several steps, depends on uncertain external APIs or datasets, implements features or data pipelines, or prepares deployment. Small documentation fixes need none. Do not start a second plan for work an existing plan covers.

## Where plans live

- `plans/MASTER_PLAN.md` is the master plan: the project's purpose, milestones (M1–M6) and overall state. It stays in place for the life of the project.
- `plans/` also holds at most one working plan: a smaller plan for one milestone or focused task. It names what it serves in the master plan.
- `plans/PLANS_TEMPLATE.md` is the starting point for every plan.
- `plans/backburner/` holds working plans that are drafted or paused.
- `plans/archive/` holds finished working plans as history; they are not edited again except to fix links.

A working plan is named `NN-short-name.md`, where `NN` is the next unused two-digit number across `plans/` and its subfolders. It keeps that name when it moves; once Git is initialized, move it with `git mv` so history follows. After any move, `python3 tools/check_repo.py` reports backtick links pointing to the old location.

- New working plan: copy `plans/PLANS_TEMPLATE.md` to `plans/` if no working plan is there, otherwise to `plans/backburner/`.
- Switch tracks (owner decides): record where work stopped and the next action in `Outcomes & Retrospective`, add a revision note, move it to `plans/backburner/`, and move the chosen plan into `plans/`.
- Finish: when acceptance criteria pass and the owner agrees, write the retrospective, set `Current work mode: closed`, record a one-line result in `plans/MASTER_PLAN.md` Progress, and move the plan to `plans/archive/`.

## Writing a plan

A plan must let a beginner, or a fresh agent with no chat history, finish the work from the plan and the repository alone. State the purpose first, define unfamiliar terms, name files by repository-relative path, give exact working directories and commands with their expected output, and describe acceptance as observable behavior. Do not rely on external articles; restate what is needed. Keep planning phases compact and actionable—no essays or duplicated architectural background. Never infer success from a file existing.

The template's headings are the required sections, in order. Leave out an optional section rather than filling it with nothing; `tools/check_repo.py` requires the four living sections (`Progress`, `Surprises & Discoveries`, `Decision Log`, `Outcomes & Retrospective`) and a `Current work mode:` line inside `Outcomes & Retrospective`.

Milestones are short paragraphs, each independently verifiable. When an external dataset or API is uncertain (such as federal registries in M3), add an explicit read-only investigation or prototype step with keep/discard criteria before building live harvesters.

## Keeping a plan current

Update the living sections at every stopping point:
- `Progress`: split partly done items into what is done and what remains. Checklists belong only here.
- `Surprises & Discoveries`: each observation with short evidence (command output, API response, or file path).
- `Decision Log`: date, who decided (owner or agent), rationale, and alternatives rejected.
- `Outcomes & Retrospective`: results and gaps compared with the purpose, `Current work mode:`, and `Next action:`.

When revising a plan, update every affected section and add a dated entry under `Revision notes`. `docs/LOG.md` only indexes sessions and points to evidence; the plan owns execution state.

Proceed within an authorized milestone without asking about routine reversible choices, and record them. Stop at owner approval boundaries, consecutive build/test failures (after 2 attempts), and unresolved safety or data-integrity blockers. A plan never overrides the hard boundaries in `AGENTS.md`. Do not mark a milestone done until its acceptance criteria pass.
