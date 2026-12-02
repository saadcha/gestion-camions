import React, { useState } from "react";

export function FloatingInput({
  label,
  icon,
  type = "text",
  value,
  onChange,
  placeholder = "",
  required = false,
  validate = null,
  autoComplete = "off",
  name,
}) {
  const [focused, setFocused] = useState(false);
  const isValid = validate ? validate(value) : true;
  return (
    <div className="relative mb-6">
      {icon && (
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
          {icon}
        </span>
      )}
      <input
        type={type}
        name={name}
        autoComplete={autoComplete}
        className={`block w-full rounded border px-3 py-3 pl-10 bg-transparent focus:outline-none focus:ring-2 transition
          ${isValid ? "border-gray-300 focus:border-blue-500 focus:ring-blue-200" : "border-red-500 focus:ring-red-300"}
          ${value ? "pt-6" : ""}`}
        value={value}
        required={required}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={onChange}
      />
      <label
        className={`absolute left-10 top-1/2 -translate-y-1/2 bg-white px-1 transition-all pointer-events-none 
          ${focused || value ? "-top-3.5 left-8 text-xs text-blue-600 bg-white" : "text-gray-400"}`}
      >
        {label}
      </label>
    </div>
  );
}

export function PasswordStrengthBar({ password }) {
  const getStrength = () => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };
  const score = getStrength();
  const colors = ["bg-red-400", "bg-orange-400", "bg-yellow-400", "bg-green-400"];
  return (
    <div className="w-full h-2 mt-1 bg-gray-200 rounded">
      <div
        className={`h-2 rounded transition-all duration-300 ${colors[score - 1] || "bg-gray-300"}`}
        style={{ width: `${(score / 4) * 100}%` }}
      ></div>
    </div>
  );
}
