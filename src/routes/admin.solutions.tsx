import { type ChangeEvent, type FormEvent, useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Eye, Pencil, Plus, RefreshCw, Rocket, Trash2, Upload } from "lucide-react";
import { useAdminSession } from "@/components/admin/admin-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { adminRequest, adminUpload, getAdminApiError } from "@/lib/admin-api";
import { solutionStatusLabel, type Solution, type SolutionStatus } from "@/lib/solutions";
import { slugify } from "@/lib/utils";

export const Route = createFileRoute("/admin/solutions")({
  component: AdminSolutionsPage,
});

const statusOptions: SolutionStatus[] = ["IDEA", "IN_DEVELOPMENT", "PILOT", "AVAILABLE"];
const statuses = (status: SolutionStatus) => solutionStatusLabel(status, "fr");

type SolutionPreview = {
  nameFr: string;
  nameEn: string;
  summaryFr: string;
  summaryEn: string;
  audienceFr: string;
  audienceEn: string;
  problemFr: string;
  problemEn: string;
  valuePropFr: string;
  valuePropEn: string;
  featuresFr: string;
  featuresEn: string;
  benefitsFr: string;
  benefitsEn: string;
  imageUrl: string;
  status: SolutionStatus;
  ctaType: "DEMO" | "CONTACT";
};

function readField(data: FormData, key: string): string {
  return String(data.get(key) ?? "").trim();
}

function readList(data: FormData, key: string): string[] {
  return String(data.get(key) ?? "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function AdminSolutionsPage() {
  useAdminSession();
  const [solutions, setSolutions] = useState<Solution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Solution | null>(null);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<SolutionPreview | null>(null);
  const [hasPreviewed, setHasPreviewed] = useState(false);
  const [previewLanguage, setPreviewLanguage] = useState<"fr" | "en">("fr");
  const [formError, setFormError] = useState("");
  const [toDelete, setToDelete] = useState<Solution | null>(null);
  const [slugValue, setSlugValue] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [imageUrlValue, setImageUrlValue] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSolutions(await adminRequest<Solution[]>("/admin/solutions"));
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openEditor = (solution: Solution | null) => {
    setEditing(solution);
    setPreview(null);
    setHasPreviewed(false);
    setSlugValue(solution?.slug ?? "");
    setSlugManual(Boolean(solution));
    setImageUrlValue(solution?.imageUrl ?? "");
    setUploadingImage(false);
    setUploadProgress(0);
    setFormError("");
    setError("");
    setEditorOpen(true);
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadingImage(true);
    setUploadProgress(0);
    setFormError("");
    try {
      const formData = new FormData();
      formData.append("image", file);
      const uploaded = await adminUpload<{ url: string }>(
        "/admin/solutions/upload-image",
        formData,
        setUploadProgress,
      );
      setImageUrlValue(uploaded.url);
      setHasPreviewed(false);
    } catch (uploadError) {
      setFormError(getAdminApiError(uploadError));
    } finally {
      setUploadingImage(false);
    }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const status = (readField(data, "status") || "IN_DEVELOPMENT") as SolutionStatus;
    const ctaType: "DEMO" | "CONTACT" =
      readField(data, "ctaType") === "CONTACT" ? "CONTACT" : "DEMO";
    const imageUrl = readField(data, "imageUrl") || null;
    const published = data.has("published");
    if (published && !hasPreviewed) {
      setFormError("Prévisualisez la fiche avant de la publier.");
      return;
    }

    const payload = {
      slug: readField(data, "slug"),
      nameFr: readField(data, "nameFr"),
      nameEn: readField(data, "nameEn"),
      summaryFr: readField(data, "summaryFr"),
      summaryEn: readField(data, "summaryEn"),
      audienceFr: readField(data, "audienceFr"),
      audienceEn: readField(data, "audienceEn"),
      problemFr: readField(data, "problemFr"),
      problemEn: readField(data, "problemEn"),
      valuePropFr: readField(data, "valuePropFr"),
      valuePropEn: readField(data, "valuePropEn"),
      featuresFr: readList(data, "featuresFr"),
      featuresEn: readList(data, "featuresEn"),
      benefitsFr: readList(data, "benefitsFr"),
      benefitsEn: readList(data, "benefitsEn"),
      imageUrl,
      seoTitleFr: readField(data, "seoTitleFr") || null,
      seoTitleEn: readField(data, "seoTitleEn") || null,
      seoDescriptionFr: readField(data, "seoDescriptionFr") || null,
      seoDescriptionEn: readField(data, "seoDescriptionEn") || null,
      status,
      ctaType,
      featured: data.has("featured"),
      published,
    };

    setSaving(true);
    setFormError("");
    setError("");
    setNotice("");
    try {
      await adminRequest(editing ? `/admin/solutions/${editing.id}` : "/admin/solutions", {
        method: editing ? "PATCH" : "POST",
        body: payload,
      });
      setEditorOpen(false);
      setNotice(
        payload.published ? "La solution est enregistrée et publiée." : "Brouillon enregistré.",
      );
      await load();
    } catch (requestError) {
      setFormError(getAdminApiError(requestError));
    } finally {
      setSaving(false);
    }
  };

  const deleteSolution = async () => {
    if (!toDelete) return;
    try {
      await adminRequest(`/admin/solutions/${toDelete.id}`, { method: "DELETE" });
      setSolutions((current) => current.filter((solution) => solution.id !== toDelete.id));
      setNotice("La solution a été supprimée.");
      setToDelete(null);
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    }
  };

  const capturePreview = (form: HTMLFormElement) => {
    const data = new FormData(form);
    const status = (readField(data, "status") || "IN_DEVELOPMENT") as SolutionStatus;
    const ctaType: "DEMO" | "CONTACT" =
      readField(data, "ctaType") === "CONTACT" ? "CONTACT" : "DEMO";
    setPreviewLanguage("fr");
    setFormError("");
    setHasPreviewed(true);
    setPreview({
      nameFr: readField(data, "nameFr"),
      nameEn: readField(data, "nameEn"),
      summaryFr: readField(data, "summaryFr"),
      summaryEn: readField(data, "summaryEn"),
      audienceFr: readField(data, "audienceFr"),
      audienceEn: readField(data, "audienceEn"),
      problemFr: readField(data, "problemFr"),
      problemEn: readField(data, "problemEn"),
      valuePropFr: readField(data, "valuePropFr"),
      valuePropEn: readField(data, "valuePropEn"),
      featuresFr: readField(data, "featuresFr"),
      featuresEn: readField(data, "featuresEn"),
      benefitsFr: readField(data, "benefitsFr"),
      benefitsEn: readField(data, "benefitsEn"),
      imageUrl: readField(data, "imageUrl"),
      status,
      ctaType,
    });
  };

  return (
    <section className="grid gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">QUOREICH · VITRINE LOGICIELLE</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Solutions
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Présentez vos logiciels et services avec des fiches bilingues, un statut transparent et
            des demandes de démonstration.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw data-icon="inline-start" /> Actualiser
          </Button>
          <Button onClick={() => openEditor(null)}>
            <Plus data-icon="inline-start" /> Nouvelle solution
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Opération impossible</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {notice && (
        <Alert>
          <AlertTitle>Enregistré</AlertTitle>
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Vitrine des solutions</CardTitle>
          <CardDescription>
            {loading
              ? "Chargement…"
              : `${solutions.length} fiche${solutions.length === 1 ? "" : "s"}`}
            {" · "}Les brouillons ne sont visibles que par les administrateurs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="grid gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : solutions.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center">
              <Rocket className="mx-auto size-8 text-muted-foreground" aria-hidden />
              <h2 className="mt-4 font-semibold">Votre vitrine est prête à commencer</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Créez une fiche pour présenter la première solution que vous développez.
              </p>
              <Button className="mt-5" onClick={() => openEditor(null)}>
                Créer une solution
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Solution</TableHead>
                  <TableHead>État</TableHead>
                  <TableHead>Publication</TableHead>
                  <TableHead>Mise en avant</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {solutions.map((solution) => (
                  <TableRow key={solution.id}>
                    <TableCell>
                      <div className="flex min-w-48 items-center gap-3">
                        {solution.imageUrl ? (
                          <img
                            src={solution.imageUrl}
                            alt=""
                            className="size-11 rounded-md border object-cover"
                          />
                        ) : (
                          <span className="flex size-11 items-center justify-center rounded-md border bg-muted">
                            <Rocket aria-hidden />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{solution.nameFr}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            /{solution.slug}
                          </span>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{statuses(solution.status)}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={solution.published ? "default" : "outline"}>
                        {solution.published ? "Publiée" : "Brouillon"}
                      </Badge>
                    </TableCell>
                    <TableCell>{solution.featured ? "Oui" : "—"}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        {solution.published && (
                          <Button asChild size="sm" variant="outline">
                            <a
                              href={`/solutions/${solution.slug}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Voir
                            </a>
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => openEditor(solution)}>
                          <Pencil data-icon="inline-start" /> Modifier
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Supprimer ${solution.nameFr}`}
                          onClick={() => setToDelete(solution)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={editorOpen}
        onOpenChange={(open) => {
          if (!saving) setEditorOpen(open);
        }}
      >
        <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier la solution" : "Créer une solution"}</DialogTitle>
            <DialogDescription>
              Rédigez les informations en français et en anglais. Le contenu sera publié uniquement
              si vous activez la publication.
            </DialogDescription>
          </DialogHeader>
          {formError && (
            <Alert variant="destructive">
              <AlertTitle>Publication non effectuée</AlertTitle>
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <form
            id="solution-form"
            onSubmit={save}
            onChange={() => {
              if (preview) setPreview(null);
              if (hasPreviewed) setHasPreviewed(false);
            }}
            className="grid gap-6"
          >
            <section className="grid gap-4">
              <h3 className="font-semibold">Identité et visibilité</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="nameFr">Nom de la solution (FR)</Label>
                  <Input
                    id="nameFr"
                    name="nameFr"
                    required
                    defaultValue={editing?.nameFr ?? ""}
                    maxLength={160}
                    onChange={(event) => {
                      if (!slugManual) setSlugValue(slugify(event.target.value));
                    }}
                  />
                </div>
                <Field
                  label="Solution name (EN)"
                  name="nameEn"
                  required
                  defaultValue={editing?.nameEn}
                  maxLength={160}
                />
                <div className="grid gap-2">
                  <Label htmlFor="slug">URL (slug, auto-généré)</Label>
                  <Input
                    id="slug"
                    name="slug"
                    required
                    value={slugValue}
                    onChange={(event) => {
                      setSlugManual(true);
                      setSlugValue(event.target.value);
                    }}
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    maxLength={100}
                    placeholder="mon-produit"
                  />
                </div>
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  « quoreich-eam » est réservé à la page produit existante.
                </p>
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="imageUrl">Image principale (MinIO ou URL HTTPS)</Label>
                  <div className="flex flex-wrap gap-2">
                    <Input
                      id="imageUrl"
                      name="imageUrl"
                      type="url"
                      value={imageUrlValue}
                      onChange={(event) => setImageUrlValue(event.target.value)}
                      placeholder="https://…"
                      className="min-w-60 flex-1"
                    />
                    <Button type="button" variant="outline" asChild disabled={uploadingImage}>
                      <label className="cursor-pointer">
                        <Upload data-icon="inline-start" />
                        {uploadingImage ? `Envoi ${uploadProgress}%…` : "Téléverser"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="sr-only"
                          onChange={(event) => void handleImageUpload(event)}
                          disabled={uploadingImage}
                        />
                      </label>
                    </Button>
                  </div>
                  {imageUrlValue && (
                    <img
                      src={imageUrlValue}
                      alt="Aperçu de la solution"
                      className="mt-1 h-28 w-48 rounded-lg border object-cover"
                    />
                  )}
                </div>
                <div className="grid gap-2">
                  <Label>Statut</Label>
                  <Select name="status" defaultValue={editing?.status ?? "IN_DEVELOPMENT"}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {statusOptions.map((status) => (
                          <SelectItem key={status} value={status}>
                            {statuses(status)}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Appel à l’action</Label>
                  <Select name="ctaType" defaultValue={editing?.ctaType ?? "DEMO"}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="DEMO">Demander une démonstration</SelectItem>
                        <SelectItem value="CONTACT">Contacter l’équipe</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-wrap gap-6 text-sm">
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="featured" defaultChecked={editing?.featured} />{" "}
                  Mettre en avant
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="published" defaultChecked={editing?.published} />{" "}
                  Publier sur le site
                </label>
              </div>
            </section>
            <BilingualFields
              title="Présentation"
              left={[
                ["summaryFr", "Résumé (FR)", editing?.summaryFr, true],
                ["audienceFr", "Public cible (FR)", editing?.audienceFr, true],
              ]}
              right={[
                ["summaryEn", "Summary (EN)", editing?.summaryEn, true],
                ["audienceEn", "Target audience (EN)", editing?.audienceEn, true],
              ]}
            />
            <BilingualFields
              title="Problème et proposition de valeur"
              left={[
                ["problemFr", "Problème résolu (FR)", editing?.problemFr, true],
                ["valuePropFr", "Proposition de valeur (FR)", editing?.valuePropFr, true],
              ]}
              right={[
                ["problemEn", "Problem solved (EN)", editing?.problemEn, true],
                ["valuePropEn", "Value proposition (EN)", editing?.valuePropEn, true],
              ]}
            />
            <BilingualFields
              title="Fonctionnalités et bénéfices"
              left={[
                [
                  "featuresFr",
                  "Fonctionnalités (FR, une par ligne)",
                  editing?.featuresFr.join("\n"),
                  true,
                ],
                [
                  "benefitsFr",
                  "Bénéfices (FR, un par ligne)",
                  editing?.benefitsFr.join("\n"),
                  true,
                ],
              ]}
              right={[
                ["featuresEn", "Features (EN, one per line)", editing?.featuresEn.join("\n"), true],
                ["benefitsEn", "Benefits (EN, one per line)", editing?.benefitsEn.join("\n"), true],
              ]}
            />
            <section className="grid gap-4">
              <h3 className="font-semibold">Référencement (facultatif)</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Titre SEO (FR)"
                  name="seoTitleFr"
                  defaultValue={editing?.seoTitleFr ?? ""}
                  maxLength={160}
                />
                <Field
                  label="SEO title (EN)"
                  name="seoTitleEn"
                  defaultValue={editing?.seoTitleEn ?? ""}
                  maxLength={160}
                />
                <TextField
                  label="Description SEO (FR)"
                  name="seoDescriptionFr"
                  defaultValue={editing?.seoDescriptionFr ?? ""}
                  maxLength={300}
                />
                <TextField
                  label="SEO description (EN)"
                  name="seoDescriptionEn"
                  defaultValue={editing?.seoDescriptionEn ?? ""}
                  maxLength={300}
                />
              </div>
            </section>
            <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={(event) => capturePreview(event.currentTarget.form!)}
              >
                <Eye data-icon="inline-start" /> Prévisualiser
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditorOpen(false)}
                disabled={saving}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Enregistrement…" : editing ? "Enregistrer" : "Créer la fiche"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
      >
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {(previewLanguage === "fr" ? preview?.nameFr : preview?.nameEn) ||
                "Aperçu de la solution"}
            </DialogTitle>
            <DialogDescription>
              {previewLanguage === "fr" ? preview?.summaryFr : preview?.summaryEn}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2" role="group" aria-label="Langue de prévisualisation">
            <Button
              type="button"
              size="sm"
              variant={previewLanguage === "fr" ? "default" : "outline"}
              aria-pressed={previewLanguage === "fr"}
              onClick={() => setPreviewLanguage("fr")}
            >
              Français
            </Button>
            <Button
              type="button"
              size="sm"
              variant={previewLanguage === "en" ? "default" : "outline"}
              aria-pressed={previewLanguage === "en"}
              onClick={() => setPreviewLanguage("en")}
            >
              English
            </Button>
          </div>
          {preview?.imageUrl && (
            <img
              src={preview.imageUrl}
              alt=""
              className="max-h-64 w-full rounded-xl object-cover"
            />
          )}
          <div className="grid gap-4">
            <PreviewBlock
              title={previewLanguage === "fr" ? "Public cible" : "Target audience"}
              text={previewLanguage === "fr" ? preview?.audienceFr : preview?.audienceEn}
            />
            <PreviewBlock
              title={previewLanguage === "fr" ? "Le problème" : "The problem"}
              text={previewLanguage === "fr" ? preview?.problemFr : preview?.problemEn}
            />
            <PreviewBlock
              title={previewLanguage === "fr" ? "Notre réponse" : "Our response"}
              text={previewLanguage === "fr" ? preview?.valuePropFr : preview?.valuePropEn}
            />
            <PreviewBlock
              title={previewLanguage === "fr" ? "Fonctionnalités" : "Features"}
              text={previewLanguage === "fr" ? preview?.featuresFr : preview?.featuresEn}
            />
            <PreviewBlock
              title={previewLanguage === "fr" ? "Bénéfices" : "Benefits"}
              text={previewLanguage === "fr" ? preview?.benefitsFr : preview?.benefitsEn}
            />
          </div>
          <Badge variant="secondary">
            {statuses((preview?.status as SolutionStatus) || "IN_DEVELOPMENT")}
          </Badge>
          <Button type="button" className="w-fit" disabled>
            {preview?.ctaType === "CONTACT"
              ? previewLanguage === "fr"
                ? "Contacter l’équipe"
                : "Contact the team"
              : previewLanguage === "fr"
                ? "Demander une démonstration"
                : "Request a demo"}
          </Button>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open) setToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette fiche ?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete
                ? `« ${toDelete.nameFr} » sera définitivement supprimée de la vitrine.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void deleteSolution();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  required,
  maxLength,
  pattern,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue?: string | null | undefined;
  type?: string | undefined;
  required?: boolean | undefined;
  maxLength?: number | undefined;
  pattern?: string | undefined;
  placeholder?: string | undefined;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue ?? ""}
        required={required}
        maxLength={maxLength}
        pattern={pattern}
        placeholder={placeholder}
      />
    </div>
  );
}

function TextField({
  label,
  name,
  defaultValue,
  maxLength,
}: {
  label: string;
  name: string;
  defaultValue: string;
  maxLength: number;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Textarea id={name} name={name} defaultValue={defaultValue} maxLength={maxLength} rows={2} />
    </div>
  );
}

function BilingualFields({
  title,
  left,
  right,
}: {
  title: string;
  left: [string, string, string | undefined, boolean][];
  right: [string, string, string | undefined, boolean][];
}) {
  return (
    <section className="grid gap-4">
      <h3 className="font-semibold">{title}</h3>
      <div className="grid gap-4 md:grid-cols-2">
        {[left, right].map((fields, column) => (
          <div key={column} className="grid content-start gap-4 rounded-lg border p-4">
            {fields.map(([name, label, value, multiline]) => (
              <div key={name} className="grid gap-2">
                <Label htmlFor={name}>{label}</Label>
                {multiline &&
                (name.startsWith("features") ||
                  name.startsWith("benefits") ||
                  name.startsWith("problem") ||
                  name.startsWith("valueProp")) ? (
                  <Textarea
                    id={name}
                    name={name}
                    defaultValue={value ?? ""}
                    required
                    rows={name.startsWith("problem") || name.startsWith("valueProp") ? 3 : 4}
                  />
                ) : (
                  <Textarea
                    id={name}
                    name={name}
                    defaultValue={value ?? ""}
                    required
                    rows={2}
                    maxLength={
                      name.startsWith("summary") || name.startsWith("audience") ? 500 : undefined
                    }
                  />
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

function PreviewBlock({ title, text }: { title: string; text?: string | undefined }) {
  if (!text?.trim()) return null;
  return (
    <section>
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{text}</p>
    </section>
  );
}
