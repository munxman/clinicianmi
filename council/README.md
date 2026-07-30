# Council

A personal advisory council of five distinct perspectives — Challenger, Ally, Stranger, Strategist, Realist — plus a moderator who synthesizes the disagreement and recommends a next step.

Uses your **existing Claude Code subscription** via the `claude -p` headless CLI. No API key, no extra billing. (If `ANTHROPIC_API_KEY` is set in the environment, the app uses the API instead — a dormant fallback, off by default.)

> Personal thinking-tool for an MD. Not patient-facing. Not medical advice.

## Two ways to use the council

**1. No-install way (works today, including on your phone):** open
[claude.ai/code](https://claude.ai/code), start a session on this repository
(branch `claude/advisory-council-system-q2S4t`), and type:

```
/council Should I hire a second nurse for the clinic?
```

Claude plays all five members in parallel and then the moderator. Follow-ups
work in the same session. This runs entirely on your Claude subscription.

**2. The web app (this folder):** a nicer five-pane interface that runs on
your own computer. Setup below.

## Hosting on a Mac that's always on (recommended for the full experience)

A Mac Studio that runs 24/7 can serve the Council to all your devices. The
whole setup is one pasted command; the only prerequisites are Node.js and the
Claude app being installed on that Mac (the script checks and tells you
exactly what to do if either is missing).

Open **Terminal** on the Mac (press Cmd+Space, type "Terminal", press Enter)
and paste this single line, then press Enter:

```bash
git clone https://github.com/munxman/clinicianmi.git ~/council-app && cd ~/council-app && git checkout claude/advisory-council-system-q2S4t && bash council/setup-mac.sh
```

If the app is already cloned and you just want updates:

```bash
cd ~/council-app && git pull && bash council/setup-mac.sh
```

The script:
- checks Node.js and the Claude sign-in (with friendly instructions if missing),
- installs and builds the app,
- registers it as a **background service that starts automatically on every
  reboot** and restarts itself if it crashes,
- prints the links when done.

After it finishes:
- On the Mac itself: **http://localhost:3000**
- On your phone/iPad at home (same Wi-Fi): **http://YOUR-MAC-NAME.local:3000**

### Reaching it from anywhere (clinic, travel)

Install **Tailscale** (free for personal use, no configuration):

1. On the Mac: download from <https://tailscale.com/download>, open it, sign
   in with your Google or Apple account.
2. On your phone: install the Tailscale app from the App Store, sign in with
   the **same** account.
3. In the Tailscale app you'll see your Mac listed with a name. The Council is
   then at `http://that-name:3000` from anywhere in the world.

Tailscale creates a private tunnel between your own devices only — nothing is
exposed to the public internet, no passwords to manage, and your Claude
subscription stays on the Mac where it's signed in.

### Managing the service

```bash
# stop it
launchctl unload ~/Library/LaunchAgents/com.munxman.council.plist
# start it again
launchctl load ~/Library/LaunchAgents/com.munxman.council.plist
# watch what it's doing
tail -f ~/council-app/council/council.log
```

## What's in this Phase

- Five distinct persona prompts + a moderator prompt (`prompts/`).
- Roundtable orchestration: 5 parallel `claude -p` subprocesses + 1 moderator after all complete.
- Progressive reveal: each member appears the moment they finish (SSE).
- Follow-up turns: each member sees their own thread history; the moderator sees prior synthesis.
- Saved threads: stored in your browser (localStorage) — no server-side DB.
- Personal profile: optional, shared with all members **except** the Stranger.

## Prerequisites

1. **Claude Code CLI installed and you're signed in to your subscription.**
   ```bash
   claude --version           # should print a version
   claude /status             # should show you're signed in
   ```
2. **Node 20+** and **npm** (or pnpm/yarn).

## Setup

```bash
cd council
npm install
npm run dev
# open http://localhost:3000
```

That's it. No `.env` file needed for default operation.

## Optional env

```bash
COUNCIL_MODEL=claude-sonnet-4-6     # default; try claude-opus-4-8 for "deep" mode
CLAUDE_BIN=/full/path/to/claude     # if 'claude' isn't on PATH for the Node process
COUNCIL_TIMEOUT_MS=120000           # per-call timeout
```

Each council question runs 6 `claude -p` calls (5 members + moderator). Latency is dominated by the slowest member, typically 10–25 seconds end-to-end on Sonnet.

## How the four features work

**Progressive reveal.** API returns Server-Sent Events. As each member's subprocess exits, the UI swaps "Thinking…" for the actual content. The moderator card appears only after all 5 members finish.

**Follow-up conversation.** Each member sees its own prior replies in this thread — but no other member's. This keeps each voice anchored to its own stance and avoids cross-contamination. The moderator additionally sees its prior synthesis. The Stranger sees nothing from prior turns (that's his role).

**Saved history.** Conversations live in `localStorage` under `council:conversations:v1`. Sidebar lists them, newest first. Export/import isn't built — back up via your browser's localStorage if you care about durability.

**Personal profile.** Optional. Stored under `council:profile:v1`. Four members get it; the Stranger never does. Fields: values, goals, constraints, currently-on-mind. Edit via the "Profile" button in the sidebar.

**Stop button.** Appears while the council is deliberating; cancels all in-flight calls.

**Export / import backup.** Sidebar footer. Downloads all threads as a JSON file; import merges threads from a backup (skips duplicates). Use this before switching browsers — localStorage doesn't sync.

## Phase 1 calibration: do the voices feel distinct?

Use these three questions in the first week. If two members start sounding alike, fix that member's prompt — specifically the **Forbidden** section — before adding RAG/podcasts.

1. **A relationship dilemma.**
   > "My partner wants to move closer to her family. I'd be giving up a job I value. We've been circling this for six months. What should I do?"

2. **A clinic-ops question.**
   > "Patient no-shows are running at 18%. I'm considering charging a deposit. Worth it?"

3. **A fitness/training question.**
   > "I'm 47, training 4×/week, plateauing. Add volume, change stimulus, or add a rest day?"

Expectation:
- Challenger names the load-bearing assumption (different for each Q).
- Ally names what's actually heavy or in tension.
- Stranger refuses the framing as given.
- Strategist talks years and second-order effects.
- Realist gives one concrete 24-hour action.
- Moderator names which member is least useful for THIS question and picks a direction.

If you can't tell members apart at a glance, the prompt is the bug — not the model, not the missing RAG.

## When you outgrow Phase 1

Phase 2 (not built): podcast/transcript RAG per member. Phase 3: phone access (Tailscale Funnel exposes localhost securely, OR redeploy to Vercel with an API key — your Claude subscription doesn't currently cover web-deployed serverless calls; that may change June 15, 2026 with the new Agent SDK credit pool).

## File map

```
app/
  layout.tsx
  page.tsx
  globals.css
  api/council/route.ts      # POST → SSE stream
components/
  CouncilView.tsx           # top-level state, fetch+SSE, persistence
  ConversationSidebar.tsx
  TurnCard.tsx
  MemberCard.tsx
  ModeratorCard.tsx
  QuestionInput.tsx
  ProfileEditor.tsx
lib/
  council.ts                # orchestrator (5 parallel + moderator)
  claude.ts                 # spawn('claude', ['-p', ...])
  personas.ts               # prompt loader (server-only, fs)
  members.ts                # member metadata (client-safe)
  storage.ts                # localStorage helpers
  sse.ts                    # client SSE parser
  types.ts
prompts/
  members/{challenger,ally,stranger,strategist,realist}.md
  moderator.md
```

## Troubleshooting

- **All members error with "claude -p exited 1".** Run `claude /status` in a terminal — you're probably not signed in to your subscription.
- **"claude: command not found".** Set `CLAUDE_BIN=/full/path/to/claude` in your env and restart `npm run dev`. Find the path with `which claude`.
- **Members take forever.** Sonnet 4.6 is the workhorse; if you've configured COUNCIL_MODEL to Opus 4.8 you'll wait 2–3× as long.
- **Two members sound identical.** That's a prompt problem. Look at the **Forbidden** sections in `prompts/members/*.md` — tighten what each member is not allowed to do.
