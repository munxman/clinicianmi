import { runClaudeP } from "./claude";
import { MEMBER_ORDER } from "./members";
import { loadMemberPrompt, loadModeratorPrompt } from "./personas";
import type {
  CouncilEvent,
  CouncilRequest,
  MemberId,
  Profile,
  Turn,
} from "./types";

function formatProfile(profile: Profile | null): string {
  if (!profile) return "";
  const lines: string[] = [];
  if (profile.values?.trim()) lines.push(`Values: ${profile.values.trim()}`);
  if (profile.goals?.trim())
    lines.push(`Current goals: ${profile.goals.trim()}`);
  if (profile.constraints?.trim())
    lines.push(`Current constraints: ${profile.constraints.trim()}`);
  if (profile.currentlyOnMind?.trim())
    lines.push(`Currently on my mind: ${profile.currentlyOnMind.trim()}`);
  if (lines.length === 0) return "";
  return (
    "\n\n---\n\nContext about the user (use it where relevant, never parrot it back):\n" +
    lines.map((l) => `- ${l}`).join("\n")
  );
}

function formatPriorTurns(memberId: MemberId, priorTurns: Turn[]): string {
  if (priorTurns.length === 0) return "";
  const parts: string[] = ["\n\n---\n\nConversation so far in this thread:"];
  for (const t of priorTurns) {
    parts.push(`\nUser asked: "${t.question}"`);
    const mine = t.members.find((m) => m.id === memberId);
    if (mine) parts.push(`Your prior reply was:\n${mine.content}`);
  }
  return parts.join("\n");
}

function buildMemberPrompt(
  id: MemberId,
  question: string,
  priorTurns: Turn[],
  profile: Profile | null,
): string {
  const persona = loadMemberPrompt(id);
  // The Stranger gets neither profile nor prior turns - having no context is his role.
  if (id === "stranger") {
    return `${persona}\n\n---\n\nThe user's question:\n\n${question}`;
  }
  return `${persona}${formatProfile(profile)}${formatPriorTurns(id, priorTurns)}\n\n---\n\nThe user's question (current turn):\n\n${question}`;
}

function buildModeratorPrompt(
  question: string,
  completed: Record<MemberId, string>,
  priorTurns: Turn[],
): string {
  const persona = loadModeratorPrompt();
  let prior = "";
  if (priorTurns.length > 0) {
    prior = "\n\n---\n\nPrior turns in this conversation:\n";
    for (const t of priorTurns) {
      prior += `\nUser asked: "${t.question}"\nYour prior synthesis:\n${t.moderator}\n`;
    }
  }
  let transcript = "\n\n---\n\nCouncil responses (current turn):\n\n";
  for (const id of MEMBER_ORDER) {
    transcript += `### ${id}\n${completed[id]}\n\n`;
  }
  return `${persona}${prior}${transcript}---\n\nThe user's question (current turn):\n\n${question}\n\nProduce the synthesis now.`;
}

export async function* runCouncil(
  req: CouncilRequest,
  signal?: AbortSignal,
): AsyncGenerator<CouncilEvent> {
  const queue: CouncilEvent[] = [];
  let waker: (() => void) | null = null;
  const push = (e: CouncilEvent) => {
    queue.push(e);
    if (waker) {
      const w = waker;
      waker = null;
      w();
    }
  };

  const completed: Partial<Record<MemberId, string>> = {};
  let remaining = MEMBER_ORDER.length;
  let anyError = false;

  for (const id of MEMBER_ORDER) {
    push({ type: "member_start", id });
    void (async () => {
      try {
        const prompt = buildMemberPrompt(
          id,
          req.question,
          req.priorTurns,
          req.profile,
        );
        const content = await runClaudeP(prompt, signal);
        completed[id] = content;
        push({ type: "member_complete", id, content });
      } catch (err) {
        anyError = true;
        push({
          type: "member_error",
          id,
          error: err instanceof Error ? err.message : "unknown error",
        });
      } finally {
        remaining -= 1;
        if (remaining === 0) {
          void (async () => {
            if (anyError) {
              push({
                type: "moderator_error",
                error: "skipped: one or more members failed",
              });
              push({ type: "done" });
              return;
            }
            push({ type: "moderator_start" });
            try {
              const modPrompt = buildModeratorPrompt(
                req.question,
                completed as Record<MemberId, string>,
                req.priorTurns,
              );
              const modContent = await runClaudeP(modPrompt, signal);
              push({ type: "moderator_complete", content: modContent });
            } catch (err) {
              push({
                type: "moderator_error",
                error: err instanceof Error ? err.message : "unknown error",
              });
            }
            push({ type: "done" });
          })();
        }
      }
    })();
  }

  while (true) {
    if (queue.length > 0) {
      const event = queue.shift()!;
      yield event;
      if (event.type === "done") return;
    } else {
      await new Promise<void>((r) => {
        waker = r;
      });
    }
  }
}
