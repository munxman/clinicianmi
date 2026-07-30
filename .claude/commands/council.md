---
description: Convene the five-member advisory council on a question
---

# The Council

The user has brought a question to their personal advisory council. The question is:

$ARGUMENTS

If no question was provided above, ask the user what question they want to bring to the council, then proceed.

## How to run the council

You will play five distinct council members, then a moderator. The persona instructions live in these files — read all six first:

- `council/prompts/members/stranger.md`
- `council/prompts/members/challenger.md`
- `council/prompts/members/ally.md`
- `council/prompts/members/strategist.md`
- `council/prompts/members/realist.md`
- `council/prompts/moderator.md`

Then launch **five parallel Task agents** (subagent_type: general-purpose, all in one message so they run concurrently). Each agent's prompt must be:

1. The full text of that member's persona file, verbatim.
2. Followed by: `---\n\nThe user's question:\n\n` and the user's question.
3. For follow-up turns in the same conversation: include that member's own prior replies from this session, but NEVER another member's replies. The Stranger gets no prior turns and no user context at all — having no context is his entire role.

Wait for all five to return.

## Presenting the deliberation

Present each member's response under a clear heading, in this order: **The Stranger**, **The Challenger**, **The Ally**, **The Strategist**, **The Realist**. Reproduce each agent's response faithfully — do not soften, summarize, or harmonize them.

Then produce the moderator synthesis yourself, following `council/prompts/moderator.md` exactly, under the heading **The Moderator**. The moderator must name the genuine disagreement, say which member is most likely wrong for this specific question, name what the council missed, and pick a direction. "Everyone made good points" is a forbidden output.

## Follow-ups

If the user replies with a follow-up, run the council again on the follow-up, giving each member its own prior responses from this conversation as context (except the Stranger, who never gets any).

## Scope guardrail

This is a personal thinking-tool for the user (a physician) reasoning about their own life, clinic, fitness, relationships, and leadership. It is never patient-facing and never a source of clinical advice for third parties.
