# 06. Edge cases and proposed handling

Board section K. Format: **case** → proposed handling. All were open on `f009d88`.

## Identity
- **A subdomain email is refused** (exact domain match in `handle_new_user`) → decide the policy, state it on Sign in.
- **A roll number becomes the public name** → preview plus one rename on Welcome.
- **A handle collision gets `_a3f9`** → show it on Welcome; make it renameable.
- **The Google app is still in testing mode** → only test users get in. Publish first; basic scopes need no security review, but brand verification needs a domain plus privacy and terms pages.
- **The session expires mid-upload** → keep the chosen file and show a Sign in link.

## Upload
- **A `.ipynb` is uploaded** → "Export it as .py" hint.
- **The same file twice** → "Identical to v3", no cooldown charged (compare sha256).
- **Two tabs upload at once** → tell the second that another upload just started (the DB already serialises per bot).
- **Phone browser** → "Best on desktop" note.
- **Upload while the worker is offline** → accept it; the banner explains the wait.

## Validation
- **`import torch` passes the scan but fails at reset** → state plainly that torch is unavailable.
- **No `class Agent`** → "Define a class named Agent", not a crash trace.
- **Passes but plays badly** → the version scorecard and rollback cover it.
- **Local validate passes, the server says too slow** → `validate --strict` mirrors the server's timing rules.
- **Infra fails 3 times** → no cooldown charged, Retry button.

## Matchmaking
- **House bots missing** → lobbies skip silently today. Show an admin warning.
- **A new version is uploaded mid-queue** → the old pinned version plays. Show the version per match.
- **A bot is banned while queued** → the match still plays. Say so.
- **Backlog over 60 jobs** → the round is skipped. Record it and have the countdown say so.

## Rating
- **0 games** → "Not rated yet", not a low number.
- **A house bot outranks players** → a marker or a separate tier.
- **Equal ratings** → define the tie order: games, then age.
- **A new version inherits the bot's Elo** → per-version scorecard from `match_players.submission_id`.

## Replays and time
- **Local engine older than the server's** → the CLI warns on hash mismatch.
- **No ffmpeg installed** → the in-browser viewer removes the need.
- **Tab left open overnight** → reconnect, refresh, freshness stamp.
- **Times in IST with no label** → label them "IST".

## Operations
- **Engine hash pinned wrong** → workers crash-loop. Run a live check before saving.
- **Worker VM preempted (spot)** → lease expiry requeues the job; banner after 5 min.
- **A failed match is never retried** → admin Retry.
- **Outage during the final** → extend and announce.

## Added after the constraints review
- **Realtime quota exhausted** → public pages poll; `/me` keeps realtime. If realtime drops, show "Live updates reconnecting" and fall back to polling.
- **Frames not drawn yet for an old match** → "Preparing replay", about 10 s, then play. If the render job fails, show the static final board plus Download.
- **More players than one worker can serve** (about 35 to 110) → record skipped rounds, alert the organiser, add a worker or lengthen the round interval.
- **Supabase free project paused after a quiet week** → the site is down until resumed. Run on Pro during a live season.
- **Email cap reached (100 a day on Resend free)** → the inbox still works; log the dropped emails.
