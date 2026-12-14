import { useState } from "react";

type RuleFn = (value: string) => string;

type Props = {
  label: string;
  name: string;
  value: string;
  onChange: (name: string, value: string) => void;
  rules?: RuleFn[];
  type?: "text" | "textarea" | "email";
} & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value" | "type"
> &
  Omit<
    React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    "onChange" | "value"
  >;

const AppInput = ({
  label,
  name,
  value,
  onChange,
  rules = [],
  type = "text",
  ...props
}: Props) => {
  const [error, setError] = useState("");

  const validate = (val: string) => {
    for (const rule of rules) {
      const message = rule(val);
      if (message) {
        setError(message);
        return false;
      }
    }

    setError("");
    return true;
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const val = e.target.value;
    onChange(name, val);
    validate(val);
  };

  const baseClass = `
    p-3 border-[3px] rounded-none font-bold bg-white dark:bg-[#1F222A] text-primary dark:text-[#EDEAE2] w-full
    transition-all duration-150
    focus:outline-none focus:bg-[#FFE066]/30 dark:focus:bg-[#323745] focus:shadow-[4px_4px_0_0_#18181B]
    placeholder:text-primary/40 dark:placeholder:text-[#EDEAE2]/40 placeholder:font-medium
    ${error ? "border-red-600 dark:border-red-500 bg-red-50 dark:bg-red-950/40" : "border-primary"}
  `;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="font-mono-brutal text-xs font-extrabold tracking-wider text-primary dark:text-[#EDEAE2] uppercase">
        {label}
      </label>

      {type === "textarea" ? (
        <textarea
          name={name}
          value={value}
          onChange={handleChange}
          className={baseClass}
          rows={4}
          {...props}
        />
      ) : (
        <input
          name={name}
          type={type}
          value={value}
          onChange={handleChange}
          className={baseClass}
          {...props}
        />
      )}

      {error && (
        <span className="font-mono-brutal text-xs font-bold text-red-600 dark:text-red-400">
          ! {error}
        </span>
      )}
    </div>
  );
};

export default AppInput;
