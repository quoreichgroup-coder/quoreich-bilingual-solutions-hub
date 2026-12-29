import { MessageCircle } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useSiteContent, whatsappHref } from "@/lib/site-content";

export function WhatsappButton() {
  const t = useT();
  const { whatsapp } = useSiteContent().settings;
  if (!whatsapp) return null;
  return (
    <a
      href={whatsappHref(whatsapp)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t({ fr: "Nous écrire sur WhatsApp", en: "Message us on WhatsApp" })}
      className="fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full bg-[#075e54] px-4 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#054c44] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <MessageCircle className="size-5" aria-hidden />
      WhatsApp
    </a>
  );
}
