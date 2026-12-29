import { Section, SectionHeading } from "@/components/site/sections";
import { useT } from "@/lib/i18n";
import { useSiteContent, type ClientReference } from "@/lib/site-content";

export function ClientsSection() {
  const t = useT();
  const { clients } = useSiteContent();
  if (clients.length === 0) return null;

  const project = (client: ClientReference) =>
    t({
      fr: client.projectFr ?? client.projectEn ?? "",
      en: client.projectEn ?? client.projectFr ?? "",
    });

  return (
    <Section className="border-t bg-card">
      <SectionHeading
        eyebrow={t({ fr: "Références", en: "References" })}
        title={t({ fr: "Ils nous font confiance", en: "They trust us" })}
      />
      <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {clients.map((client) => (
          <li key={client.id} className="rounded-xl border bg-background p-6">
            {client.imageUrl && (
              <img
                src={client.imageUrl}
                alt=""
                loading="lazy"
                className="mb-5 h-14 max-w-44 rounded bg-white object-contain p-1"
              />
            )}
            <h3 className="font-semibold">
              {client.websiteUrl ? (
                <a
                  href={client.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline-offset-4 hover:underline"
                >
                  {client.name}
                </a>
              ) : (
                client.name
              )}
            </h3>
            {project(client) && (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {project(client)}
              </p>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
