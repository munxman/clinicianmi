import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { MemberId } from "./types";

const promptsDir = join(process.cwd(), "prompts");
const cache: Partial<Record<MemberId | "moderator", string>> = {};

export function loadMemberPrompt(id: MemberId): string {
  if (cache[id]) return cache[id]!;
  cache[id] = readFileSync(join(promptsDir, "members", `${id}.md`), "utf8");
  return cache[id]!;
}

export function loadModeratorPrompt(): string {
  if (cache.moderator) return cache.moderator;
  cache.moderator = readFileSync(join(promptsDir, "moderator.md"), "utf8");
  return cache.moderator;
}
