import { createFileRoute } from "@tanstack/react-router";
import { ContentManager } from "@/components/admin/content-manager";

export const Route = createFileRoute("/admin/clients")({ component: AdminClientsPage });

function AdminClientsPage() {
  return (
    <ContentManager
      path="clients"
      title="Clients et réalisations"
      description="Les références affichées sur la page d’accueil. Citez uniquement des clients qui vous ont donné leur accord."
      addLabel="Ajouter un client"
      imageLabel="Logo"
      summaryField="projectFr"
      fields={[
        {
          name: "projectFr",
          label: "Projet réalisé (français, facultatif)",
          multiline: true,
          maxLength: 500,
        },
        {
          name: "projectEn",
          label: "Projet réalisé (anglais, facultatif)",
          multiline: true,
          maxLength: 500,
        },
        {
          name: "websiteUrl",
          label: "Site web (facultatif)",
          type: "url",
          maxLength: 2048,
          placeholder: "https://",
        },
      ]}
    />
  );
}
