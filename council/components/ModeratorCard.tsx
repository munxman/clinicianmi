type Props = {
  status: "idle" | "pending" | "complete" | "error";
  content: string;
  error?: string;
};

export function ModeratorCard({ status, content, error }: Props) {
  if (status === "idle") return null;
  return (
    <section className="rounded-lg border-l-4 border-moderator bg-white p-5 shadow-sm">
      <header className="mb-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
          The Moderator
        </h3>
        <p className="text-xs text-slate-500">
          Synthesis. Names the disagreement, picks a direction.
        </p>
      </header>
      {status === "pending" && (
        <p className="text-sm italic text-slate-400">
          Waiting for council to finish, then synthesizing…
        </p>
      )}
      {status === "error" && (
        <p className="text-sm text-red-600">
          Moderator failed: {error ?? "unknown"}
        </p>
      )}
      {status === "complete" && (
        <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
          {content}
        </div>
      )}
    </section>
  );
}
