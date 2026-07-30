"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  Conversation,
  CouncilEvent,
  MemberId,
  Profile,
  Turn,
} from "@/lib/types";
import { MEMBER_ORDER } from "@/lib/members";
import {
  loadConversations,
  loadProfile,
  saveConversations,
  saveProfile,
} from "@/lib/storage";
import { parseCouncilSSE } from "@/lib/sse";
import { ConversationSidebar } from "./ConversationSidebar";
import { TurnCard, type TurnCardData } from "./TurnCard";
import { QuestionInput } from "./QuestionInput";
import { ProfileEditor } from "./ProfileEditor";

function newPending(question: string): TurnCardData {
  const members = {} as TurnCardData["members"];
  for (const id of MEMBER_ORDER) {
    members[id] = { status: "pending", content: "" };
  }
  return {
    question,
    members,
    moderator: { status: "idle", content: "" },
  };
}

function turnFromPending(p: TurnCardData): Turn {
  return {
    question: p.question,
    members: MEMBER_ORDER.map((id) => ({
      id,
      content: p.members[id].content,
    })),
    moderator: p.moderator.content,
  };
}

function turnToCardData(t: Turn): TurnCardData {
  const members = {} as TurnCardData["members"];
  for (const id of MEMBER_ORDER) {
    const found = t.members.find((m) => m.id === id);
    members[id] = {
      status: "complete",
      content: found?.content ?? "(missing)",
    };
  }
  return {
    question: t.question,
    members,
    moderator: { status: "complete", content: t.moderator },
  };
}

function makeId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function makeTitle(q: string): string {
  const t = q.trim().replace(/\s+/g, " ");
  return t.length > 60 ? t.slice(0, 60) + "…" : t;
}

export function CouncilView() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pending, setPending] = useState<TurnCardData | null>(null);
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setConversations(loadConversations());
    setProfileState(loadProfile());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveConversations(conversations);
  }, [conversations, hydrated]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  );

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [activeConv?.turns.length, pending]);

  const pendingFailed =
    !!pending &&
    (MEMBER_ORDER.some((id) => pending.members[id].status === "error") ||
      pending.moderator.status === "error");

  const handleSubmit = useCallback(
    async (question: string) => {
      if (pending && !pendingFailed) return;
      if (abortRef.current) abortRef.current.abort();

      let conv = activeConv;
      let convId = activeId;
      if (!conv) {
        const id = makeId();
        const fresh: Conversation = {
          id,
          title: makeTitle(question),
          turns: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        setConversations((cs) => [fresh, ...cs]);
        setActiveId(id);
        conv = fresh;
        convId = id;
      }

      const pendingTurn = newPending(question);
      setPending(pendingTurn);

      const ac = new AbortController();
      abortRef.current = ac;

      try {
        const res = await fetch("/api/council", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            priorTurns: conv.turns,
            profile,
          }),
          signal: ac.signal,
        });

        if (!res.ok || !res.body) {
          const errText = await res.text().catch(() => "");
          setPending((p) =>
            p
              ? {
                  ...p,
                  moderator: {
                    status: "error",
                    content: "",
                    error: `HTTP ${res.status}: ${errText || "no body"}`,
                  },
                }
              : null,
          );
          return;
        }

        let finalPending = pendingTurn;
        for await (const event of parseCouncilSSE(res.body)) {
          finalPending = applyEvent(finalPending, event);
          setPending({ ...finalPending });
          if (event.type === "done") break;
        }

        const allOk =
          MEMBER_ORDER.every(
            (id) => finalPending.members[id].status === "complete",
          ) && finalPending.moderator.status === "complete";

        if (allOk && convId) {
          const persistedTurn = turnFromPending(finalPending);
          setConversations((cs) =>
            cs.map((c) =>
              c.id === convId
                ? {
                    ...c,
                    turns: [...c.turns, persistedTurn],
                    updatedAt: Date.now(),
                  }
                : c,
            ),
          );
          setPending(null);
        }
        // If not all ok, leave the pending card visible so the user sees the error.
      } catch (err) {
        const msg = err instanceof Error ? err.message : "unknown";
        setPending((p) =>
          p
            ? {
                ...p,
                moderator: { status: "error", content: "", error: msg },
              }
            : null,
        );
      } finally {
        abortRef.current = null;
      }
    },
    [activeConv, activeId, profile, pending, pendingFailed],
  );

  const handleStop = () => {
    if (abortRef.current) abortRef.current.abort();
    setPending((p) => {
      if (!p) return null;
      const members = { ...p.members };
      for (const id of MEMBER_ORDER) {
        if (members[id].status === "pending") {
          members[id] = { status: "error", content: "", error: "Stopped." };
        }
      }
      return {
        ...p,
        members,
        moderator:
          p.moderator.status === "complete"
            ? p.moderator
            : { status: "error", content: "", error: "Stopped." },
      };
    });
  };

  const handleNew = () => {
    if (abortRef.current) abortRef.current.abort();
    setActiveId(null);
    setPending(null);
  };

  const handleSelect = (id: string) => {
    if (pending) {
      if (!confirm("A council is currently deliberating. Switch threads anyway?"))
        return;
      if (abortRef.current) abortRef.current.abort();
      setPending(null);
    }
    setActiveId(id);
  };

  const handleDelete = (id: string) => {
    setConversations((cs) => cs.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
      setPending(null);
    }
  };

  const handleSaveProfile = (p: Profile | null) => {
    setProfileState(p);
    saveProfile(p);
  };

  const handleImport = (imported: Conversation[]) => {
    setConversations((cs) => {
      const existing = new Set(cs.map((c) => c.id));
      const merged = [...cs];
      let added = 0;
      for (const c of imported) {
        if (c && typeof c.id === "string" && !existing.has(c.id)) {
          merged.push(c);
          added++;
        }
      }
      alert(`Imported ${added} thread${added === 1 ? "" : "s"}.`);
      return merged;
    });
  };

  const turnsToShow: TurnCardData[] = useMemo(() => {
    const out: TurnCardData[] = [];
    if (activeConv) {
      for (const t of activeConv.turns) out.push(turnToCardData(t));
    }
    if (pending) out.push(pending);
    return out;
  }, [activeConv, pending]);

  return (
    <div className="flex h-screen bg-slate-50">
      <ConversationSidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={handleSelect}
        onNew={handleNew}
        onDelete={handleDelete}
        onOpenProfile={() => setShowProfile(true)}
        onImport={handleImport}
      />
      <main className="flex flex-1 flex-col overflow-hidden">
        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-6">
            {turnsToShow.length === 0 && (
              <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Bring a question to the council.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Five members respond. A moderator names the disagreement and
                  picks a direction.
                </p>
                {!profile && (
                  <p className="mt-3 text-xs text-slate-500">
                    Tip:{" "}
                    <button
                      onClick={() => setShowProfile(true)}
                      className="underline hover:text-slate-700"
                    >
                      add a profile
                    </button>{" "}
                    so the council (except the Stranger) knows what you care
                    about.
                  </p>
                )}
              </div>
            )}
            {turnsToShow.map((data, i) => (
              <TurnCard key={i} data={data} turnNumber={i + 1} />
            ))}
          </div>
        </div>
        <div className="border-t border-slate-200 bg-white px-4 py-3">
          <div className="mx-auto max-w-4xl">
            <QuestionInput
              onSubmit={handleSubmit}
              onStop={handleStop}
              disabled={!!pending && !pendingFailed}
              placeholder={
                activeConv && activeConv.turns.length > 0
                  ? "Follow up with the council. Cmd/Ctrl+Enter to submit."
                  : "What's the question for the council? Cmd/Ctrl+Enter to submit."
              }
            />
          </div>
        </div>
      </main>
      <ProfileEditor
        open={showProfile}
        initial={profile}
        onClose={() => setShowProfile(false)}
        onSave={handleSaveProfile}
      />
    </div>
  );
}

function applyEvent(p: TurnCardData, event: CouncilEvent): TurnCardData {
  switch (event.type) {
    case "member_start":
      return {
        ...p,
        members: {
          ...p.members,
          [event.id]: { status: "pending", content: "" },
        },
      };
    case "member_complete":
      return {
        ...p,
        members: {
          ...p.members,
          [event.id]: { status: "complete", content: event.content },
        },
      };
    case "member_error":
      return {
        ...p,
        members: {
          ...p.members,
          [event.id]: { status: "error", content: "", error: event.error },
        },
      };
    case "moderator_start":
      return { ...p, moderator: { status: "pending", content: "" } };
    case "moderator_complete":
      return {
        ...p,
        moderator: { status: "complete", content: event.content },
      };
    case "moderator_error":
      return {
        ...p,
        moderator: { status: "error", content: "", error: event.error },
      };
    case "done":
      return p;
  }
}
