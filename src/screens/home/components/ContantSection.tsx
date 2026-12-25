import { useState, type CSSProperties } from "react";
import { Check, Loader2, Mail, Phone } from "lucide-react";
import AppInput from "../../../components/AppInput";
import { validationRules } from "../../../helpers/inputRules";
import AppButton from "../../../components/AppButton";
import { useLang } from "../../../lang";
import { useRevealScope } from "../../../hooks/useRevealScope";
import { usePortfolioContent } from "../../../content/PortfolioContentContext";
import { resolveApiBase } from "../../../content/apiBase";
import {
  AnalyticsEventType,
  trackAnalyticsEvent,
} from "../../../helpers/analytics";
import { showToast } from "../../../helpers/toast";
import { Globe } from "lucide-react";

const LinkedInIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const GitHubIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

type ContantData = {
  name: string;
  email: string;
  description: string;
};

const ContantSection = () => {
  const { lang } = useLang();
  const { cms } = usePortfolioContent();
  const scopeRef = useRevealScope<HTMLElement>();
  const [contactData, setContantData] = useState<ContantData>({
    name: "",
    email: "",
    description: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [submittedName, setSubmittedName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const resolveSocialLogo = (iconKey: string) => {
    switch (iconKey) {
      case "Mail":
        return <Mail size={22} strokeWidth={2.5} />;
      case "Phone":
        return <Phone size={22} strokeWidth={2.5} />;
      case "LinkedIn":
        return <LinkedInIcon />;
      case "GitHub":
        return <GitHubIcon />;
      default:
        return <Globe size={22} strokeWidth={2.5} />;
    }
  };

  const socialMedia = (cms?.profile?.socials ?? []).map((s) => ({
    label: s.label,
    logo: resolveSocialLogo(s.iconKey),
    url: s.url,
  }));

  const contactEmail = cms?.profile?.general?.email || "";

  const handleContantDataChange = (field: string, value: string) => {
    setSubmitted(false);
    setFormError("");
    setContantData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const nameErr =
      validationRules.required(lang("validation.nameField"))(contactData.name) ||
      validationRules.min(3)(contactData.name);
    const emailErr =
      validationRules.required(lang("validation.emailField"))(contactData.email) ||
      validationRules.email()(contactData.email);

    if (nameErr || emailErr) {
      const errText = nameErr || emailErr;
      setFormError(errText);
      showToast({
        type: "error",
        title: lang("contact.errorToastTitle"),
        message: errText,
      });
      return;
    }

    setFormError("");
    const apiBaseUrl = resolveApiBase();
    const senderName = contactData.name.trim();

    if (!apiBaseUrl) {
      const errText = lang("contact.sendError");
      setFormError(errText);
      showToast({
        type: "error",
        title: lang("contact.errorToastTitle"),
        message: errText,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${apiBaseUrl}/v1/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: senderName,
          email: contactData.email.trim(),
          description: contactData.description.trim() || undefined,
        }),
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => null);
        const rawMessage = errPayload?.message;
        const messageText = Array.isArray(rawMessage)
          ? rawMessage[0]
          : typeof rawMessage === "string"
            ? rawMessage
            : lang("contact.sendError");
        setFormError(messageText);
        showToast({
          type: "error",
          title: lang("contact.errorToastTitle"),
          message: messageText,
        });
        return;
      }

      setSubmittedName(senderName);
      setSubmitted(true);
      setContantData({ name: "", email: "", description: "" });
      trackAnalyticsEvent(AnalyticsEventType.CONTACT_SUBMIT, "Contact Form", {
        path: "/#contact",
      });
      showToast({
        type: "success",
        title: lang("contact.successToastTitle"),
        message: lang("contact.successMessage", {
          name: senderName.toUpperCase(),
        }),
      });
    } catch {
      const errText = lang("contact.sendError");
      setFormError(errText);
      showToast({
        type: "error",
        title: lang("contact.errorToastTitle"),
        message: errText,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      ref={scopeRef}
      id="contact"
      data-platform="contact-box"
      data-platform-align="right-edge"
      className="scroll-mt-24 grid grid-cols-1 min-[920px]:grid-cols-2 gap-10 lg:gap-12 p-6 md:p-10 min-[920px]:p-12 lg:p-20 bg-primary dark:bg-[#181A21] border-4 border-primary dark:border-[#3F4556] shadow-[12px_12px_0_0_#4F46E5] md:-rotate-1"
    >
      <div
        data-reveal=""
        className="space-y-6 flex flex-col justify-between"
      >
        <div className="space-y-4">
          <span
            data-platform="inner-pill"
            data-inner="true"
            className="font-mono-brutal text-xs font-extrabold px-2.5 py-1 bg-tertiary dark:bg-[#DFBE4C] text-[#18181B] border-2 border-white inline-block"
          >
            {lang("contact.eyebrow")}
          </span>
          <h2 className="text-5xl min-[920px]:text-[56px] lg:text-[74px] font-extrabold text-[#FAF7F2] leading-[0.95] tracking-tight flex flex-col items-start">
            <span
              data-platform="inner-text"
              data-inner="true"
              data-text-contour="true"
              className="inline-block"
            >
              {lang("contact.headingLine1")}
            </span>
            <span
              data-platform="inner-text"
              data-inner="true"
              data-text-contour="true"
              className="inline-block"
            >
              {lang("contact.headingLine2")}
            </span>
            <span
              data-platform="inner-text"
              data-inner="true"
              data-text-contour="true"
              className="inline-block text-tertiary"
            >
              {lang("contact.headingLine3")}
            </span>
          </h2>

          <p
            data-platform="inner-text"
            data-inner="true"
            data-text-contour="true"
            className="text-[#E6E2DF] text-base md:text-lg max-w-md leading-relaxed"
          >
            {lang("contact.descBeforeEmail")}{" "}
            <span className="font-mono-brutal underline text-tertiary">
              {contactEmail}
            </span>{" "}
            {lang("contact.descAfterEmail")}
          </p>
        </div>

        <div className="flex flex-wrap gap-4 pt-4">
          {socialMedia.map((media, idx) => (
            <a
              key={media.label}
              href={media.url}
              data-platform={idx === 0 || idx === 2 ? "inner-social" : undefined}
              data-inner={idx === 0 || idx === 2 ? "true" : undefined}
              target={media.url.startsWith("http") ? "_blank" : undefined}
              rel={media.url.startsWith("http") ? "noreferrer" : undefined}
              aria-label={media.label}
              title={media.label}
              className="bg-[#FAF7F2] dark:bg-[#2A2E39] text-primary dark:text-[#EDEAE2] p-3.5 border-[3px] border-primary shadow-[4px_4px_0_0_#FFE066] hover:-translate-y-1 hover:bg-tertiary dark:hover:bg-[#DFBE4C] dark:hover:text-[#18181B] transition-all"
            >
              {media.logo}
            </a>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        data-platform="inner-form"
        data-inner="true"
        data-reveal=""
        style={{ "--reveal-delay": "80ms" } as CSSProperties}
        className="bg-[#FAF7F2] dark:bg-[#2A2E39] text-primary dark:text-[#EDEAE2] border-4 border-primary p-6 space-y-4 shadow-[8px_8px_0_0_#FFE066] rotate-1 min-[920px]:rotate-0"
      >
        <AppInput
          label={lang("contact.nameLabel")}
          name="name"
          placeholder={lang("contact.namePlaceholder")}
          value={contactData.name}
          onChange={handleContantDataChange}
          rules={[validationRules.required(lang("validation.nameField")), validationRules.min(3)]}
        />

        <AppInput
          label={lang("contact.emailLabel")}
          name="email"
          type="email"
          placeholder={lang("contact.emailPlaceholder")}
          value={contactData.email}
          onChange={handleContantDataChange}
          rules={[validationRules.required(lang("validation.emailField")), validationRules.email()]}
        />

        <AppInput
          label={lang("contact.briefLabel")}
          placeholder={lang("contact.briefPlaceholder")}
          type="textarea"
          name="description"
          value={contactData.description}
          onChange={handleContantDataChange}
        />

        {formError && (
          <div className="p-3 bg-red-100 dark:bg-red-950/60 border-[3px] border-red-600 dark:border-red-500 font-mono-brutal text-xs font-bold text-red-700 dark:text-red-300">
            ! {formError}
          </div>
        )}

        {submitted && (
          <div className="p-3 bg-[#B2F2BB] dark:bg-[#21352A] text-[#18181B] dark:text-[#86EFAC] border-[3px] border-primary font-mono-brutal text-xs font-extrabold flex items-center gap-2">
            <Check size={16} strokeWidth={3} />
            {lang("contact.successMessage", { name: (submittedName || contactData.name).toUpperCase() })}
          </div>
        )}

        <div data-platform="inner-btn" data-inner="true">
          <AppButton
            label={
              isSubmitting ? (
                <span className="inline-flex items-center justify-center gap-2.5">
                  <Loader2 size={20} strokeWidth={2.75} className="animate-spin" />
                  {lang("contact.submittingButton")}
                </span>
              ) : (
                lang("contact.submitButton")
              )
            }
            buttonType="submit"
            disabled={isSubmitting}
            type="secondary"
            className="w-full! text-xl py-4!"
          />
        </div>
      </form>
    </section>
  );
};

export default ContantSection;
