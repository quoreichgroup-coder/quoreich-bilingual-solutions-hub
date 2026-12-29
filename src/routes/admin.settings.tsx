import { type FormEvent, useEffect, useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { adminRequest, getAdminApiError } from "@/lib/admin-api";
import type { SiteSettings } from "@/lib/site-content";
import { solutionStatusLabel, type SolutionStatus } from "@/lib/solutions";

export const Route = createFileRoute("/admin/settings")({ component: AdminSettingsPage });

const endpoint = "/admin/site-content/settings";
const statuses: SolutionStatus[] = ["IDEA", "IN_DEVELOPMENT", "PILOT", "AVAILABLE"];

function AdminSettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminRequest<SiteSettings>(endpoint)
      .then(setSettings)
      .catch((requestError: unknown) => setError(getAdminApiError(requestError)));
  }, []);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const updated = await adminRequest<SiteSettings>(endpoint, {
        method: "PUT",
        body: {
          email: value("email"),
          phones: [value("phone1"), value("phone2")].filter(Boolean),
          whatsapp: value("whatsapp") || null,
          eamStatus: value("eamStatus"),
          needsAnalysisEnabled: data.has("needsAnalysisEnabled"),
        },
      });
      setSettings(updated);
      setSaved(true);
      void router.invalidate();
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="grid gap-7">
      <div>
        <p className="eyebrow">SITE PUBLIC</p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
          Réglages du site
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Coordonnées et options affichées sur le site et la boutique.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Opération impossible</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {saved && (
        <Alert>
          <AlertTitle>Enregistré</AlertTitle>
          <AlertDescription>Le site est à jour.</AlertDescription>
        </Alert>
      )}

      {!settings ? (
        !error && <Skeleton className="h-64 w-full" />
      ) : (
        <form onSubmit={save} className="grid max-w-2xl gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Coordonnées</CardTitle>
              <CardDescription>
                Ce qui est affiché aux visiteurs. L’adresse qui reçoit les demandes se règle sur le
                serveur.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="settings-email">E-mail affiché</Label>
                <Input
                  id="settings-email"
                  name="email"
                  type="email"
                  required
                  defaultValue={settings.email}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {[1, 2].map((index) => (
                  <div key={index} className="grid gap-2">
                    <Label htmlFor={`settings-phone${index}`}>Téléphone {index}</Label>
                    <Input
                      id={`settings-phone${index}`}
                      name={`phone${index}`}
                      type="tel"
                      pattern="\+?[0-9][0-9 ]{7,19}"
                      title="Chiffres et espaces, par exemple +226 78 70 43 13"
                      defaultValue={settings.phones[index - 1] ?? ""}
                    />
                  </div>
                ))}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="settings-whatsapp">Numéro WhatsApp</Label>
                <Input
                  id="settings-whatsapp"
                  name="whatsapp"
                  type="tel"
                  pattern="\+[0-9][0-9 ]{7,19}"
                  title="Commencez par l’indicatif, par exemple +226 78 70 43 13"
                  placeholder="+226 …"
                  defaultValue={settings.whatsapp ?? ""}
                />
                <p className="text-xs text-muted-foreground">
                  Affiche un bouton WhatsApp sur toutes les pages. Laissez vide pour le masquer.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Options</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="grid gap-2">
                <Label htmlFor="settings-eam">Statut de QUOREICH EAM</Label>
                <select
                  id="settings-eam"
                  name="eamStatus"
                  defaultValue={settings.eamStatus}
                  className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {solutionStatusLabel(status, "fr")}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  name="needsAnalysisEnabled"
                  defaultChecked={settings.needsAnalysisEnabled}
                  className="mt-0.5 size-4"
                />
                <span>
                  Afficher « Analyse des besoins » (IA)
                  <span className="block text-xs text-muted-foreground">
                    À activer seulement quand la clé du service d’IA est installée sur le serveur.
                  </span>
                </span>
              </label>
            </CardContent>
          </Card>

          <Button type="submit" disabled={saving} className="justify-self-start">
            {saving ? "Enregistrement…" : "Enregistrer les réglages"}
          </Button>
        </form>
      )}
    </section>
  );
}
