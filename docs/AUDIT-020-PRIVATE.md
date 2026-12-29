# Audit 0.20 - Conclave

Baseline e276296e44198bee63871b0bd3767284b10f3b85. Scope: synthetic loopback arbiter, SQLite memory and existing temporary isolated databases, deterministic client VM, local relay fixtures. No production access, no real records, no engine/codec changes or release.

## Confirmed defects and regression tests

- Delayed authoritative 404 for a departed lobby erased a newly admitted seat; late responses now belong to the captured session identity, not the current global session. Simultaneous poll and command on an expiring room also previously redirected a failed command retry to the replacement room. Retry is now bound to the original path and session, old results cannot change the new UI or retry against it. Leaving a lobby during a command is disabled and guarded.
- Ambiguous 2xx admission responses (proxy JSON, proxy HTML, or incomplete JSON marked as arbiter) previously consumed the pending claim and could save an unusable session. Require arbiter provenance and validate admission identity/shape before storage. Ambiguous success stays recoverable via the same claim, without creating duplicate rooms.
- The authenticated history list omitted an actual en passant capture because it only considered removal on the target square. The corrected view uses recorded source pawn movement + diagonal advance + empty destination + removed opposing pawn on the original rank + new grave membership. Attack geometry is unchanged. Verified ordinary capture, standard EP in both camps and both Zephyr seam directions, plus a negative adjacent sacrifice without completed pawn movement. The response retains existing public type/color/special keys; no piece IDs or private state added.
- Both client DOM fixtures lacked style.removeProperty, throwing during lobby rendering and sometimes being swallowed as network errors. Added the missing browser API to the test mocks; re-ran existing suites.

Six client checks fail on original source with corrected harness, then pass corrected; EP real arbiter is RED on old projection and GREEN on corrected (two grouped tests, five actual games + negative control).

## Independent targeted checks

- node --test qa/a020-private-session-race.test.mjs qa/a020-private-history-capture.test.mjs: 8/8.
- node --test qa/private-sync.test.mjs qa/private-maintenance-client.test.mjs qa/private-history-race.test.mjs: 14/14 after session correction; client hardening additionally 3/3 after response provenance correction.
- node --test qa/private-hardening-client.test.mjs qa/private-hardening.test.mjs qa/private-lobby-presence.test.mjs qa/private-proxy.test.mjs qa/private-vpc-worker.test.mjs: 21/21.
- node --test qa/private-rematch.test.mjs qa/private-server.test.mjs qa/private-history-race.test.mjs qa/private-gate.test.mjs qa/koumei-private-server.test.mjs qa/koumei-corruption-audit.test.mjs qa/koumei-relay-review.test.mjs qa/private-codec.test.mjs: 12/12; codec test includes initial 134 roster states, 121 first-power states; Koumei fixture consumes twelve distinct per-seat casts and verifies fresh rematch, durable recovery, public/private boundaries.
- node --test qa/private-history.test.mjs: 3/3 within targeted history run.

Static review: fixed binding, authenticated neutral-service bridge, allowlisted routes, bounded request payloads, origin/host/client IP, seat hash auth, room quotas and presence, transaction receipts, canonical message replay, history cache keys, private per-seat committed tapes, publication privacy. No further proven defect in these checked areas. This is not a security certification or live production/load test; visual browser acceptance belongs to the integration audit. Wire/engine/codec/storage schema unchanged. Add both new a020-private tests to the main npm test set when integrating.


## Round 2 (baseline 34d9ef5ba6aaf89a3d83ab42ccaedeb81c03ee04)

- Incremental live journal entry did not use the fixed historical capture projection: real GET/command after EP reported no captures until batch history was loaded. Add only the existing safe summary capture field to view.lastEvent, derived at read time (no storage or rules change). Live command, opponent poll and history list now agree on all five previous cases, including both seam captures.
- A well-formed stale list older than the already-observed live seq at dispatch caused immediate repeated journal requests. Reject impossible regression and expose existing Retry control; permit valid delayed responses that match dispatch seq and one catch-up read for subsequent live action. New isolated timing tests: old 3/4, corrected 4/4.
- A malformed arbiter-marked JSON view with higher version and missing seat structure could poison client state and prevent reconnect to the valid lower version. Validate identity, version/sequence, room envelope, seats and essential game collections before changing live state, sending command success or consuming pending admission. Actual loopback + one corrupt response reproduces disconnect persisting on original; corrected client keeps seat, reconnects and accepts the next valid command. No trust in client for legal authority.
- Targeted after repairs: session/sync/client-hardening/maintenance/history races 26/26, server/rematch/history/capture 7/7. Original local soak from round2 baseline (before repairs) completed 125 logical seconds (130 wall), 4 simultaneous rooms/8 seats; 515 requests, 496 actual HTTP, 493 backend successes, expected 404/429, 0 unexpected backend errors, lost committed command duplicated exactly once, actual SQLite restart and reload recovered all seats, no more than one poll per profile. P95 local HTTP 59 ms overall (simulated jitter, local only, not public performance). Old soak emits a hardcoded historical base label; actual checkout was this round2 baseline with tests started before modifications.

No live or private records accessed, no API route or engine/codec/schema revision change; one additive public lastEvent.captures field uses the same data/DTO keys as existing history list. This does not claim exhaustive validation or security certification.
