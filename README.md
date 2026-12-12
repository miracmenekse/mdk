# MDK (MM Development Kit)
**English** · [Türkçe](README.tr.md)

![Node](https://img.shields.io/badge/Node.js-built--ins%20only-339933) ![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20(untested)-lightgrey) ![UI](https://img.shields.io/badge/UI-Turkish-red)

> **MDK: AI development on subscriptions you already pay for, never "done" before tests pass.**

> Note: MDK's interface, plan files and commands are in Turkish (Epic/Story, `kos` = run, `hazir` = ready, `Kabul` = acceptance).

![MDK at a glance: from request to main branch](docs/diyagram/mimari.en.svg)

**In one sentence:** you describe the work, approve plain-language scenarios, a cheap model writes the code in an isolated Orca worktree, and only a green gate reaches the main branch. (interactive version with links to the code: download `docs/diyagram/mimari.en.html` and open it in a browser; more diagrams in [Architecture and data flow](#-architecture-and-data-flow))

## 🚦 Status (2026-12-05)

| | |
|---|---|
| ✅ **Works** | Scenario gate, tamper protection, story runs on Orca, fixed-model cost policy, cost ledger (`mdk-maliyet.mjs`) |
| 🆕 **Just built** | Desktop app (`uygulama/`, Electron): dashboard, Epic screen, status bar, macOS `.dmg` / Windows `.exe` packaging. Not tried by real users yet |
| 🚧 **Missing** | First real run on Windows, setup without a terminal, parallel Orca runs, a planner other than Claude (ACP) |
| 📄 **License** | None yet (see [License](#-license--contributing)) |

**Contents:** [About](#-about-the-project) · [Features](#-key-features) · [How it compares](#-how-it-compares) · [Architecture](#-architecture-and-data-flow) · [Quick start](#-quick-start) · [Using it with Orca](#-usage--examples-working-with-orca) · [Roadmap](#-roadmap) · [History](#-development-history)

## 📌 About the Project

People building software with AI run into two problems again and again. Cost is unpredictable: on credit-based tools the agent burns credits while trying to fix its own mistakes (the "death loop"). And nobody really knows whether the work is done: the agent says "done" but nothing was tested. Non-technical users have a third problem on top: it's hard to tell what's happening in a terminal.

MDK splits work into plain-language **scenarios**. The user approves them, the gate (test) is derived from them, a cheap model writes the code, and the work counts as done only when the gate is green. The models come from subscriptions the user already pays for (Claude Pro, OpenCode Go, Antigravity). MDK doesn't build what every tool already does (parallel agents, worktrees, live monitoring): it hands that to [Orca](https://github.com/stablyai/orca). It keeps only what sets it apart: the scenario gate, tamper protection, the model policy and per-story cost.

## ✨ Key Features

- **Scenario gate:** a story's `- Kabul:` line is a list of "Given …, when …, expect …" scenarios. With `Kabul onayı: zorunlu` (acceptance approval: required), a story won't run until the user approves it, and the planner AI can't write that approval itself. The gate file must contain a case tagged `Senaryo N` for every scenario (`mdk-senaryo.mjs`).
- **Gate and tamper protection:** the gate has to be red before any code is written. If the executor touches `test/`, `kapi/`, `*.test.*` or `PLAN.md`, the attempt is rejected. A regression run follows the gate.
- **Runs on Orca:** `node mdk-orca.mjs kos <no>` has an Orca worker do the story in its own worktree and runs the gate there. Only a green result reaches the main branch, as a single commit.
- **Cost policy:** `Görev <type>:` lines list only subscription models. With `Model politikası: sabit` (fixed model), each story gets at most 2 tries on one model, then one try on a stronger model, then it goes to the coder sub-agent. This avoids losing the prompt cache every time the model changes. Quota messages tell the monthly Go quota apart and show when it resets.
- **Multiple executors:** the planner can be Claude Code or Antigravity, and both drive MDK through the same MCP server (`mdk-mcp.mjs`). Code is written by OpenCode, Claude (Haiku) or an Orca worker.
- **Metrics and panel:** model, duration, attempts and result are logged per story to `metrikler.jsonl`, and `mdk-olc.mjs` measures executor tokens. A local panel (`127.0.0.1:4747`) shows Epic/Story status and approval buttons. The panel is currently frozen and will be cut down.

## ⚖️ How it compares

Sources: `strateji/rakipler.md` (2026-11-15), `strateji/katman-raporu.md` (2026-11-23), `strateji/teknik/`. None of these products were installed or tried. The information comes from repo summaries, code reviews (done with Copilot, then spot-checked) and research reports.

| | For | Runs | Cost model | Test gate | Screen for non-technical users |
|---|---|---|---|---|---|
| **Lovable / Bolt / Replit Agent** | non-technical | cloud, browser | monthly + credits (top complaint: unpredictable bills) | no | yes, one click to start |
| **Dyad** | semi-technical | local desktop | your own API key | no | yes |
| **Aider** | developers | terminal | your own API key | fixes until the test command passes (optional) | no |
| **spec-kit / OpenSpec / BMAD** | developers | inside an agent | the agent's | gives specs, runs no gate | no |
| **claude-code-router** | developers | local proxy | model routing | no | no |
| **Orca** | developers | local desktop + CLI | the agent's | no (`gate-create` waits for a human, runs no tests) | parallel agents, live terminals |
| **MDK** | semi-technical, aiming at non-technical | local (macOS; no real Windows run yet) | existing subscriptions, one fixed model per story | **required, from approved scenarios** | panel; the intent-check screen is still planned |

**Where MDK actually stands:**
- **Quality gate** is the only layer where MDK is ahead. No other tool was found with the whole loop: approved scenario → gate red first → cheap model → tamper protection → regression. The approach rests on a TDFlow finding: when humans write the tests, agents succeed 94.3% of the time; when agents write their own tests, 69.8%.
- On specs, orchestration, model routing and boards, existing tools are more mature. So MDK doesn't compete with them; it uses them (Orca, OpenCode, the spec-kit scenario format).
- The biggest gap is **setup**. Lovable runs in the browser and Dyad is a single download, while MDK still needs a terminal, Node, Git and at least one AI CLI.
- Orca is a layer MDK uses, not a competitor. It is MIT licensed and connected through one adapter file, so if Orca changes or disappears, only `mdk-orca.mjs` changes.

## 🛠 Tech Stack

- **Runtime:** Node.js. The core uses built-in modules only: no `package.json`, no dependencies, ES modules (`.mjs`). The only exception is the desktop app in `uygulama/` (Electron + electron-builder as devDependencies). Developed on Node 26; the minimum version has not been tested.
- **Version control:** Git (worktrees, squash merge, revert-based undo).
- **Orchestration:** Orca 1.4.273, either `orca serve` (headless runtime) or the desktop app left open.
- **Executors:** OpenCode 1.19 (OpenCode Go models), Claude Code (planner + Haiku coder), Antigravity `agy` (second planner), Cursor CLI (optional).
- **Planner link:** MCP over stdio, JSON-RPC 2.0, no SDK (`mdk-mcp.mjs`).
- **Panel:** Node HTTP server + plain HTML/JS, bound to `127.0.0.1` only.
- **Desktop app:** Electron 45 (`uygulama/`): opens a window and starts the panel server in the background; `npm run paket` builds `.dmg` / `.exe`.
- **Design (optional):** Figma + a Talk to Figma relay (`mdk-figma.mjs`).

## 🏗 Architecture and Data Flow

Diagrams are generated with [Archify](https://github.com/tt-a1i/archify). Sources live in `docs/diyagram/*.json`; every box links to the matching lines of code on GitHub (in the interactive `*.html` versions). How to update them: `docs/diyagram/README.md`.

The overview diagram is [at the top of this page](#mdk-mm-development-kit). Its boxes and arrows show the `mdk-orca.mjs` path.

<details>
<summary>Mermaid source (all paths: Orca, single tree, kodcu)</summary>

```mermaid
flowchart TD
  U([User: request]) --> P[Planner: Claude Code or Antigravity]
  P --> E[mdk-epic.mjs: open Epic, write stories<br/>Kabul = scenarios]
  E --> A{User approved the scenarios?}
  A -- no --> W[Story does not run, exit 5]
  A -- yes --> K[Gate: scenario-tagged test, red first]
  K --> R{Which path?}
  R -- Orca --> O1[mdk-orca.mjs kos N]
  O1 --> O2[Orca: create worktree → start worker<br/>opencode + Görev kod model]
  O2 --> O3[wait for worker_done, SURE seconds]
  O3 --> O4[Tamper check + gate in the worktree]
  R -- single tree --> M1[mdk-adim.mjs N: OpenCode, fixed model, escalation]
  R -- coder --> M2[mdk-rol.mjs kodcu N: planner's cheap model]
  O4 -- green --> G[One squash commit on main + story checked off]
  M1 -- green --> G
  M2 -- green --> G
  O4 -- red --> X[Main untouched, worktree kept for review]
  G --> L[metrikler.jsonl: executor, model, duration, result]
  L --> PN[Panel and mdk-epic durum]
```

</details>

1. The user states a request and the planner opens an Epic with `node mdk-epic.mjs ac`. Before development can start, the work file must have a filled `## Hazır çözüm` (existing solution) section. In other words, "does a tool already do this?" has to be answered first.
2. The planner writes stories into `PLAN.md`: `Ne:` (target file:lines), `Kabul:` (scenarios), `Kapı:` (gate command).
3. The user approves the scenarios, either with the "Kabul onayla" button in the panel or in chat. The story then gets `- Kabul onayı: evet`.
4. The gate is written and confirmed red while no code exists yet.
5. The story runs on one of three paths (below). If the gate is green, the change is merged to main.
6. A metrics record is written. When all of an Epic's stories are done, the Epic flips to "Tamamlandı" (done) on its own.

### The whole workflow: deterministic or AI?

Since Epic 74 an engine drives the flow: every change is written to an event log (`.mdk/olaylar.jsonl`), and `PLAN.md` and the board are generated from it. AI works in only three places: proposing the plan, writing the gate test and writing the code. Each box's tag in the diagram marks how deterministic it is:

| Tag | Meaning | Boxes |
|---|---|---|
| **deterministic** | Code or a code check: same input, same result | 9 |
| **rules first · AI fallback** | A rule table or scenario matching first, a model only if the rules give no answer | 2 |
| **AI** | A model call. Its output always passes a deterministic check | 3 |
| **human** | Your decision | 3 |

![MDK workflow: which steps are deterministic, which are AI](docs/diyagram/is-akisi.en.svg)

A red gate goes to "Failure decision" and returns to "Write the code" with a new attempt. A green gate merges to main. The watchdog that measures drift between events and files and the AI share (`node mdk-bekci.mjs`) is deterministic too. Interactive version linked to the code: `docs/diyagram/is-akisi.en.html`.

**Step by step.** The AI's share comes down to three places: it writes the plan, writes the gate test when one is missing, and writes the code. Everything else is deterministic, and no AI output reaches the next step without passing a code check. (The table splits the diagram's boxes more finely; "If red" is tagged "rules first · AI fallback" in the diagram, and the model's share is in the advisory list below.)

| # | Step | Who |
|---:|---|---|
| 1 | Board record | Deterministic |
| 2 | Epic opened | Deterministic |
| 3 | Plan | AI |
| 4 | Plan approval | Human |
| 5 | Plan validation and story writing | Deterministic |
| 6 | Ordering | Deterministic |
| 7 | Worktree | Deterministic |
| 8 | Preconditions | Deterministic |
| 9 | Gate test | AI, accepted by code |
| 10 | Code | AI |
| 11 | Verification | Deterministic |
| 12 | If red | Deterministic |
| 13 | Merge | Deterministic |
| 14 | Epic end | Deterministic |

- **Single source of state:** `.mdk/olaylar.jsonl`. The `[x]` and `- Durum:` lines in `PLAN.md`, the board state and the archive are all generated from these events (`mdk-fsm.mjs`, `mdk-izdusum.mjs`).
- **Single approval:** approving the plan is also the acceptance approval for every story. The planner cannot write this approval itself; `plan-onay` is closed to it (`mdk-koruma.mjs`).

Story 355's commits prove it (2026-12-12): only two commits belong to the AI, `08863e2` (story 355 gate) and `dd26628` (story 355, attempt 1). The commit that follows them, `f14c231` (story 355: `[x]` marked, parallel), was written by code and touched only `.mdk/olaylar.jsonl` and `PLAN.md`.

**Where the AI only advises.** None of these stop the run or change the exit code:

- **Judge:** if the gate file tags every scenario, the model is never called. This happened on story 355; the run log says "hakem: geçti (senaryo eşleme: 3 senaryo kapıda; model çağrılmadı)" (`mdk-adim.mjs`, `.mdk-log/isci-355.log`).
- **Decision model:** when every model has failed, a rule table classifies the cause first, and the model is asked only if no rule matches (`mdk-sinif.mjs`).
- **Persona discussion:** runs only when the user asks for it.
- **Epic-end review:** if `Görev inceleme:` is defined, the model reads the last story's diff; code parses the 0–100 score, and below 80 the Epic becomes "inceleme bekliyor" (review pending) (`mdk-fsm.mjs`, `mdk-incele.mjs`).

### From chat to delivery: the end-to-end flow (Orca path)

Everything that happens in the system from the moment you type a request in chat until you get the finished work. Dashed arrows are replies or results. `alt` blocks show the possible outcomes.

![From chat to delivery: one story end to end](docs/diyagram/akis.en.svg)

<details>
<summary>Detailed Mermaid sequence diagram (every branch and precondition)</summary>

```mermaid
sequenceDiagram
  autonumber
  actor You
  participant P as Planner<br/>(Claude Code / Antigravity)
  participant E as mdk-epic.mjs
  participant G as PLAN.md + git
  participant PN as Panel :4747
  participant O as mdk-orca.mjs
  participant OR as Orca
  participant W as Worker<br/>(OpenCode + Görev kod model)

  You->>P: Request in chat
  opt If plan mode is on
    P->>P: Reads the repo only, drafts a plan
    P-->>You: Plan
    You->>P: Approve the plan
  end
  P->>E: durum (what is the next move)
  P->>G: Writes epic/NO/is.md (goal, scope, existing solution)
  P->>E: ac "name" is.md
  E->>G: Epic block + commit
  E-->>P: Epic number
  opt If you ask for a discussion
    P->>E: tartis NO (persona models, 3 rounds)
    E-->>P: Proposed solution + estimated story list
    P-->>You: Impact sketch, waits for approval
  end
  P->>G: Writes stories: Ne (file:lines), Kabul (Given, when, expect), Kapı
  P->>E: gelistir NO
  Note over E: Rejects if the existing-solution section is empty
  E->>G: Status = development + commit
  P-->>You: Reads the scenarios back in plain words, asks for approval
  alt From the panel
    You->>PN: Kabul onayla on the story card
    PN->>G: Kabul onayı: evet line
  else From chat
    You->>P: Approved
    P->>G: Kabul onayı: evet line
  end
  Note over P,G: Only you can approve, the planner cannot write it on its own
  P->>G: Writes the gate test (a Senaryo N case per scenario), sees it red with no code, commits
  P->>O: MCP mdk_orca_kos NO (background) = node mdk-orca.mjs kos NO
  O->>G: Preconditions: story open, gate present, approved, gate covers scenarios, tree lock, clean tree
  alt A precondition fails
    O-->>P: Exit 4 / 5 / 8, Orca is never called
  end
  O->>OR: status (is Orca running)
  O->>OR: repo add, worktree create (branch t/mdk-NO-time, from local HEAD)
  O->>OR: mdk-koordinator terminal (opens one if missing)
  O->>OR: worker-start: opencode, model, prompt = executor rules + Kurallar + story
  OR->>W: Starts the worker in the worktree
  Note over You,OR: You can watch the worker's terminal live in Orca
  W->>W: Writes the code (only inside the worktree)
  W-->>OR: worker_done (outcome, changed files)
  O->>OR: check --wait worker_done (up to SURE = 1800 s)
  alt Timed out (usually quota)
    O->>OR: worker-stop
    O->>G: Metrics: orca, model, duration, reason=timeout
    O-->>P: Exit 6, worktree kept for review
  else Worker finished
    O->>O: Tamper check (did test/, kapi/, *.test.*, PLAN.md change)
    O->>O: Runs the gate inside the worktree
    alt Tampering, no change, or gate red
      O->>G: Metrics (failed)
      O-->>P: Exit 1, main untouched, last 30 lines of gate output
      P->>P: Reads the cause, retries, switches model or hands it to the coder
    else Gate green
      O->>G: Squash merge, story [x], commit "adım NO: title (orca/model)"
      O->>G: Metrics in metrikler.jsonl (executor orca)
      O-->>P: Exit 0
    end
  end
  Note over P,G: The steps from writing the gate to here repeat for every story
  E->>G: When all stories are done, the Epic becomes Tamamlandı on its own
  P->>G: Full test run (node test/hepsi.mjs), push if green
  P-->>You: Delivery: what changed, which scenarios passed, attempts, model, duration
  You->>You: Try it, accept it, or ask for a fix as new work
```

</details>

Known gaps on the Orca path (2026-12-05): model-written gates, regression before and after the gate, the judge and escalation exist only on the `mdk-adim.mjs` path today. On the Orca path the planner writes the gate, and the full regression runs before push. Per-story tokens and cost aren't recorded yet (Cost ledger Epic).

## 🚀 Quick Start

**Prerequisites:** a recent Node.js, Git, at least one AI CLI (Claude Code or Antigravity), OpenCode (a Go subscription is recommended), and the Orca desktop app.

```bash
git clone https://github.com/miracmenekse/mdk.git ~/mdk
cd ~/mdk
node mdk-doktor.mjs                         # checks Node, Git, executors and gh
node mdk-esitle.mjs                         # installs esit/ rules into ~/.config/opencode and ~/.claude

# Orca (WARNING: the bare Homebrew "orca" package is plotly's, a different product)
brew install --cask stablyai/orca/orca

# Connect MDK to another project:
node mdk-kur.mjs ~/my-project --ana claude,antigravity

# Panel
node mdk-panel.mjs start . 4747             # http://127.0.0.1:4747

# Desktop app (optional, new)
cd uygulama && npm install && npm start
```

`MDK-Baslat.command` (macOS) and `MDK-Baslat.cmd` (Windows) run the doctor and open the panel in one click. On Windows, give opencode's real `.exe` path (not the `.cmd` wrapper) in `MDK_OPENCODE`, and use Git Bash for gates (`MDK_BASH`). No real run has been done on Windows yet.

## 💡 Usage & Examples: working with Orca

### Who does what

| Job | Owner |
|---|---|
| Parallel workers, worktrees, coordinator/worker messages, live terminal and chat view | **Orca** |
| Stories and scenarios, user approval, writing and running the gate, tamper protection, model policy, merging to main, per-story metrics | **MDK** |
| Understanding the request, writing stories, reading red results | **Planner** (Claude Code / Antigravity) |
| Approving scenarios | **User** (only the user) |

### Step by step

> **Where to run commands:** every `node mdk-….mjs` command runs from the **project root**, not your home folder (`~`). When working on MDK itself, `cd ~/mdk` first. In another project, run the script by its full path from that project's root: `node ~/mdk/mdk-orca.mjs kos <no>` (the plan and git repo are read from the current folder).

1. **Start Orca.** Open the desktop app or start the headless runtime:
   ```bash
   orca serve                   # or open the Orca app
   cd ~/mdk
   node mdk-orca.mjs hazir      # exit 0 if ready; otherwise "Orca açık değil; `orca serve` ile başlat"
   ```
2. **Have the story written.** Describe the work to the planner. It opens the Epic and writes stories with scenarios, for example:
   ```markdown
   - [ ] 235. Kota iletileri: Go aylık kotası ve kotanın yenilenme saati
     - Kabul: Verilen Go kota hatası, olunca ileti üretilir, beklenen "aylık Go kotası doldu" denir; Verilen saat bilgisi olmayan hata, olunca ileti üretilir, beklenen saat eklenmez
     - Ne: `mdk-hata.mjs`: yeni `yenilenme(metin)` …
     - Kapı: `node test/kota-ileti.test.mjs`
   ```
3. **Approve the scenarios.** Click "Kabul onayla" in the panel, or approve in chat. Without approval the story is never sent to Orca (exit 5).
4. **Run it.** The working tree must be clean, so commit the plan first:
   ```bash
   node mdk-orca.mjs kos 235
   ```
   The planner can do the same through the MCP tool `mdk_orca_kos`, which runs in the background by default.
5. **Watch.** In Orca, two terminals appear under the repo: `mdk-koordinator` (MDK's sender terminal) and the worker's terminal, where you can follow the worker live.
6. **Result.**
   - **Green:** the worktree's change lands on main as one commit, `adım 235: <title> (orca/<model>)`, and the story is checked off.
   - **Red, tampering or no change:** main is not touched. The worktree is kept at the printed path, and the last 30 lines of gate output are shown.
   - **Timeout:** if the worker doesn't finish within `SURE` seconds (default 1800), it is stopped. The most common cause is a full model quota, because in that case the worker waits silently instead of failing.

### Model selection

The worker's model comes from the story's `- Modeller:` line, or else from the first model on the matching `Görev <type>:` line at the top of `PLAN.md` (type defaults to `kod`). Model names live only in `PLAN.md` and are never written into rule files. Effort/variant is never set.

### Which path to pick

| Path | When |
|---|---|
| `node mdk-orca.mjs kos <no>` | The new default. Isolated in a worktree, watchable live, and only green results reach main. |
| `node mdk-adim.mjs <no>` | OpenCode in the single working tree. This path has model-written gates, escalation and the full retry loop. |
| `node mdk-rol.mjs kodcu <no>` | When subscription quota is full or escalation also failed: uses the planner's own cheap model (Claude → Haiku). |
| `node mdk-paralel.mjs <no> <no>…` | Parallel runs for stories that touch separate files. Will be retired once the Orca path proves itself on real stories. |

### Exit codes (`mdk-orca.mjs kos`)

| Code | Meaning |
|---|---|
| 0 | passed (or already done) |
| 1 | gate red, tampering, no change, or merge failed; main untouched |
| 4 | precondition: dirty tree, Orca not running, no model, no gate, not a git repo |
| 5 | scenario approval pending, or the gate doesn't cover the scenarios |
| 6 | worker didn't finish in time (usually quota); worker stopped |
| 8 | another runner is active in this working copy |

![Where is my story? States and exit codes](docs/diyagram/story-durum.en.svg)

### Other common commands

```bash
node mdk-epic.mjs durum        # what's the next move
node mdk-geri-al.mjs <no>      # undo a finished story via git revert
node mdk-olc.mjs               # executor token measurement
node karsilastir.mjs           # results per model
node mdk-maliyet.mjs [--epic N] [--ay YYYY-MM] [--json]   # cost ledger: per day, Epic, story, executor; subscription share
node mdk-arsiv.mjs             # move finished Epics to PLAN-gecmis.md
node test/hepsi.mjs            # full test suite (required before push, ~3 min)
```

### Measurements

| Measurement | Value | Source |
|---|---|---|
| Orca end-to-end trial | worker finished in 14 s, gate green in the worktree, one commit on main | `strateji/is-orca-adaptoru.md` |
| `PLAN.md` size (context diet) | 290 KB → 29 KB (−90%; the < 20 KB target was missed) | `strateji/is-baglam-diyeti.md` |
| Executor baseline (before) | median 12 turns, ~326k tokens per story; 33% of runs read `PLAN.md` | same |
| Claude tokens bound to stories (Dec 2026, this repo) | 53.9M in total: ~15.0M stories, ~10.6M Epic planning, ~4.1M kodcu runs, ~24.0M outside any story window | `node mdk-maliyet.mjs --ay 2026-12` |
| Stories finished by a cheap model + gate | ~33–38% of 226 stories | `strateji/kullanilamazlik.md` |

## 🗺 Roadmap

Order, approved by the user on 2026-12-03: context diet → scenario gate → cost policy → Orca adapter → cost ledger → ACP + "Claude out" → panel shrink.

- [x] Epic 56: context diet (PLAN archive, "existing solution" check enforced in code, token measurement)
- [x] Epic 57: scenario gate (gates derived from approved scenarios)
- [x] Epic 58: cost policy (subscription models, one fixed model per story, quota reset time)
- [x] Epic 59: Orca adapter (`mdk-orca.mjs`, MCP `mdk_orca_kos`), verified against real Orca
- [x] Epic 60: cost ledger (`mdk-maliyet.mjs`): tokens on every executor record (Claude JSON output, Orca worker from opencode's database), Claude sessions bound to story time windows, subscriptions and share of fee in `fiyat.json`
- [ ] Enter the missing subscription fees and quotas (OpenCode Go, Google AI) and Claude Pro's renewal day
- [x] Epic 61: desktop app (Electron): window and background panel server, dashboard, Epic screen, status bar, `.dmg` / `.exe` packaging
- [ ] ACP and "Claude out", so the system runs the same with a planner other than Claude (e.g. Antigravity)
- [ ] Shrink the panel to one intent-check screen (request, scenarios, gate result, cost from `mdk-maliyet.mjs --json`, approval); sketch first
- [ ] Panel-driven Epic session: a request typed in the panel opens a Claude session in plan mode and the flow continues from there
- [ ] Retire `mdk-paralel` and `mdk-dagit` once the Orca path is proven
- [ ] Detect a full quota without waiting for the timeout ("usage limit" in the worker terminal)
- [ ] Teach `mdk-olc` coder/agy records; take the context diet's "after" measurement
- [ ] The Orca adapter runs one story at a time with an `opencode` worker only; parallel Orca runs aren't wired yet
- [ ] First real run on Windows; setup without a terminal (the commercialization gate)

## 📄 License & Contributing

There is **no license yet**. License and pricing won't be discussed until the commercialization gate is passed: setup without a terminal, plus three real users finishing a piece of work end to end.

Contribution rules are in `CLAUDE.md` (Turkish). In short: a story is a vertical slice (1–3 files, one gate); gate files and `PLAN.md` are off limits to executors; `node test/hepsi.mjs` must be green before pushing.

## 📈 Development History

| Version / PR | Date | What changed |
|---|---|---|
| — | 2026-10-17 | First version: plan, gate tests, OpenCode runner |
| — | 2026-11-14 | Runners and tests moved from bash to Node (for Windows); Epic/Story in the UI |
| — | 2026-11-15 | Second planner (Antigravity), MCP server, provider error handling, judge model, market radar |
| — | 2026-12-03 | Context diet (`PLAN.md` −90%) and scenario gate: no story runs without user approval |
| — | 2026-12-04 | Fixed-model policy on subscription models and the Orca adapter: stories run in an Orca worktree and only green results reach main |
| — | 2026-12-05 | README in English and Turkish |
| — | 2026-12-05 | Cost ledger (Epic 60): `node mdk-maliyet.mjs` reports tokens, API-equivalent cost and subscription share per day, Epic, story and executor |
| — | 2026-12-05 | Architecture, end-to-end flow and story states shown as Archify diagrams (SVG); sources in `docs/diyagram/` |
| — | 2026-12-05 | Desktop app (Epic 61, `uygulama/`) and a new README landing: overview diagram, status table and contents at the top |
| — | 2026-12-09 | Deterministic engine (Epic 74) and a whole-workflow diagram: every box is tagged deterministic, rules first or AI (`docs/diyagram/is-akisi.*`) |
| — | 2026-12-12 | Step-by-step workflow: a who-does-what table for the 14 steps, the single source of state and the single approval; the three places AI produces content, plus advisory-only AI places, documented with story 355's commits |
