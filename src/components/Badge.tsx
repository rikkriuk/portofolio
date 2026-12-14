import type React from "react";

type BadgeProps = {
  label?: string;
  color?: string;
  icon?: React.ReactNode;
  type?: "primary" | "secondary";
  size?: number;
  className?: string;
};

export default function Badge({
  label,
  icon,
  color = "bg-tertiary text-[#18181B]",
  type = "primary",
  size = 14,
  className = "",
}: BadgeProps) {
  return (
    <div
      data-drop-surface="true"
      className={`
        inline-flex items-center gap-1.5 py-1 px-3 border-[3px] border-primary
        ${color}
        ${type === "secondary" ? "shadow-[5px_5px_0_0_#18181B]" : ""}
        ${className}
      `}
    >
      {icon && <span className="flex items-center">{icon}</span>}

      {label && (
        <span
          style={{ fontSize: `${size}px` }}
          className="font-mono-brutal font-extrabold tracking-tight leading-none"
        >
          {label}
        </span>
      )}
    </div>
  );
}
