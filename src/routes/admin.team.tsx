import { createFileRoute } from "@tanstack/react-router";
import { ContentManager } from "@/components/admin/content-manager";

export const Route = createFileRoute("/admin/team")({ component: AdminTeamPage });

function AdminTeamPage() {
  return (
    <ContentManager
      path="team"
      title="Équipe"
      description="Les membres de l’équipe présentés sur la page « À propos »."
      addLabel="Ajouter un membre"
      imageLabel="Photo (carrée de préférence)"
      summaryField="roleFr"
      fields={[
        {
          name: "roleFr",
          label: "Fonction (français)",
          required: true,
          maxLength: 160,
          placeholder: "Ex. Directeur technique",
        },
        {
          name: "roleEn",
          label: "Fonction (anglais)",
          required: true,
          maxLength: 160,
          placeholder: "Ex. Chief Technology Officer",
        },
      ]}
    />
  );
}
