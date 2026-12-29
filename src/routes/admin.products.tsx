import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ImagePlus, PackagePlus, Pencil, RefreshCw, Trash2, Upload, X } from "lucide-react";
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
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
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
import { formatMoney } from "@/lib/money";

export const Route = createFileRoute("/admin/products")({
  component: AdminProductsPage,
});

type ProductImage = { id: number; url: string; alt?: string | null };
type Product = {
  id: number;
  name: string;
  category?: string | null;
  description?: string | null;
  price: string | number;
  priceXof: number | null;
  stock: number;
  images: ProductImage[];
};

function AdminProductsPage() {
  useAdminSession();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [pageError, setPageError] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setPageError("");
    try {
      setProducts(await adminRequest<Product[]>("/products"));
    } catch (requestError) {
      setPageError(getAdminApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const previews = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [files],
  );
  useEffect(() => () => previews.forEach(({ url }) => URL.revokeObjectURL(url)), [previews]);

  const openNewProduct = () => {
    setEditing(null);
    setFiles([]);
    setFormError("");
    setNotice("");
    setEditorOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditing(product);
    setFiles([]);
    setFormError("");
    setNotice("");
    setEditorOpen(true);
  };

  const chooseFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    setFormError("");

    if (files.length + selected.length + (editing?.images.length ?? 0) > 5) {
      setFormError("Vous pouvez téléverser jusqu’à 5 images par produit.");
      return;
    }
    const tooLarge = selected.find((file) => file.size > 5 * 1024 * 1024);
    if (tooLarge) {
      setFormError(`${tooLarge.name} dépasse la limite de 5 Mo.`);
      return;
    }
    const invalid = selected.find(
      (file) => !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type),
    );
    if (invalid) {
      setFormError(`${invalid.name} n’est pas un format d’image pris en charge.`);
      return;
    }
    setFiles((current) => [...current, ...selected]);
  };

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = new FormData();
    for (const key of ["name", "category", "description", "price", "priceXof", "stock"]) {
      const value = new FormData(form).get(key);
      if (value !== null) payload.set(key, String(value));
    }
    files.forEach((file) => payload.append("files", file));

    setSaving(true);
    setProgress(0);
    setFormError("");
    setNotice("");
    try {
      const path = editing ? `/products/${editing.id}` : "/products";
      await adminUpload<Product>(path, payload, setProgress, editing ? "PATCH" : "POST");
      setEditorOpen(false);
      setFiles([]);
      setNotice(editing ? "Produit mis à jour." : "Produit créé.");
      await loadProducts();
    } catch (requestError) {
      setFormError(getAdminApiError(requestError));
    } finally {
      setSaving(false);
    }
  };

  const deleteImage = async (product: Product, image: ProductImage) => {
    setPageError("");
    setNotice("");
    try {
      await adminRequest(`/products/${product.id}/images/${image.id}`, {
        method: "DELETE",
      });
      setProducts((current) =>
        current.map((item) =>
          item.id === product.id
            ? { ...item, images: item.images.filter((candidate) => candidate.id !== image.id) }
            : item,
        ),
      );
      if (editing?.id === product.id) {
        setEditing((current) =>
          current
            ? {
                ...current,
                images: current.images.filter((candidate) => candidate.id !== image.id),
              }
            : null,
        );
      }
      setNotice("Image supprimée.");
    } catch (requestError) {
      setPageError(getAdminApiError(requestError));
    }
  };

  const deleteProduct = async () => {
    if (!productToDelete) return;
    setPageError("");
    setNotice("");
    try {
      await adminRequest(`/products/${productToDelete.id}`, { method: "DELETE" });
      setProducts((current) => current.filter((product) => product.id !== productToDelete.id));
      setNotice("Produit supprimé.");
      setProductToDelete(null);
    } catch (requestError) {
      setPageError(getAdminApiError(requestError));
    }
  };

  return (
    <section className="grid gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">MARKETPLACE · CATALOGUE</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Produits
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Gérez votre catalogue, les stocks et les images de vos produits.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void loadProducts()} disabled={loading}>
            <RefreshCw data-icon="inline-start" />
            Actualiser
          </Button>
          <Button onClick={openNewProduct}>
            <PackagePlus data-icon="inline-start" />
            Ajouter un produit
          </Button>
        </div>
      </div>

      {pageError && (
        <Alert variant="destructive">
          <AlertTitle>Opération impossible</AlertTitle>
          <AlertDescription>{pageError}</AlertDescription>
        </Alert>
      )}
      {notice && (
        <Alert>
          <AlertTitle>Modification enregistrée</AlertTitle>
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Catalogue</CardTitle>
          <CardDescription>
            {loading
              ? "Chargement…"
              : `${products.length} produit${products.length === 1 ? "" : "s"}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="grid gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : products.length === 0 ? (
            <Empty className="min-h-64 border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <PackagePlus aria-hidden />
                </EmptyMedia>
                <EmptyTitle>Le catalogue est vide</EmptyTitle>
                <EmptyDescription>
                  Ajoutez votre premier produit et téléversez ses images.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button onClick={openNewProduct}>Ajouter un produit</Button>
              </EmptyContent>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produit</TableHead>
                  <TableHead>Prix</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Images</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex min-w-48 items-center gap-3">
                        {product.images[0]?.url ? (
                          <img
                            src={product.images[0].url}
                            alt={product.images[0].alt || product.name}
                            className="size-11 rounded-md border object-cover"
                          />
                        ) : (
                          <span className="flex size-11 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                            <ImagePlus aria-hidden />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{product.name}</span>
                          <span className="block text-xs text-muted-foreground">#{product.id}</span>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        {product.priceXof === null
                          ? "Prix FCFA manquant"
                          : formatMoney(product.priceXof, "XOF")}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatMoney(product.price, "USD")}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          product.stock === 0
                            ? "destructive"
                            : product.stock <= 5
                              ? "secondary"
                              : "outline"
                        }
                      >
                        {product.stock} en stock
                      </Badge>
                    </TableCell>
                    <TableCell>{product.images.length}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditProduct(product)}
                        >
                          <Pencil data-icon="inline-start" />
                          Modifier
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Supprimer ${product.name}`}
                          onClick={() => setProductToDelete(product)}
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
          if (!saving) {
            setEditorOpen(open);
            if (!open) setFiles([]);
          }
        }}
      >
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier le produit" : "Ajouter un produit"}</DialogTitle>
            <DialogDescription>
              Complétez les informations et sélectionnez les fichiers image à téléverser.
            </DialogDescription>
          </DialogHeader>
          {formError && (
            <Alert variant="destructive">
              <AlertTitle>Enregistrement impossible</AlertTitle>
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <form id="product-form" onSubmit={saveProduct} className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="product-name">Nom du produit</Label>
                <Input
                  id="product-name"
                  name="name"
                  required
                  maxLength={160}
                  defaultValue={editing?.name}
                />
              </div>
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="product-category">Catégorie (facultative)</Label>
                <Input
                  id="product-category"
                  name="category"
                  maxLength={80}
                  defaultValue={editing?.category || ""}
                  placeholder="Ex. Décoration, maison, accessoires"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="product-price-xof">Prix (FCFA)</Label>
                <Input
                  id="product-price-xof"
                  name="priceXof"
                  type="number"
                  min="1"
                  max="99999999"
                  step="1"
                  required
                  defaultValue={editing?.priceXof ?? undefined}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="product-price">Prix (USD)</Label>
                <Input
                  id="product-price"
                  name="price"
                  type="number"
                  min="0.01"
                  max="99999999.99"
                  step="0.01"
                  required
                  defaultValue={editing?.price}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="product-stock">Stock disponible</Label>
                <Input
                  id="product-stock"
                  name="stock"
                  type="number"
                  min="0"
                  max="1000000"
                  step="1"
                  required
                  defaultValue={editing?.stock ?? 0}
                />
              </div>
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="product-description">Description</Label>
                <Textarea
                  id="product-description"
                  name="description"
                  rows={4}
                  maxLength={3000}
                  defaultValue={editing?.description || ""}
                />
              </div>
            </div>

            <div className="grid gap-3">
              <div className="grid gap-1">
                <Label htmlFor="product-files">Images du produit</Label>
                <p className="text-xs text-muted-foreground">
                  JPG, PNG, WebP ou GIF · 5 Mo maximum par image · jusqu’à 5 images.
                </p>
              </div>
              <label
                htmlFor="product-files"
                className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/30 px-5 py-8 text-center transition-colors hover:bg-muted/60"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Upload aria-hidden />
                </span>
                <span className="text-sm font-medium">Choisir des images sur cet appareil</span>
                <span className="text-xs text-muted-foreground">Aucune URL à saisir</span>
              </label>
              <Input
                id="product-files"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="sr-only"
                onChange={chooseFiles}
                disabled={saving}
              />
              {(editing?.images.length || files.length > 0) && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {editing?.images.map((image) => (
                    <div className="relative overflow-hidden rounded-lg border" key={image.id}>
                      <img
                        src={image.url}
                        alt={image.alt || editing.name}
                        className="aspect-square w-full object-cover"
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="destructive"
                        className="absolute right-2 top-2"
                        aria-label="Supprimer cette image"
                        onClick={() => void deleteImage(editing, image)}
                      >
                        <X />
                      </Button>
                    </div>
                  ))}
                  {previews.map(({ file, url }, index) => (
                    <div
                      className="relative overflow-hidden rounded-lg border"
                      key={`${file.name}-${file.lastModified}-${index}`}
                    >
                      <img
                        src={url}
                        alt={`Aperçu de ${file.name}`}
                        className="aspect-square w-full object-cover"
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="destructive"
                        className="absolute right-2 top-2"
                        aria-label={`Retirer ${file.name}`}
                        onClick={() =>
                          setFiles((current) =>
                            current.filter((_, fileIndex) => fileIndex !== index),
                          )
                        }
                      >
                        <X />
                      </Button>
                      <span className="block truncate bg-background px-2 py-1 text-xs">
                        {file.name}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {saving && (
              <div className="grid gap-2" aria-live="polite">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{files.length > 0 ? "Téléversement des images…" : "Enregistrement…"}</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} />
              </div>
            )}
          </form>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditorOpen(false)}
              disabled={saving}
            >
              Annuler
            </Button>
            <Button type="submit" form="product-form" disabled={saving}>
              {saving
                ? "Enregistrement…"
                : editing
                  ? "Enregistrer les modifications"
                  : "Créer le produit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={productToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setProductToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce produit ?</AlertDialogTitle>
            <AlertDialogDescription>
              {productToDelete
                ? `« ${productToDelete.name} » sera retiré du catalogue. Cette action est définitive.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void deleteProduct();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer le produit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
