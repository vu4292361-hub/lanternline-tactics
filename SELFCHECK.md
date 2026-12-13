# SELFCHECK — LANTERNLINE vs best-turn-based-tactics-game-20261213-1600 rules

Checked 2026-12-14 (Beijing) against the bounty page and the kit's
competition.yaml / RULES.txt. Bounty: $100 USDC / 50 places, 1st $20,
opened 2026-12-14 00:00 Beijing, closes 2026-12-15 00:00 Beijing.
No entry fee shown on the page or in the brief — 0 cost; the only
signature is the entrant's own linked Solana wallet at submission.

| # | Rule | Verdict |
|---|------|---------|
| 1 | Complete turn-based tactics game in screenshots: a grid, units with moves and ranges, a turn order, an enemy force to defeat on a map that ends | PASS — cover: 11×8 grid, blue move dots + red range rings, turn-order queue (Round 2), 5 foes left on Map 1; preview shot: flank/cover damage preview with reasons + counterattack; nova shot: Map 2 ability targeting a 3-foe cluster; victory shot: Map 3 boss beaten, campaign-complete overlay |
| 2 | Played with keyboard and mouse in desktop Chrome | PASS — click move/attack/ability, hover preview; arrows/WASD cursor, Enter, Tab foe-cycle, Q ability, Space wait, M mute, R restart; buttons mirror keys |
| 3 | Static files under game/, no build step, no network request; everything loaded is under game/ or a data: URI | PASS — index.html + style.css + ES modules only; grep shows zero http(s) URLs in game/; no external assets/fonts/libraries |
| 4 | Original idea, art, sounds, names | PASS — LANTERNLINE, Ember Pass, four named heroes, Vesskar; all art drawn in code, all sound WebAudio-synthesised |
| 5 | main.ts at repo root copies game/ + screenshots/ to /output and writes dossier.json via buildDossier from vendor/makefun-game.ts | PASS — hand-in run twice locally, outputs byte-identical (diff clean), dossier.json 746,484B ≤ 1.5 MiB |
| 6 | vendor/makefun-game.ts is the kit's copy, unchanged | PASS — sha256 dc671875… matches the kit starter byte for byte |
| 7 | LICENSE at root is OSI-approved | PASS — MIT (kit starter license) |
| 8 | screenshots/: 3–4 PNG/JPEG, real renders, first by name is cover, each ≤256 KiB, long side ≤1280, short side ≥480 | PASS — 4 JPEGs, 1280×800, 113–137 KB, rendered headless-Chrome from ?shot= scenes staged from real positions |
| 9 | game/ caps: ≤993 entries, ≤48 MiB, index.html ≤1 MiB | PASS — 10 files, ~55 KB total |
| 10 | Public GitHub repo owned by the entrant, created at/after opening (2026-12-13T16:00Z) | PASS — vu4292361-hub/lanternline-tactics created 2026-12-13T16:11:29Z, public |
| 11 | README carries the competition's three live make.fun badges, no placeholders | PASS — competition + rank + reward badges with vu4292361-hub/lanternline-tactics filled in |
| 12 | GitHub About: description, website link, makefun topic | PASS — description set, homepage = bounty page, topics include makefun |
| 13 | Session started at/after opening; transcripts bundled for the gate | Session began 2026-12-14 00:05 Beijing (after 00:00 opening); bundle prepared before the signature step — see SUBMISSION.md |
| 14 | Entry signed by the account-linked Solana wallet; prize claimed to that wallet | NOT DONE BY DESIGN — Vũ's own step; nothing signed, nothing submitted, 0 spend |
| 15 | Game actually plays end to end | PASS — `node main.ts --self-test` 14/14: bot wins Maps 1–2, Map 1 won 12/12 seeds, Map 3 boss fight terminates, preview/flank/cover math, abilities, determinism, AI damages the party |

Blind rounds (Beijing): 2026-12-14 06:00 / 12:00 / 18:00 /
2026-12-15 00:00 final (= deadline). Earlier submission enters more
rounds; latest graded entry counts (max 10/day, 20 total).
