"use client";

import { useEffect, useState } from "react";
import type { Profile } from "@/lib/types";

type Props = {
  open: boolean;
  initial: Profile | null;
  onClose: () => void;
  onSave: (p: Profile | null) => void;
};

export function ProfileEditor({ open, initial, onClose, onSave }: Props) {
  const [values, setValues] = useState("");
  const [goals, setGoals] = useState("");
  const [constraints, setConstraints] = useState("");
  const [currentlyOnMind, setCurrentlyOnMind] = useState("");

  useEffect(() => {
    if (!open) return;
    setValues(initial?.values ?? "");
    setGoals(initial?.goals ?? "");
    setConstraints(initial?.constraints ?? "");
    setCurrentlyOnMind(initial?.currentlyOnMind ?? "");
  }, [open, initial]);

  if (!open) return null;

  const save = () => {
    const p: Profile = {
      values: values.trim() || undefined,
      goals: goals.trim() || undefined,
      constraints: constraints.trim() || undefined,
      currentlyOnMind: currentlyOnMind.trim() || undefined,
    };
    const hasAny = Object.values(p).some(Boolean);
    onSave(hasAny ? p : null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-xl">
        <header className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-base font-semibold text-slate-900">
            Your profile
          </h2>
          <p className="text-xs text-slate-500">
            Shared with the Ally, Challenger, Strategist, and Realist — never with
            the Stranger. Stored only in this browser. Leave fields blank to skip.
          </p>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="grid gap-4">
            <Field
              label="Values that matter to you"
              hint="e.g. 'family first; honest medicine; long-term over short-term.'"
              value={values}
              onChange={setValues}
            />
            <Field
              label="Current goals"
              hint="What you're working toward this season."
              value={goals}
              onChange={setGoals}
            />
            <Field
              label="Current constraints"
              hint="Time, energy, health, finances, family obligations."
              value={constraints}
              onChange={setConstraints}
            />
            <Field
              label="Currently on your mind"
              hint="The situation or theme you're sitting with right now."
              value={currentlyOnMind}
              onChange={setCurrentlyOnMind}
            />
          </div>
        </div>
        <footer className="flex justify-between gap-2 border-t border-slate-200 px-5 py-3">
          <button
            onClick={() => {
              if (confirm("Clear your profile?")) {
                onSave(null);
                onClose();
              }
            }}
            className="text-sm text-red-600 hover:underline"
          >
            Clear profile
          </button>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              onClick={save}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
            >
              Save
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

function Field({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-slate-900">{label}</span>
      <span className="text-xs text-slate-500">{hint}</span>
      <textarea
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full resize-y rounded-md border border-slate-300 bg-white p-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
      />
    </label>
  );
}
