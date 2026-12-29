import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { PageHero, Section } from "@/components/site/sections";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitContactInquiry } from "@/lib/contact-api";
import { contactSchema, inquiryTypes, type InquiryType } from "@/lib/contact-schema";
import { useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";
import { phoneHref, useSiteContent } from "@/lib/site-content";

const searchSchema = z.object({
  // An unknown type in a shared link falls back to the default inquiry.
  type: z.enum(inquiryTypes).optional().catch(undefined),
});

export const Route = createFileRoute("/contact")({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: pageMeta(
      "Contact",
      "Contact QUOREICH GROUP for a general inquiry, a demo, a quote or a partnership.",
      "/contact",
    ),
    links: pageLinks("/contact"),
  }),
  component: ContactPage,
});

const typeLabels: Record<InquiryType, { fr: string; en: string }> = {
  general: { fr: "Demande générale", en: "General inquiry" },
  demo: { fr: "Demande de démo", en: "Request a demo" },
  quote: { fr: "Demande de devis", en: "Request a quote" },
  partnership: { fr: "Partenariat", en: "Partnership inquiry" },
};

const fieldErrorCopy: Record<string, { fr: string; en: string }> = {
  fullName: {
    fr: "Veuillez renseigner votre nom complet (min. 2 caractères).",
    en: "Please enter your full name (at least 2 characters).",
  },
  company: {
    fr: "Veuillez renseigner votre entreprise.",
    en: "Please enter your company name.",
  },
  email: {
    fr: "Veuillez saisir une adresse e-mail valide.",
    en: "Please enter a valid email address.",
  },
  phone: {
    fr: "Format de téléphone invalide.",
    en: "Invalid phone number format.",
  },
  country: {
    fr: "Veuillez renseigner votre pays.",
    en: "Please enter your country.",
  },
  message: {
    fr: "Votre message doit contenir au moins 10 caractères.",
    en: "Your message must be at least 10 characters long.",
  },
  consent: {
    fr: "Veuillez accepter le traitement de vos données pour envoyer la demande.",
    en: "Please accept the data handling terms to send your request.",
  },
};

function ContactPage() {
  const t = useT();
  const { settings } = useSiteContent();
  const { type } = Route.useSearch();
  const [inquiryType, setInquiryType] = useState<InquiryType>(type ?? "general");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<string, boolean>>>({});
  const [status, setStatus] = useState<
    "idle" | "invalid" | "submitting" | "sent" | "notification-failed" | "failed"
  >("idle");

  useEffect(() => {
    setInquiryType(type ?? "general");
  }, [type]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const parsed = contactSchema.safeParse({
      ...data,
      inquiryType,
      consent: data["consent"] === "on",
    });
    if (!parsed.success) {
      const nextErrors: Partial<Record<string, boolean>> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key) nextErrors[key] = true;
      }
      setFieldErrors(nextErrors);
      setStatus("invalid");
      return;
    }

    setFieldErrors({});
    setStatus("submitting");
    try {
      const result = await submitContactInquiry(parsed.data);
      setStatus(result.notificationStatus === "FAILED" ? "notification-failed" : "sent");
      form.reset();
      setInquiryType(type ?? "general");
    } catch {
      setStatus("failed");
    }
  }

  const submitting = status === "submitting";
  const field = "space-y-2";
  const renderError = (name: string) => {
    const copy = fieldErrorCopy[name];
    if (!fieldErrors[name] || !copy) return null;
    return (
      <p id={`${name}-error`} className="text-xs text-destructive">
        {t(copy)}
      </p>
    );
  };
  return (
    <>
      <PageHero
        eyebrow={t({ fr: "Contact", en: "Contact" })}
        title={t({ fr: "Parlons de votre projet", en: "Let's talk about your project" })}
        text={t({
          fr: "Décrivez votre besoin, nous revenons vers vous rapidement.",
          en: "Tell us what you need and we will get back to you.",
        })}
      />
      <Section>
        <address className="mx-auto mb-8 flex max-w-3xl flex-wrap gap-x-8 gap-y-3 text-sm not-italic">
          <a href={`mailto:${settings.email}`} className="font-medium underline underline-offset-4">
            {settings.email}
          </a>
          {settings.phones.map((phone) => (
            <a
              key={phone}
              href={phoneHref(phone)}
              className="font-medium underline underline-offset-4"
            >
              {phone}
            </a>
          ))}
        </address>
        <form
          onSubmit={onSubmit}
          noValidate
          className="mx-auto grid max-w-3xl gap-5 rounded-xl border bg-card p-6 shadow-card md:grid-cols-2 md:p-10"
        >
          <div className={field}>
            <Label htmlFor="fullName">{t({ fr: "Nom complet *", en: "Full name *" })}</Label>
            <Input
              id="fullName"
              name="fullName"
              required
              aria-invalid={Boolean(fieldErrors["fullName"])}
              aria-describedby={fieldErrors["fullName"] ? "fullName-error" : undefined}
            />
            {renderError("fullName")}
          </div>
          <div className={field}>
            <Label htmlFor="company">{t({ fr: "Entreprise *", en: "Company *" })}</Label>
            <Input
              id="company"
              name="company"
              required
              aria-invalid={Boolean(fieldErrors["company"])}
              aria-describedby={fieldErrors["company"] ? "company-error" : undefined}
            />
            {renderError("company")}
          </div>
          <div className={field}>
            <Label htmlFor="email">
              {t({ fr: "E-mail professionnel *", en: "Business email *" })}
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              aria-invalid={Boolean(fieldErrors["email"])}
              aria-describedby={fieldErrors["email"] ? "email-error" : undefined}
            />
            {renderError("email")}
          </div>
          <div className={field}>
            <Label htmlFor="phone">
              {t({ fr: "Téléphone (facultatif)", en: "Phone (optional)" })}
            </Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              aria-invalid={Boolean(fieldErrors["phone"])}
              aria-describedby={fieldErrors["phone"] ? "phone-error" : undefined}
            />
            {renderError("phone")}
          </div>
          <div className={field}>
            <Label htmlFor="country">{t({ fr: "Pays *", en: "Country *" })}</Label>
            <Input
              id="country"
              name="country"
              required
              aria-invalid={Boolean(fieldErrors["country"])}
              aria-describedby={fieldErrors["country"] ? "country-error" : undefined}
            />
            {renderError("country")}
          </div>
          <div className={field}>
            <Label htmlFor="inquiryType">{t({ fr: "Type de demande", en: "Inquiry type" })}</Label>
            <select
              id="inquiryType"
              name="inquiryType"
              value={inquiryType}
              onChange={(event) => setInquiryType(event.target.value as InquiryType)}
              className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
            >
              {inquiryTypes.map((it) => (
                <option key={it} value={it}>
                  {t(typeLabels[it])}
                </option>
              ))}
            </select>
          </div>
          <div className={`${field} md:col-span-2`}>
            <Label htmlFor="topic">
              {t({ fr: "Solution ou service", en: "Solution or service" })}
            </Label>
            <Input id="topic" name="topic" />
          </div>
          <div className={`${field} md:col-span-2`}>
            <Label htmlFor="message">{t({ fr: "Message *", en: "Message *" })}</Label>
            <Textarea
              id="message"
              name="message"
              rows={5}
              required
              aria-invalid={Boolean(fieldErrors["message"])}
              aria-describedby={fieldErrors["message"] ? "message-error" : undefined}
            />
            {renderError("message")}
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label className="flex items-start gap-3 text-sm text-muted-foreground">
              <input
                type="checkbox"
                name="consent"
                className="mt-1"
                aria-invalid={Boolean(fieldErrors["consent"])}
                aria-describedby={fieldErrors["consent"] ? "consent-error" : undefined}
              />
              {t({
                fr: "J'accepte que mes données soient utilisées pour traiter ma demande.",
                en: "I agree that my data may be used to handle my request.",
              })}
            </label>
            {renderError("consent")}
          </div>
          <div className="md:col-span-2">
            <Button type="submit" size="lg" disabled={submitting}>
              {submitting
                ? t({ fr: "Envoi en cours…", en: "Sending…" })
                : t({ fr: "Envoyer", en: "Send" })}
            </Button>
            {status === "invalid" && (
              <p role="alert" className="mt-4 text-sm text-destructive">
                {t({
                  fr: "Veuillez vérifier les champs obligatoires.",
                  en: "Please check the required fields.",
                })}
              </p>
            )}
            {status === "sent" && (
              <p role="status" className="mt-4 text-sm text-brand-orange-ink">
                {t({
                  fr: "Votre demande a bien été transmise. Notre équipe reviendra vers vous.",
                  en: "Your inquiry has been sent. Our team will be in touch.",
                })}
              </p>
            )}
            {status === "notification-failed" && (
              <p role="status" className="mt-4 text-sm text-brand-orange-ink">
                {t({
                  fr: "Votre demande est enregistrée. La notification e-mail interne a échoué, mais notre équipe peut la consulter.",
                  en: "Your inquiry is saved. The internal email notification failed, but our team can still access it.",
                })}
              </p>
            )}
            {status === "failed" && (
              <p role="alert" className="mt-4 text-sm text-destructive">
                {t({
                  fr: "Votre demande n'a pas pu être transmise. Réessayez ou contactez-nous directement.",
                  en: "Your inquiry could not be sent. Please try again or contact us directly.",
                })}
              </p>
            )}
          </div>
        </form>
      </Section>
    </>
  );
}
