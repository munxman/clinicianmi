import { MEMBER_ORDER } from "@/lib/members";
import type { MemberId } from "@/lib/types";
import { MemberCard } from "./MemberCard";
import { ModeratorCard } from "./ModeratorCard";

export type TurnCardData = {
  question: string;
  members: Record<
    MemberId,
    { status: "pending" | "complete" | "error"; content: string; error?: string }
  >;
  moderator: {
    status: "idle" | "pending" | "complete" | "error";
    content: string;
    error?: string;
  };
};

export function TurnCard({
  data,
  turnNumber,
}: {
  data: TurnCardData;
  turnNumber: number;
}) {
  return (
    <section className="flex flex-col gap-4">
      <header className="rounded-md bg-slate-100 px-4 py-3">
        <p className="text-xs uppercase tracking-wide text-slate-500">
          Turn {turnNumber}
        </p>
        <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-slate-900">
          {data.question}
        </p>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        {MEMBER_ORDER.map((id) => {
          const m = data.members[id];
          return (
            <MemberCard
              key={id}
              id={id}
              status={m.status}
              content={m.content}
              error={m.error}
            />
          );
        })}
      </div>
      <ModeratorCard
        status={data.moderator.status}
        content={data.moderator.content}
        error={data.moderator.error}
      />
    </section>
  );
}
