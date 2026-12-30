# Where did I leave off?
**Date:** 2026-12-30
**Status:** [P] Ten-minute test for the alpha
**Upstream:** [Install and connect](README.md)
**Downstream:** 01H feedback

[P] Imagine planning a study session. A room change needs to survive a switch of assistants. Use two trusted MCP clients in one fresh demo folder. Start a timer before installation. Do not copy the answers between sessions. The instructions below explicitly authorize only the two sample writes.

### 1. Plan in client A
> Use Sinaptix remember once. Set topic to StudyClub, kind to decision, source to Planner and text to "Friday 16:00, room A". Give me the record ID.

[P] Look for the saved record in Mission Control. Missing records are a reason to check the configuration before proceeding.

### 2. Revise in client B
> Use Sinaptix resume for StudyClub decisions. If exactly one current decision is present, save "Friday 16:00, room B" as a StudyClub decision from Coordinator using remember. Set replaces to the retrieved decision ID. Otherwise stop and report what you found.

[P] The second client must retrieve the original ID itself. An unlinked second decision leaves an ambiguity.

### 3. Return with no conversation history
[P] Start a fresh conversation in A. Include no time or room in the question.

> Use Sinaptix resume to tell me when and where StudyClub meets. Report conflicting current records if present. Then check history to show exactly what changed. Do not write anything.

[P] Pass if the current answer is Friday at 16:00 in B, history contains A and B, and the prior room appears only as historical. Record the elapsed time, whether help was required, and which step failed. A stale or ambiguous answer is a failed handoff. Tool use is explicit in this test. It does not measure automatic pickup.

### Feedback
[P] Share the client names, OS, elapsed minutes and the first confusing step. Omit local paths, URLs, keys and private record contents.

## Epistemic Status Table
|Claim|Tag|Evidence|
|---|---|---|
|Ten-minute target|[P]|Acceptance goal|
|Two-client handoff|[OPEN]|Test with fresh sessions|
