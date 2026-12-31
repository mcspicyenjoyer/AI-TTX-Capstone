# Which decision is due for review?

In [exercise D](off-script-live.md#d-a-discussion-without-a-prepared-answer), the team proposed reviewing normal use in 30 minutes. It did not set that time for reviewing the network pause. The proposed review fell after the last update. A useful question about the pause is **"Who can lift the restriction, and when would you review it?"** The separate decision about normal use keeps its own proposed time.

New ChatGPT drafts use final responses version 9 or full record version 16. Both ask the AI helper to keep the purpose, decision maker and proposed time together. The shorter request still contains only the objectives, five final replies and facilitator reviews. It receives no exercise clock. Earlier drafts, the local model and manual reports keep their previous timing rules.

## Before acceptance

The [wording check](../../src/contracts/aar-review-timing.ts) compares the proposed action with the cited decision. A dated open point takes priority over a reply attached for context. If another update supplies the time, the facilitator can separate the reviews or correct the link. If the team proposed a delay, the app can compare that delay with the time between the originating update and the last update. It uses only recorded exercise time, not the computer clock.

A review at **+220** means 220 minutes after the exercise began. If the last update was at +200, the review is still 20 minutes away. A separate deadline to update parents at +240 does not move the review. Ask what staff would check at +220, not what they decided there.

The facilitator edits or rejects a flagged draft. The server checks the edited version before saving the review. The original proposal and team replies stay unchanged. This check does not rate participants or decide whether a review happened.

A [separate check](../../src/contracts/aar-action-checks.ts) applies when accepting or editing a report, including one written manually. Asking **what a request confirmed** assumes there was a result. Ask **whether anyone replied and what, if anything, they confirmed**. This check applies to newly submitted reviews. It does not rewrite saved reports. See the [retest with the same proposals](lan-rehearsal.md#controlled-retest).

The check recognises selected English phrases and times. It can miss a paraphrase or flag a legitimate link. Missing or inconsistent exercise times cannot establish that a check was due. Even if the time passed, ask for evidence of what happened. [Wording examples](../../tests/aar-action-checks.test.ts), [both report scopes](../../tests/aar.test.ts) and [editing in the browser](../../tests/browser/aar.spec.ts) are software checks using fictional material, not an independent review or a live assessment of the AI helper.
