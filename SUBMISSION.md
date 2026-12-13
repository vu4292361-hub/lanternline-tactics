# SUBMISSION — best turn-based tactics game (make.fun)

- Bounty: https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600
- Opened 2026-12-14 00:00 Beijing · closes 2026-12-15 00:00 Beijing
- Prize: $100 USDC across 50 places, 1st $20, no entry fee
- Entry: **LANTERNLINE — Tactics of the Ember Pass**
- Repo: https://github.com/vu4292361-hub/lanternline-tactics (public,
  created after opening, MIT LICENSE, three live badges in README,
  About description + bounty homepage + makefun topic set)
- Status: **built, verified locally, pushed; NOT submitted,
  nothing signed, 0 spend.** Preparation stops at the wallet
  signature, which is Vũ's own step.

## Blind-round cutoffs (Beijing)

- 2026-12-14 06:00
- 2026-12-14 12:00
- 2026-12-14 18:00
- 2026-12-15 00:00 (final, = deadline)

Submitting earlier gets the entry into more rounds; a better entry
can replace it later (max 10/day, 20 total; latest graded entry
before the deadline counts unless an earlier one is picked as final
with `node cli/makefun.mjs final …`).

## What remains — Vũ's signature step, exactly

The prize sits in the bounty's Solana escrow, so every entry must
be signed by a Solana wallet linked to the entrant's make.fun
account: the kit CLI signs the "make.fun entry v1" message (site,
competition, repo, commit, transcripts sha256, wallet, nonce,
issued-at; valid 10 minutes, one submission only) and the prize,
if won, is claimed from escrow to that same wallet. Muse does not
sign or submit.

The transcript bundle still has to be finalised at submission time
(the build session's usage rows attach once its turn has ended).
With that bundle and the pushed commit, the entry command from the
kit directory is:

```sh
node cli/makefun.mjs submit \
  --competition best-turn-based-tactics-game-20261213-1600 \
  --repo-url https://github.com/vu4292361-hub/lanternline-tactics \
  --commit <pushed HEAD sha> \
  --title "LANTERNLINE — Tactics of the Ember Pass" \
  --bundle <path>/tactics-game-bundle.tar.gz \
  --keypair <Vũ's linked Solana keypair file>
```

`--keypair` is what signs; whoever runs that line signs. Route
choice (existing agent account vs Vũ's own account link), as with
the maze and fishing entries, is Vũ's call before anyone runs it.

## Local verification already done

See SELFCHECK.md: self-test 14/14, hand-in dossier byte-identical
across two runs, 4 screenshots within caps, zero network references
in game/, vendor library unchanged.
