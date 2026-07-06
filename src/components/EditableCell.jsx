import React, { useState } from "react";

/**
 * Inline-editable table cell. Highlights itself red when `missing` is true
 * (required field extracted as null/empty) so the user can spot and fill gaps
 * quickly - satisfies requirement #4 "Handling Missing Fields".
 */
export default function EditableCell({ value, missing, warning, onChange, type = "text", placeholder }) {
  const [draft, setDraft] = useState(value ?? "");
  const [editing, setEditing] = useState(false);

  const commit = () => {
    setEditing(false);
    if (draft !== (value ?? "")) {
      onChange(type === "number" ? (draft === "" ? null : Number(draft)) : draft);
    }
  };

  const baseClasses =
    "w-full min-w-[100px] px-2 py-1 text-sm rounded border outline-none transition-colors";
  const stateClasses = missing
    ? "border-red-400 bg-red-50 focus:border-red-500"
    : warning
    ? "border-amber-400 bg-amber-50 focus:border-amber-500"
    : "border-transparent hover:border-gray-300 focus:border-brand-500 bg-white";

  return (
    <div className="relative group">
      <input
        className={`${baseClasses} ${stateClasses}`}
        type={type}
        value={editing ? draft : value ?? ""}
        placeholder={missing ? "Missing" : placeholder}
        onFocus={() => {
          setEditing(true);
          setDraft(value ?? "");
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.target.blur();
        }}
      />
      {missing && (
        <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500" title="Required field missing" />
      )}
    </div>
  );
}
