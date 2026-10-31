import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { PageHero, Section } from "@/components/site/sections";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { contactSchema, inquiryTypes, type InquiryType } from "@/lib/contact-schema";
import { useT } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

const searchSchema = z.object({ type: z.enum(inquiryTypes).optional() });

export const Route = createFileRoute("/contact")({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: pageMeta("Contact", "Contact QUOREICH GROUP for a general inquiry, a demo, a quote or a partnership."),
  }),
  component: ContactPage,
});

const typeLabels: Record<InquiryType, { fr: string; en: string }> = {
  general: { fr: "Demande générale", en: "General inquiry" },
  demo: { fr: "Demande de démo", en: "Request a demo" },
  quote: { fr: "Demande de devis", en: "Request a quote" },
  partnership: { fr: "Partenariat", en: "Partnership inquiry" },
};

function ContactPage() {
  const t = useT();
  const { type } = Route.useSearch();
  const [status, setStatus] = useState<"idle" | "invalid" | "pending">("idle");

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = contactSchema.safeParse({ ...data, consent: data["consent"] === "on" });
    // Sending is not connected yet: never show a fake success message.
    setStatus(parsed.success ? "pending" : "invalid");
  }

  const field = "space-y-2";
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
        <form onSubmit={onSubmit} noValidate className="mx-auto grid max-w-3xl gap-5 rounded-xl border bg-card p-6 shadow-card md:grid-cols-2 md:p-10">
          <div className={field}><Label htmlFor="fullName">{t({ fr: "Nom complet", en: "Full name" })}</Label><Input id="fullName" name="fullName" required /></div>
          <div className={field}><Label htmlFor="company">{t({ fr: "Entreprise", en: "Company" })}</Label><Input id="company" name="company" required /></div>
          <div className={field}><Label htmlFor="email">{t({ fr: "E-mail professionnel", en: "Business email" })}</Label><Input id="email" name="email" type="email" required /></div>
          <div className={field}><Label htmlFor="phone">{t({ fr: "Téléphone (facultatif)", en: "Phone (optional)" })}</Label><Input id="phone" name="phone" type="tel" /></div>
          <div className={field}><Label htmlFor="country">{t({ fr: "Pays", en: "Country" })}</Label><Input id="country" name="country" required /></div>
          <div className={field}>
            <Label htmlFor="inquiryType">{t({ fr: "Type de demande", en: "Inquiry type" })}</Label>
            <select id="inquiryType" name="inquiryType" defaultValue={type ?? "general"} className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm">
              {inquiryTypes.map((it) => <option key={it} value={it}>{t(typeLabels[it])}</option>)}
            </select>
          </div>
          <div className={`${field} md:col-span-2`}><Label htmlFor="topic">{t({ fr: "Solution ou service", en: "Solution or service" })}</Label><Input id="topic" name="topic" /></div>
          <div className={`${field} md:col-span-2`}><Label htmlFor="message">Message</Label><Textarea id="message" name="message" rows={5} required /></div>
          <label className="flex items-start gap-3 text-sm text-muted-foreground md:col-span-2">
            <input type="checkbox" name="consent" className="mt-1" />
            {t({ fr: "J'accepte que mes données soient utilisées pour traiter ma demande.", en: "I agree that my data may be used to handle my request." })}
          </label>
          <div className="md:col-span-2">
            <Button type="submit" size="lg">{t({ fr: "Envoyer", en: "Send" })}</Button>
            {status === "invalid" && <p role="alert" className="mt-4 text-sm text-destructive">{t({ fr: "Veuillez vérifier les champs obligatoires.", en: "Please check the required fields." })}</p>}
            {status === "pending" && <p role="status" className="mt-4 text-sm text-brand-orange-ink">{t({ fr: "L'envoi en ligne n'est pas encore activé. Votre demande n'a pas été transmise.", en: "Online sending is not active yet. Your request has not been sent." })}</p>}
          </div>
        </form>
      </Section>
    </>
  );
}
