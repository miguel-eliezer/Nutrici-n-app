import React, { useState, useEffect } from "react";

interface SelectWithOtherProps {
  id: string;
  label?: string;
  extra?: string;
  value?: string;
  onChange?: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}

function SelectWithOther({ id, label, extra, value = "", onChange, options, placeholder }: SelectWithOtherProps) {
  const [isOther, setIsOther] = useState(false);
  const [otherValue, setOtherValue] = useState("");
  const [selectValue, setSelectValue] = useState("");

  useEffect(() => {
    if (value && !options.some(opt => opt.value === value)) {
      setIsOther(true);
      setOtherValue(value);
      setSelectValue("__other__");
    } else {
      setIsOther(value === "__other__" || (!value && false));
      setSelectValue(value || "");
      setOtherValue("");
    }
  }, [value, options]);

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectValue(val);
    
    if (val === "__other__") {
      setIsOther(true);
      onChange?.(otherValue || "");
    } else {
      setIsOther(false);
      setOtherValue("");
      onChange?.(val);
    }
  };

  const handleOtherChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setOtherValue(val);
    onChange?.(val);
  };

  const allOptions = [...options, { value: "__other__", label: "Otro (especificar)" }];

  return (
    <div className={`${extra || ""}`}>
      {label && (
        <label className="text-sm text-navy-700 dark:text-white ml-3 font-bold">
          {label}
        </label>
      )}
      <select
        id={id}
        value={selectValue}
        onChange={handleSelectChange}
        className="mt-2 flex h-12 w-full items-center justify-center rounded-xl border border-gray-200 bg-white/0 p-3 text-sm outline-none dark:border-white/10 dark:text-white bg-white dark:bg-navy-900 cursor-pointer"
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {allOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      
      {isOther && (
        <input
          type="text"
          value={otherValue}
          onChange={handleOtherChange}
          placeholder="Especifique..."
          className="mt-2 flex h-12 w-full items-center justify-center rounded-xl border border-gray-200 bg-white/0 p-3 text-sm outline-none dark:border-white/10 dark:text-white bg-white dark:bg-navy-900"
        />
      )}
    </div>
  );
}

export default SelectWithOther;
