import { spawn } from "node:child_process";

const MODEL = process.env.COUNCIL_MODEL ?? "claude-sonnet-4-6";
const CLAUDE_BIN = process.env.CLAUDE_BIN ?? "claude";
const TIMEOUT_MS = Number(process.env.COUNCIL_TIMEOUT_MS ?? 120_000);

export async function runClaudeP(
  fullPrompt: string,
  signal?: AbortSignal,
): Promise<string> {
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
