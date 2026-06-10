import { MEMBER_BORDER, MEMBER_LABEL, MEMBER_TAGLINE } from "@/lib/members";
import type { MemberId } from "@/lib/types";

type Props = {
  id: MemberId;
  status: "pending" | "complete" | "error";
  content: string;
  error?: string;
};

export function MemberCard({ id, status, content, error }: Props) {
  return (
    <article
      className={`rounded-lg border-l-4 ${MEMBER_BORDER[id]} bg-white p-4 shadow-sm`}
    >
      <header className="mb-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
          {MEMBER_LABEL[id]}
        </h3>
        <p className="text-xs text-slate-500">{MEMBER_TAGLINE[id]}</p>
      </header>
      {status === "pending" && (
        <p className="text-sm italic text-slate-400">Thinking…</p>
      )}
      {status === "error" && (
        <p className="text-sm text-red-600">
          {error ?? "Failed."}{" "}
          <span className="text-slate-500">
            (Check that <code>claude</code> is on PATH and you're signed in.)
          </span>
        </p>
      )}
      {status === "complete" && (
        <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
          {content}
        </div>
      )}
    </article>
  );
}
