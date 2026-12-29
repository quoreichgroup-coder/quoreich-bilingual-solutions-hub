import { Section, SectionHeading } from "@/components/site/sections";
import { useT } from "@/lib/i18n";
import { useSiteContent } from "@/lib/site-content";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

export function TeamSection() {
  const t = useT();
  const { team } = useSiteContent();
  if (team.length === 0) return null;
  return (
    <Section>
      <SectionHeading
        eyebrow={t({ fr: "Équipe", en: "Team" })}
        title={t({
          fr: "Les personnes derrière vos projets",
          en: "The people behind your projects",
        })}
      />
      <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {team.map((member) => (
          <li key={member.id}>
            {member.imageUrl ? (
              <img
                src={member.imageUrl}
                alt=""
                loading="lazy"
                className="aspect-square w-full rounded-xl border object-cover"
              />
            ) : (
              <div
                className="flex aspect-square w-full items-center justify-center rounded-xl border bg-card font-display text-5xl font-semibold text-primary"
                aria-hidden
              >
                {initials(member.name)}
              </div>
            )}
            <h3 className="mt-4 font-semibold">{member.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t({ fr: member.roleFr, en: member.roleEn })}
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
