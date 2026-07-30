import { spawn } from "node:child_process";

const MODEL = process.env.COUNCIL_MODEL ?? "claude-sonnet-4-6";
const CLAUDE_BIN = process.env.CLAUDE_BIN ?? "claude";
const TIMEOUT_MS = Number(process.env.COUNCIL_TIMEOUT_MS ?? 120_000);
const API_KEY = process.env.ANTHROPIC_API_KEY;

// Dormant fallback: only used if ANTHROPIC_API_KEY is set. Default path is
// the claude CLI on the user's subscription.
async function runViaApi(
  fullPrompt: string,
  signal?: AbortSignal,
): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    signal,
    headers: {
      "x-api-key": API_KEY!,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
      messages: [{ role: "user", content: fullPrompt }],
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Anthropic API ${res.status}: ${text.slice(0, 300)}`);
  }
  const data = (await res.json()) as {
    content: { type: string; text?: string }[];
  };
  return data.content
    .filter((b) => b.type === "text" && b.text)
    .map((b) => b.text)
    .join("\n")
    .trim();
}

export async function runClaudeP(
  fullPrompt: string,
  signal?: AbortSignal,
): Promise<string> {
  if (API_KEY) return runViaApi(fullPrompt, signal);
  return new Promise<string>((resolve, reject) => {
    const proc = spawn(CLAUDE_BIN, ["-p", "--model", MODEL], {
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      fn();
    };

    const timer = setTimeout(() => {
      finish(() => {
        proc.kill("SIGTERM");
        reject(new Error(`claude -p timed out after ${TIMEOUT_MS}ms`));
      });
    }, TIMEOUT_MS);

    const onAbort = () => {
      finish(() => {
        proc.kill("SIGTERM");
        reject(new Error("aborted"));
      });
    };
    signal?.addEventListener("abort", onAbort);

    proc.stdout.on("data", (d) => {
      stdout += d.toString();
    });
    proc.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    proc.on("error", (err) => finish(() => reject(err)));
    proc.on("close", (code) => {
      finish(() => {
        if (code === 0) resolve(stdout.trim());
        else
          reject(
            new Error(
              `claude -p exited ${code}: ${stderr.trim() || "no stderr"}`,
            ),
          );
      });
    });

    proc.stdin.end(fullPrompt);
  });
}
