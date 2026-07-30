"use client";

import type { Conversation } from "@/lib/types";

type Props = {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onOpenProfile: () => void;
  onImport: (conversations: Conversation[]) => void;
};

export function ConversationSidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onOpenProfile,
  onImport,
}: Props) {
  const handleExport = () => {
    const blob = new Blob([JSON.stringify(conversations, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `council-threads-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error("not an array");
        onImport(parsed as Conversation[]);
      } catch {
        alert("That file doesn't look like a Council backup.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-4 py-3">
        <h1 className="text-lg font-semibold text-slate-900">Council</h1>
        <p className="text-xs text-slate-500">Five perspectives. One synthesis.</p>
      </div>
      <div className="flex gap-2 border-b border-slate-200 px-4 py-3">
        <button
          onClick={onNew}
          className="flex-1 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          + New thread
        </button>
        <button
          onClick={onOpenProfile}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          title="Edit your profile"
        >
          Profile
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto">
        {conversations.length === 0 && (
          <p className="px-4 py-3 text-xs italic text-slate-400">
            No saved threads yet.
          </p>
        )}
        <ul>
          {conversations
            .slice()
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .map((c) => {
              const active = c.id === activeId;
              return (
                <li key={c.id}>
                  <div
                    className={`group flex items-start justify-between gap-2 border-b border-slate-100 px-4 py-2 text-sm ${
                      active ? "bg-slate-100" : "hover:bg-slate-50"
                    }`}
                  >
                    <button
                      onClick={() => onSelect(c.id)}
                      className="flex-1 text-left"
                    >
                      <p className="line-clamp-2 text-slate-900">{c.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {c.turns.length} turn{c.turns.length === 1 ? "" : "s"}
                      </p>
                    </button>
                    <button
                      onClick={() => {
                        if (
                          confirm(`Delete this thread? "${c.title}"`)
                        ) {
                          onDelete(c.id);
                        }
                      }}
                      className="invisible text-xs text-slate-400 hover:text-red-600 group-hover:visible"
                      aria-label="Delete thread"
                    >
                      ×
                    </button>
                  </div>
                </li>
              );
            })}
        </ul>
      </nav>
      <footer className="border-t border-slate-200 px-4 py-2">
        <div className="mb-1 flex gap-3 text-xs">
          <button
            onClick={handleExport}
            className="text-slate-500 underline hover:text-slate-700"
          >
            Export backup
          </button>
          <label className="cursor-pointer text-slate-500 underline hover:text-slate-700">
            Import backup
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportFile(f);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <p className="text-xs text-slate-500">
          Personal thinking-tool. Not patient care.
        </p>
      </footer>
    </aside>
  );
}
