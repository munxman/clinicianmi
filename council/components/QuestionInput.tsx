"use client";

import { useState } from "react";

type Props = {
  onSubmit: (question: string) => void;
  onStop?: () => void;
  disabled: boolean;
  placeholder?: string;
};

export function QuestionInput({ onSubmit, onStop, disabled, placeholder }: Props) {
  const [value, setValue] = useState("");

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSubmit(trimmed);
    setValue("");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex flex-col gap-2"
    >
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        disabled={disabled}
        placeholder={
          placeholder ?? "Ask the council. Cmd/Ctrl+Enter to submit."
        }
        rows={3}
        className="w-full resize-y rounded-md border border-slate-300 bg-white p-3 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500 disabled:bg-slate-100"
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
      />
      <div className="flex justify-end gap-2">
        {disabled && onStop && (
          <button
            type="button"
            onClick={onStop}
            className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 shadow-sm hover:bg-red-50"
          >
            Stop
          </button>
        )}
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {disabled ? "Council deliberating…" : "Convene the council"}
        </button>
      </div>
    </form>
  );
}
