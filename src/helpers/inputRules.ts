import { lang } from "../lang";

export const validationRules = {
  required: (name: string) => (value: string) => {
    if (!value || value.trim() === "") {
      return lang("validation.requiredSuffix", { name });
    }
    return "";
  },

  email: (message?: string) => (value: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(value)) {
      return message ?? lang("validation.invalidEmail");
    }

    return "";
  },

  min: (minLength: number, message?: string) => (value: string) => {
    if (value.length < minLength) {
      return message ?? lang("validation.minLength", { min: minLength });
    }
    return "";
  },
};
