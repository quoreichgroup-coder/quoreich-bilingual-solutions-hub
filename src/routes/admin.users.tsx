import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, ShieldCheck, Trash2, UserRound, UserRoundCheck, UserRoundX } from "lucide-react";
import { useAdminSession, type AdminIdentity } from "@/components/admin/admin-context";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { Input } from "@/components/ui/input";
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
import { adminRequest, getAdminApiError } from "@/lib/admin-api";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsersPage,
});

type AdminUser = AdminIdentity & {
  active: boolean;
  createdAt?: string;
};

type UserList = {
  items: AdminUser[];
  total: number;
  page: number;
  limit: number;
};

function AdminUsersPage() {
  const { user: currentUser } = useAdminSession();
  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [result, setResult] = useState<UserList>({ items: [], total: 0, page: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search.trim()) params.set("q", search.trim());
      const data = await adminRequest<UserList>(`/admin/users?${params}`);
      setResult(data);
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [limit, page, search]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const pageCount = Math.max(1, Math.ceil(result.total / result.limit));
  const visibleRange = useMemo(() => {
    if (result.total === 0) return "0 utilisateur";
    const start = (result.page - 1) * result.limit + 1;
    return `${start}–${Math.min(start + result.items.length - 1, result.total)} sur ${result.total}`;
  }, [result]);

  const updateRole = async (target: AdminUser, role: AdminUser["role"]) => {
    setBusyUserId(target.id);
    setError("");
    setNotice("");
    try {
      await adminRequest(`/admin/users/${target.id}/role`, {
        method: "PATCH",
        body: { role },
      });
      setNotice(`Le rôle de ${target.email} a été mis à jour.`);
      await loadUsers();
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setBusyUserId(null);
    }
  };

  const updateStatus = async (target: AdminUser) => {
    setBusyUserId(target.id);
    setError("");
    setNotice("");
    try {
      await adminRequest(`/admin/users/${target.id}/status`, {
        method: "PATCH",
        body: { active: !target.active },
      });
      setNotice(
        target.active
          ? `Le compte de ${target.email} a été suspendu.`
          : `Le compte de ${target.email} a été réactivé.`,
      );
      await loadUsers();
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setBusyUserId(null);
    }
  };

  const deleteUser = async () => {
    if (!userToDelete) return;
    const target = userToDelete;
    setBusyUserId(target.id);
    setError("");
    setNotice("");
    try {
      const outcome = await adminRequest<{ outcome: "deleted" | "anonymized" }>(
        `/admin/users/${target.id}`,
        { method: "DELETE" },
      );
      setNotice(
        outcome.outcome === "anonymized"
          ? "Compte anonymisé; l’historique des commandes a été conservé."
          : "Compte supprimé.",
      );
      setUserToDelete(null);
      await loadUsers();
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setBusyUserId(null);
    }
  };

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(query);
  };

  return (
    <section className="grid gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">MARKETPLACE · ACCÈS</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Utilisateurs
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Gérez les rôles et l’accès à votre marketplace.
          </p>
        </div>
        <Badge variant="secondary" className="gap-2">
          <ShieldCheck className="size-3.5" aria-hidden />
          Actions protégées
        </Badge>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Opération impossible</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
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
          <CardTitle>Comptes clients et administrateurs</CardTitle>
          <CardDescription>
            La suppression d’un compte conserve ses commandes en anonymisant ses données.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <form onSubmit={submitSearch} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                aria-label="Rechercher un compte par e-mail"
                placeholder="Rechercher par adresse e-mail…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="pl-9"
              />
            </div>
            <Button type="submit" variant="outline">
              Rechercher
            </Button>
          </form>

          {loading ? (
            <div className="grid gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : result.items.length === 0 ? (
            <Empty className="min-h-52 border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UserRound aria-hidden />
                </EmptyMedia>
                <EmptyTitle>Aucun utilisateur trouvé</EmptyTitle>
                <EmptyDescription>
                  Essayez une autre recherche ou effacez le filtre.
                </EmptyDescription>
              </EmptyHeader>
              {search && (
                <EmptyContent>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setSearch("");
                      setPage(1);
                    }}
                  >
                    Effacer la recherche
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Compte</TableHead>
                    <TableHead>Rôle</TableHead>
                    <TableHead>Accès</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.items.map((account) => {
                    const isSelf = account.id === currentUser.id;
                    const isProtected = account.role === "SUPER_ADMIN";
                    // Only the super administrator manages administrators.
                    const locked =
                      isSelf || isProtected || (account.role === "ADMIN" && !isSuperAdmin);
                    const busy = busyUserId === account.id;
                    const initials = account.email.slice(0, 2).toUpperCase();
                    return (
                      <TableRow key={account.id}>
                        <TableCell>
                          <div className="flex min-w-52 items-center gap-3">
                            <Avatar>
                              <AvatarFallback>{initials}</AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <div className="truncate font-medium">{account.email}</div>
                              <div className="text-xs text-muted-foreground">
                                Compte #{account.id}
                                {isSelf ? " · Vous" : ""}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={account.role}
                            onValueChange={(role) =>
                              void updateRole(account, role as AdminUser["role"])
                            }
                            disabled={busy || !account.active || locked || !isSuperAdmin}
                          >
                            <SelectTrigger aria-label={`Rôle de ${account.email}`} className="w-48">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectGroup>
                                <SelectItem value="CLIENT">Client</SelectItem>
                                <SelectItem value="ADMIN">Administrateur</SelectItem>
                                {isProtected && (
                                  <SelectItem value="SUPER_ADMIN">Super administrateur</SelectItem>
                                )}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Badge variant={account.active ? "outline" : "destructive"}>
                            {account.active ? "Actif" : "Suspendu"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busy || locked}
                              onClick={() => void updateStatus(account)}
                              title={
                                isProtected
                                  ? "Le compte super administrateur est protégé"
                                  : isSelf
                                    ? "Vous ne pouvez pas suspendre votre propre compte"
                                    : locked
                                      ? "Réservé au super administrateur"
                                      : undefined
                              }
                            >
                              {account.active ? (
                                <UserRoundX data-icon="inline-start" />
                              ) : (
                                <UserRoundCheck data-icon="inline-start" />
                              )}
                              {account.active ? "Suspendre" : "Réactiver"}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Supprimer ${account.email}`}
                              disabled={busy || locked}
                              onClick={() => setUserToDelete(account)}
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className="text-sm text-muted-foreground">{visibleRange}</p>
                <div className="flex items-center gap-2">
                  <span className="mr-2 text-sm text-muted-foreground">
                    Page {result.page} sur {pageCount}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    Précédent
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= pageCount || loading}
                    onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                  >
                    Suivant
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={userToDelete !== null}
        onOpenChange={(open) => {
          if (!open && busyUserId === null) setUserToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce compte ?</AlertDialogTitle>
            <AlertDialogDescription>
              {userToDelete
                ? `Le compte ${userToDelete.email} sera supprimé s’il n’a aucune commande. Sinon, ses données personnelles seront anonymisées et l’historique des commandes sera conservé.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busyUserId !== null}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              disabled={busyUserId !== null}
              onClick={(event) => {
                event.preventDefault();
                void deleteUser();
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
