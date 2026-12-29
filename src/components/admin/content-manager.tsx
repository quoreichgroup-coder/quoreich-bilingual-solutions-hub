import { type ChangeEvent, type FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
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

export type ContentEntry = {
  id: number;
  name: string;
  imageUrl: string | null;
  position: number;
  published: boolean;
};

type TextField = {
  name: string;
  label: string;
  required?: boolean;
  multiline?: boolean;
  type?: "text" | "url";
  maxLength: number;
  placeholder?: string;
};

type ContentManagerProps = {
  path: "team" | "clients";
  title: string;
  description: string;
  addLabel: string;
  imageLabel: string;
  /** Fields besides the name, image, position and visibility. */
  fields: TextField[];
  /** Name of the field shown under the name in the list. */
  summaryField: string;
};

const text = (entry: ContentEntry | null, name: string) => {
  const value = (entry as Record<string, unknown> | null)?.[name];
  return typeof value === "string" ? value : "";
};

/** List and editor shared by the team and client pages. */
export function ContentManager(props: ContentManagerProps) {
  const endpoint = `/admin/site-content/${props.path}`;
  const router = useRouter();
  const [entries, setEntries] = useState<ContentEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<ContentEntry | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [toDelete, setToDelete] = useState<ContentEntry | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setEntries(await adminRequest<ContentEntry[]>(endpoint));
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    void load();
  }, [load]);

  const openEditor = (entry: ContentEntry | null) => {
    setEditing(entry);
    setImageUrl(entry?.imageUrl ?? null);
    setFormError("");
    setNotice("");
    setEditorOpen(true);
  };

  const afterChange = async (message: string) => {
    setNotice(message);
    await load();
    // The public pages keep this content in memory.
    void router.invalidate();
  };

  const uploadImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    setFormError("");
    try {
      const formData = new FormData();
      formData.append("image", file);
      const { url } = await adminUpload<{ url: string }>(
        "/admin/site-content/upload-image",
        formData,
        () => undefined,
      );
      setImageUrl(url);
    } catch (uploadError) {
      setFormError(getAdminApiError(uploadError));
    } finally {
      setUploading(false);
    }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    setSaving(true);
    setFormError("");
    try {
      await adminRequest(editing ? `${endpoint}/${editing.id}` : endpoint, {
        method: editing ? "PUT" : "POST",
        body: {
          name: value("name"),
          ...Object.fromEntries(
            props.fields.map((field) => [field.name, value(field.name) || null]),
          ),
          imageUrl,
          position: Number(value("position")),
          published: data.has("published"),
        },
      });
      setEditorOpen(false);
      await afterChange("Les modifications sont enregistrées.");
    } catch (requestError) {
      setFormError(getAdminApiError(requestError));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    try {
      await adminRequest(`${endpoint}/${toDelete.id}`, { method: "DELETE" });
      await afterChange(`${toDelete.name} a été supprimé.`);
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setToDelete(null);
    }
  };

  return (
    <section className="grid gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">SITE PUBLIC</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            {props.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{props.description}</p>
        </div>
        <Button onClick={() => openEditor(null)}>
          <Plus data-icon="inline-start" /> {props.addLabel}
        </Button>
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
          <CardTitle>{props.title}</CardTitle>
          <CardDescription>
            Seules les fiches « Visible » apparaissent sur le site. Sans fiche visible, la section
            est masquée.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-24 w-full" />
          ) : entries.length === 0 ? (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              Aucune fiche pour le moment.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fiche</TableHead>
                  <TableHead>Ordre</TableHead>
                  <TableHead>Site</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>
                      <div className="flex min-w-52 items-center gap-3">
                        {entry.imageUrl ? (
                          <img
                            src={entry.imageUrl}
                            alt=""
                            className="size-10 rounded border bg-white object-contain"
                          />
                        ) : (
                          <div className="size-10 rounded border bg-muted" aria-hidden />
                        )}
                        <div className="min-w-0">
                          <div className="font-medium">{entry.name}</div>
                          <div className="max-w-md truncate text-xs text-muted-foreground">
                            {text(entry, props.summaryField)}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{entry.position}</TableCell>
                    <TableCell>
                      <Badge variant={entry.published ? "default" : "outline"}>
                        {entry.published ? "Visible" : "Masqué"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Modifier ${entry.name}`}
                          onClick={() => openEditor(entry)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Supprimer ${entry.name}`}
                          onClick={() => setToDelete(entry)}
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

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? `Modifier ${editing.name}` : props.addLabel}</DialogTitle>
            <DialogDescription>
              La version anglaise s’affiche quand le visiteur choisit EN.
            </DialogDescription>
          </DialogHeader>
          <form key={editing?.id ?? "new"} onSubmit={save} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="content-name">Nom</Label>
              <Input
                id="content-name"
                name="name"
                required
                maxLength={120}
                defaultValue={editing?.name}
              />
            </div>
            {props.fields.map((field) => {
              const shared = {
                id: `content-${field.name}`,
                name: field.name,
                required: field.required,
                maxLength: field.maxLength,
                placeholder: field.placeholder,
                defaultValue: text(editing, field.name),
              };
              return (
                <div key={field.name} className="grid gap-2">
                  <Label htmlFor={shared.id}>{field.label}</Label>
                  {field.multiline ? (
                    <Textarea rows={3} {...shared} />
                  ) : (
                    <Input type={field.type ?? "text"} {...shared} />
                  )}
                </div>
              );
            })}
            <div className="grid gap-2">
              <Label htmlFor="content-image">{props.imageLabel}</Label>
              {imageUrl && (
                <div className="flex items-center gap-3">
                  <img
                    src={imageUrl}
                    alt="Aperçu"
                    className="size-16 rounded border bg-white object-contain"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setImageUrl(null)}
                  >
                    Retirer l’image
                  </Button>
                </div>
              )}
              <Input
                id="content-image"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                disabled={uploading}
                onChange={(event) => void uploadImage(event)}
              />
              <p className="text-xs text-muted-foreground">
                {uploading ? "Envoi en cours…" : "JPEG, PNG, WebP ou GIF, 5 Mo maximum."}
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="content-position">Ordre d’affichage (0 = en premier)</Label>
              <Input
                id="content-position"
                name="position"
                type="number"
                min="0"
                max="1000"
                step="1"
                required
                defaultValue={editing?.position ?? entries.length}
              />
            </div>
            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                name="published"
                defaultChecked={editing?.published ?? false}
                className="size-4"
              />
              Visible sur le site
            </label>
            {formError && (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            )}
            <Button type="submit" disabled={saving || uploading}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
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
            <AlertDialogTitle>Supprimer cette fiche ?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete?.name} disparaîtra du site. Pour la retirer provisoirement, décochez plutôt
              « Visible sur le site ».
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void remove();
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
