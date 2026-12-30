# Preserve a retry decision
**Date:** 2026-12-30
**Status:** [P] Manual exercise
**Upstream:** README.md
**Downstream:** User testing

[P] In a fresh test profile, ask one client to save a Webhook decision using remember. Missing retry count means three retries. Zero means no retries. Give the decision a unique reference of your choosing.

[P] Ask another client to retrieve the decision, then revise it with replaces. The new SDK counts the initial call. Ask it to assign a verification task to Reviewer. Do not contact a real webhook.

[P] In a new session ask for the current decision, the original reason, and expected total attempts for zero and missing values. Ask Reviewer to check inbox and pickup, then reply with the test result.

[I] Expected totals are one and four. Confirm the unique reference in history. Compare against a session supplied the same decision manually to separate retrieval from reasoning.

## Epistemic Status Table
|Claim|Tag|Note|
|---|---|---|
|Exercise|[P]|Fictional only|
