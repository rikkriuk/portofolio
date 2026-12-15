import type React from "react";
import type { ActionSoundKind } from "../helpers/soundFx";

type AppButtonProps = {
  label: string | React.ReactNode;
  type?: "primary" | "secondary" | "tertiary" | "ghost";
  buttonType?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  className?: string;
  link?: string;
  target?: string;
  rel?: string;
  download?: string | boolean;
  sound?: ActionSoundKind | "none";
};

const AppButton = (props: AppButtonProps) => {
  const {
    label,
    type = "primary",
    buttonType = "button",
    disabled = false,
    onClick,
    className = "",
    link,
    target,
    rel,
    download,
    sound,
  } = props;

  let buttonClassName =
    "inline-flex items-center justify-center gap-2 border-[3px] border-primary py-2.5 px-4 font-bold text-base cursor-pointer transition-all duration-150 select-none";

  switch (type) {
    case "primary":
      buttonClassName +=
        " bg-[#F3EFE6] dark:bg-[#2E3340] text-primary dark:text-[#EDEAE2] shadow-[4px_4px_0_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#18181B] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none";
      break;
    case "secondary":
      buttonClassName +=
        " bg-secondary text-white shadow-[6px_6px_0_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_0_#18181B] active:translate-x-[6px] active:translate-y-[6px] active:shadow-none";
      break;
    case "tertiary":
      buttonClassName +=
        " bg-tertiary dark:bg-[#DFBE4C] text-[#18181B] shadow-[5px_5px_0_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_0_#18181B] active:translate-x-[5px] active:translate-y-[5px] active:shadow-none";
      break;
    case "ghost":
      buttonClassName +=
        " border-none bg-transparent shadow-none text-primary dark:text-[#EDEAE2] hover:text-secondary-dark dark:hover:text-[#A5B4FC]";
      break;
  }

  if (className) {
    buttonClassName += ` ${className}`;
  }

  if (link) {
    return (
      <a
        href={link}
        target={target}
        rel={rel}
        download={download}
        data-sound={sound}
        onClick={onClick}
        className={buttonClassName}
      >
        {label}
      </a>
    );
  }

  return (
    <button
      type={buttonType}
      disabled={disabled}
      data-sound={sound}
      className={`${buttonClassName} ${disabled ? "opacity-60 cursor-not-allowed!" : ""}`}
      onClick={onClick}
    >
      {label}
    </button>
  );
};

export default AppButton;
