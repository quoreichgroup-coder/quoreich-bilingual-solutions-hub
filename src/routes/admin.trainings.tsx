import { type ChangeEvent, type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { GraduationCap, Pencil, Plus, RefreshCw, Search, Trash2, Upload } from "lucide-react";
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
import { slugify } from "@/lib/utils";
import {
  trainingFormatLabel,
  trainingLevelLabel,
  type Training,
  type TrainingFormat,
  type TrainingLevel,
} from "@/lib/trainings";

export const Route = createFileRoute("/admin/trainings")({
  component: AdminTrainingsPage,
});

const levelOptions: TrainingLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
const formatOptions: TrainingFormat[] = ["IN_PERSON", "ONLINE", "HYBRID"];

function readField(data: FormData, key: string): string {
  return String(data.get(key) ?? "").trim();
}

function readList(data: FormData, key: string): string[] {
  return String(data.get(key) ?? "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function AdminTrainingsPage() {
  useAdminSession();
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Training | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [toDelete, setToDelete] = useState<Training | null>(null);
  const [slugValue, setSlugValue] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [imageUrlValue, setImageUrlValue] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTrainings(await adminRequest<Training[]>("/admin/trainings"));
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return trainings.filter((item) => {
      if (visibilityFilter === "PUBLISHED" && !item.published) return false;
      if (visibilityFilter === "DRAFT" && item.published) return false;
      if (!query) return true;
      return [item.titleFr, item.titleEn, item.slug, item.category]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [trainings, search, visibilityFilter]);

  const openEditor = (training: Training | null) => {
    setEditing(training);
    setSlugValue(training?.slug ?? "");
    setSlugManual(Boolean(training));
    setImageUrlValue(training?.imageUrl ?? "");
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
        "/admin/trainings/upload-image",
        formData,
        setUploadProgress,
      );
      setImageUrlValue(uploaded.url);
    } catch (uploadError) {
      setFormError(getAdminApiError(uploadError));
    } finally {
      setUploadingImage(false);
    }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const level = (readField(data, "level") || "INTERMEDIATE") as TrainingLevel;
    const format = (readField(data, "format") || "HYBRID") as TrainingFormat;
    const published = data.has("published");

    const payload = {
      slug: readField(data, "slug"),
      titleFr: readField(data, "titleFr"),
      titleEn: readField(data, "titleEn"),
      summaryFr: readField(data, "summaryFr"),
      summaryEn: readField(data, "summaryEn"),
      audienceFr: readField(data, "audienceFr"),
      audienceEn: readField(data, "audienceEn"),
      objectivesFr: readList(data, "objectivesFr"),
      objectivesEn: readList(data, "objectivesEn"),
      syllabusFr: readList(data, "syllabusFr"),
      syllabusEn: readList(data, "syllabusEn"),
      durationFr: readField(data, "durationFr"),
      durationEn: readField(data, "durationEn"),
      category: readField(data, "category"),
      level,
      format,
      priceLabel: readField(data, "priceLabel") || null,
      nextSession: readField(data, "nextSession") || null,
      imageUrl: readField(data, "imageUrl") || null,
      featured: data.has("featured"),
      published,
    };

    setSaving(true);
    setFormError("");
    setError("");
    setNotice("");
    try {
      await adminRequest(editing ? `/admin/trainings/${editing.id}` : "/admin/trainings", {
        method: editing ? "PATCH" : "POST",
        body: payload,
      });
      setEditorOpen(false);
      setNotice(
        published
          ? "La formation est enregistrée et publiée sur le site."
          : "Brouillon de formation enregistré.",
      );
      await load();
    } catch (requestError) {
      setFormError(getAdminApiError(requestError));
    } finally {
      setSaving(false);
    }
  };

  const deleteTraining = async () => {
    if (!toDelete) return;
    try {
      await adminRequest(`/admin/trainings/${toDelete.id}`, { method: "DELETE" });
      setTrainings((current) => current.filter((item) => item.id !== toDelete.id));
      setNotice("La formation a été supprimée.");
      setToDelete(null);
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    }
  };

  return (
    <section className="grid gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">QUOREICH · ACADEMY</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Formations
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Créez et publiez vos programmes de formation bilingues (objectifs, syllabus, durée,
            format et prochaines sessions).
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw data-icon="inline-start" /> Actualiser
          </Button>
          <Button onClick={() => openEditor(null)}>
            <Plus data-icon="inline-start" /> Nouvelle formation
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
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle>Catalogue des formations</CardTitle>
              <CardDescription>
                {loading
                  ? "Chargement…"
                  : `${filtered.length} sur ${trainings.length} formation${trainings.length === 1 ? "" : "s"}`}
                {" · "}Les brouillons restent masqués sur le site public.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Rechercher une formation…"
                  aria-label="Rechercher une formation"
                  className="w-56 pl-8"
                />
              </div>
              <Select
                value={visibilityFilter}
                onValueChange={(value) =>
                  setVisibilityFilter(value as "ALL" | "PUBLISHED" | "DRAFT")
                }
              >
                <SelectTrigger aria-label="Filtrer par publication" className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="ALL">Toutes</SelectItem>
                    <SelectItem value="PUBLISHED">Publiées</SelectItem>
                    <SelectItem value="DRAFT">Brouillons</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="grid gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center">
              <GraduationCap className="mx-auto size-8 text-muted-foreground" aria-hidden />
              <h2 className="mt-4 font-semibold">
                {trainings.length === 0
                  ? "Aucune formation enregistrée"
                  : "Aucun résultat pour ces filtres"}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {trainings.length === 0
                  ? "Ajoutez votre première formation pour alimenter la page /training."
                  : "Essayez un autre terme de recherche ou réinitialisez le filtre."}
              </p>
              {trainings.length === 0 && (
                <Button className="mt-5" onClick={() => openEditor(null)}>
                  Créer une formation
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Formation</TableHead>
                  <TableHead>Catégorie & Format</TableHead>
                  <TableHead>Durée</TableHead>
                  <TableHead>Publication</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((training) => (
                  <TableRow key={training.id}>
                    <TableCell>
                      <div className="min-w-48">
                        <span className="block font-medium">{training.titleFr}</span>
                        <span className="block text-xs text-muted-foreground">
                          /{training.slug}
                          {training.featured ? " · À la une" : ""}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="secondary">{training.category}</Badge>
                        <Badge variant="outline">
                          {trainingFormatLabel(training.format, "fr")}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{training.durationFr}</TableCell>
                    <TableCell>
                      <Badge variant={training.published ? "default" : "outline"}>
                        {training.published ? "Publiée" : "Brouillon"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        {training.published && (
                          <Button asChild size="sm" variant="outline">
                            <a href={`/training/${training.slug}`} target="_blank" rel="noreferrer">
                              Voir
                            </a>
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => openEditor(training)}>
                          <Pencil data-icon="inline-start" /> Modifier
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Supprimer ${training.titleFr}`}
                          onClick={() => setToDelete(training)}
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
            <DialogTitle>{editing ? "Modifier la formation" : "Nouvelle formation"}</DialogTitle>
            <DialogDescription>
              Renseignez les informations en français et en anglais. Cochez « Publier sur le site »
              pour la rendre visible dans la section Formations.
            </DialogDescription>
          </DialogHeader>
          {formError && (
            <Alert variant="destructive">
              <AlertTitle>Enregistrement impossible</AlertTitle>
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <form key={editing?.id ?? "new"} onSubmit={save} className="grid gap-6">
            <section className="grid gap-4">
              <h3 className="font-semibold">Informations générales</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="titleFr">Titre (FR)</Label>
                  <Input
                    id="titleFr"
                    name="titleFr"
                    required
                    defaultValue={editing?.titleFr ?? ""}
                    maxLength={160}
                    placeholder="Gestion de maintenance avec QUOREICH EAM"
                    onChange={(event) => {
                      if (!slugManual) setSlugValue(slugify(event.target.value));
                    }}
                  />
                </div>
                <Field
                  label="Title (EN)"
                  name="titleEn"
                  required
                  defaultValue={editing?.titleEn}
                  maxLength={160}
                  placeholder="Maintenance Management with QUOREICH EAM"
                />
                <div className="grid gap-2">
                  <Label htmlFor="slug">Slug URL (auto-généré)</Label>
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
                    placeholder="maintenance-eam-fondamentaux"
                  />
                </div>
                <Field
                  label="Catégorie"
                  name="category"
                  required
                  defaultValue={editing?.category}
                  maxLength={100}
                  placeholder="EAM & Maintenance, ERP, Data & IA…"
                />
                <Field
                  label="Durée (FR)"
                  name="durationFr"
                  required
                  defaultValue={editing?.durationFr}
                  maxLength={100}
                  placeholder="3 jours (21h)"
                />
                <Field
                  label="Duration (EN)"
                  name="durationEn"
                  required
                  defaultValue={editing?.durationEn}
                  maxLength={100}
                  placeholder="3 days (21h)"
                />
                <div className="grid gap-2">
                  <Label>Niveau</Label>
                  <Select name="level" defaultValue={editing?.level ?? "INTERMEDIATE"}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {levelOptions.map((level) => (
                          <SelectItem key={level} value={level}>
                            {trainingLevelLabel(level, "fr")}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Format</Label>
                  <Select name="format" defaultValue={editing?.format ?? "HYBRID"}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {formatOptions.map((format) => (
                          <SelectItem key={format} value={format}>
                            {trainingFormatLabel(format, "fr")}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <Field
                  label="Tarif (facultatif)"
                  name="priceLabel"
                  defaultValue={editing?.priceLabel ?? ""}
                  maxLength={100}
                  placeholder="250 000 FCFA ou Sur devis"
                />
                <Field
                  label="Prochaine session (facultatif)"
                  name="nextSession"
                  defaultValue={editing?.nextSession ?? ""}
                  maxLength={120}
                  placeholder="Juin 2026 · Ouagadougou"
                />
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="imageUrl">Image de couverture (MinIO ou URL, facultatif)</Label>
                  <div className="flex flex-wrap gap-2">
                    <Input
                      id="imageUrl"
                      name="imageUrl"
                      type="url"
                      value={imageUrlValue}
                      onChange={(event) => setImageUrlValue(event.target.value)}
                      maxLength={500}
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
                      alt="Aperçu de la couverture"
                      className="mt-1 h-28 w-48 rounded-lg border object-cover"
                    />
                  )}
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

            <section className="grid gap-4">
              <h3 className="font-semibold">Présentation & Public cible</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-4 rounded-lg border p-4">
                  <TextAreaField
                    label="Résumé (FR)"
                    name="summaryFr"
                    required
                    defaultValue={editing?.summaryFr}
                    maxLength={500}
                    rows={3}
                  />
                  <TextAreaField
                    label="Public cible (FR)"
                    name="audienceFr"
                    required
                    defaultValue={editing?.audienceFr}
                    maxLength={500}
                    rows={2}
                  />
                </div>
                <div className="grid gap-4 rounded-lg border p-4">
                  <TextAreaField
                    label="Summary (EN)"
                    name="summaryEn"
                    required
                    defaultValue={editing?.summaryEn}
                    maxLength={500}
                    rows={3}
                  />
                  <TextAreaField
                    label="Target audience (EN)"
                    name="audienceEn"
                    required
                    defaultValue={editing?.audienceEn}
                    maxLength={500}
                    rows={2}
                  />
                </div>
              </div>
            </section>

            <section className="grid gap-4">
              <h3 className="font-semibold">Objectifs & Programme (une ligne par élément)</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-4 rounded-lg border p-4">
                  <TextAreaField
                    label="Objectifs pédagogiques (FR)"
                    name="objectivesFr"
                    required
                    defaultValue={editing?.objectivesFr.join("\n")}
                    rows={4}
                  />
                  <TextAreaField
                    label="Modules du programme (FR)"
                    name="syllabusFr"
                    required
                    defaultValue={editing?.syllabusFr.join("\n")}
                    rows={5}
                  />
                </div>
                <div className="grid gap-4 rounded-lg border p-4">
                  <TextAreaField
                    label="Learning objectives (EN)"
                    name="objectivesEn"
                    required
                    defaultValue={editing?.objectivesEn.join("\n")}
                    rows={4}
                  />
                  <TextAreaField
                    label="Course modules (EN)"
                    name="syllabusEn"
                    required
                    defaultValue={editing?.syllabusEn.join("\n")}
                    rows={5}
                  />
                </div>
              </div>
            </section>

            <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditorOpen(false)}
                disabled={saving}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Enregistrement…" : editing ? "Enregistrer" : "Créer la formation"}
              </Button>
            </div>
          </form>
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
            <AlertDialogTitle>Supprimer cette formation ?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete
                ? `« ${toDelete.titleFr} » sera définitivement supprimée du catalogue.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void deleteTraining();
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

function TextAreaField({
  label,
  name,
  defaultValue,
  required,
  maxLength,
  rows,
}: {
  label: string;
  name: string;
  defaultValue?: string | null | undefined;
  required?: boolean | undefined;
  maxLength?: number | undefined;
  rows?: number | undefined;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Textarea
        id={name}
        name={name}
        defaultValue={defaultValue ?? ""}
        required={required}
        maxLength={maxLength}
        rows={rows}
      />
    </div>
  );
}
