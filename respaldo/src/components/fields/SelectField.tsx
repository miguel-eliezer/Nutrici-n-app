import React from "react";

interface SelectFieldProps {
  id: string;
  label?: string;
  extra?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}

function SelectField({ id, label, extra, value, onChange, options, placeholder }: SelectFieldProps) {
  return (
    <div className={`${extra || ""}`}>
      {label && (
        <label className="text-sm text-navy-700 dark:text-white ml-3 font-bold">
          {label}
        </label>
      )}
      <select
        id={id}
        value={value}
        onChange={onChange}
        className="mt-2 flex h-12 w-full items-center justify-center rounded-xl border border-gray-200 bg-white/0 p-3 text-sm outline-none dark:border-white/10 dark:text-white bg-white dark:bg-navy-900 cursor-pointer"
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default SelectField;
