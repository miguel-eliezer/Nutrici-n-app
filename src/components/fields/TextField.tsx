import React from "react";

function TextField(props: {
  label?: string;
  extra?: string;
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  rows?: number;
  disabled?: boolean;
}) {
  const { label, extra, placeholder, value, onChange, rows = 3, disabled } = props;

  return (
    <div className={`${extra || ""}`}>
      {label && (
        <label className="text-sm text-navy-700 dark:text-white ml-3 font-bold">
          {label}
        </label>
      )}
      <textarea
        disabled={disabled}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        className="mt-2 flex w-full items-center justify-center rounded-xl border border-gray-200 bg-white/0 p-3 text-sm outline-none dark:border-white/10 dark:text-white resize-none"
      />
    </div>
  );
}

export default TextField;
