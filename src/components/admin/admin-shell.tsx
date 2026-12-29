import { FormEvent, useCallback, useEffect, useState } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  ArrowLeft,
  Boxes,
  GraduationCap,
  Handshake,
  IdCard,
  LayoutDashboard,
  LogOut,
  Mail,
  PackageSearch,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Lightbulb,
  Users,
  type LucideIcon,
} from "lucide-react";
import { isAdminRole, AdminContext, type AdminIdentity } from "@/components/admin/admin-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AdminApiError,
  adminRequest,
  getAdminApiError,
  setAdminUnauthorizedHandler,
} from "@/lib/admin-api";

export function AdminShell() {
  const [user, setUser] = useState<AdminIdentity | null>(null);
  const [checking, setChecking] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const logout = useCallback(async () => {
    try {
      await adminRequest("/auth/logout", { method: "POST" });
      setLogoutError("");
    } catch (error) {
      setLogoutError(getAdminApiError(error));
    } finally {
      setUser(null);
      setAccessDenied(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    window.sessionStorage.removeItem("quoreich-admin-token");
    adminRequest<AdminIdentity>("/auth/me")
      .then((identity) => {
        if (!active) return;
        if (!isAdminRole(identity.role)) {
          setAccessDenied(true);
          return;
        }
        setUser(identity);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (!(error instanceof AdminApiError && error.status === 401)) {
          setLogoutError(getAdminApiError(error));
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setAdminUnauthorizedHandler(() => {
      setUser(null);
      setAccessDenied(false);
      setLogoutError("Votre session a expiré. Veuillez vous reconnecter.");
    });
    return () => {
      setAdminUnauthorizedHandler(null);
    };
  }, []);

  if (checking) {
    return (
      <div className="container-page flex min-h-svh items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-56" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <AdminLogin
        accessDenied={accessDenied}
        logoutError={logoutError}
        onAuthenticated={(identity) => {
          setUser(identity);
          setAccessDenied(false);
          setLogoutError("");
        }}
      />
    );
  }

  return (
    <AdminContext.Provider value={{ user, logout }}>
      <AdminWorkspace user={user} logout={logout} />
    </AdminContext.Provider>
  );
}

function AdminLogin({
  accessDenied,
  logoutError,
  onAuthenticated,
}: {
  accessDenied: boolean;
  logoutError: string;
  onAuthenticated: (user: AdminIdentity) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSubmitting(true);
    setError("");

    try {
      await adminRequest<{ user: AdminIdentity }>("/auth/login", {
        method: "POST",
        body: {
          email: formData.get("email"),
          password: formData.get("password"),
        },
      });
      const identity = await adminRequest<AdminIdentity>("/auth/me");
      if (!isAdminRole(identity.role)) {
        setError("Ce compte n’a pas les droits administrateur.");
        return;
      }

      onAuthenticated(identity);
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page flex min-h-svh items-center justify-center py-12">
      <Card className="w-full max-w-md shadow-card">
        <CardHeader className="gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck aria-hidden />
          </div>
          <CardTitle className="text-2xl">Administration Quoreich</CardTitle>
          <CardDescription>
            Connectez-vous avec un compte administrateur pour gérer la marketplace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {accessDenied && (
            <Alert variant="destructive" className="mb-5">
              <AlertTitle>Accès réservé</AlertTitle>
              <AlertDescription>
                La session précédente n’a pas les droits administrateur. Connectez-vous avec un
                compte administrateur.
              </AlertDescription>
            </Alert>
          )}
          {error && (
            <Alert variant="destructive" className="mb-5">
              <AlertTitle>Connexion impossible</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {logoutError && (
            <Alert variant="destructive" className="mb-5">
              <AlertTitle>Déconnexion incomplète</AlertTitle>
              <AlertDescription>{logoutError}</AlertDescription>
            </Alert>
          )}
          <form onSubmit={submit} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="admin-email">Adresse e-mail</Label>
              <Input id="admin-email" name="email" type="email" autoComplete="username" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="admin-password">Mot de passe</Label>
              <Input
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Vérification…" : "Se connecter"}
            </Button>
          </form>
          <Button asChild variant="ghost" className="mt-4 w-full">
            <Link to="/">
              <ArrowLeft data-icon="inline-start" />
              Retour au site
            </Link>
          </Button>
          {pathname !== "/admin" && (
            <p className="mt-3 text-center text-xs text-muted-foreground">
              La page demandée s’ouvrira après authentification.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AdminWorkspace({ user, logout }: { user: AdminIdentity; logout: () => void }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const links: {
    to:
      | "/admin"
      | "/admin/products"
      | "/admin/orders"
      | "/admin/users"
      | "/admin/solutions"
      | "/admin/trainings"
      | "/admin/contact"
      | "/admin/team"
      | "/admin/clients"
      | "/admin/settings";
    label: string;
    icon: LucideIcon;
    exact?: boolean;
  }[] = [
    { to: "/admin", label: "Vue d’ensemble", icon: LayoutDashboard, exact: true },
    { to: "/admin/products", label: "Produits", icon: Boxes },
    { to: "/admin/solutions", label: "Solutions", icon: Lightbulb },
    { to: "/admin/trainings", label: "Formations", icon: GraduationCap },
    { to: "/admin/orders", label: "Commandes", icon: ShoppingBag },
    { to: "/admin/contact", label: "Demandes de contact", icon: Mail },
    { to: "/admin/team", label: "Équipe", icon: IdCard },
    { to: "/admin/clients", label: "Clients", icon: Handshake },
    { to: "/admin/users", label: "Utilisateurs", icon: Users },
    { to: "/admin/settings", label: "Réglages du site", icon: Settings },
  ];

  return (
    <SidebarProvider>
      <Sidebar collapsible="offcanvas" variant="inset">
        <SidebarHeader className="px-4 py-4">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary font-display text-lg font-semibold text-primary-foreground">
              Q
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">QUOREICH</span>
              <span className="block text-xs text-muted-foreground">Back-office</span>
            </span>
          </Link>
        </SidebarHeader>
        <SidebarSeparator />
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Marketplace</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {links.map(({ to, label, icon: Icon, ...rest }) => (
                  <SidebarMenuItem key={to}>
                    <SidebarMenuButton
                      asChild
                      isActive={rest.exact ? pathname === to : pathname.startsWith(to)}
                      tooltip={label}
                    >
                      <Link to={to}>
                        <Icon />
                        <span>{label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="p-3">
          <div className="flex min-w-0 items-center gap-3 rounded-lg bg-sidebar-accent p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background text-primary">
              <Activity aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium">{user.email}</span>
              <span className="block text-xs text-muted-foreground">Administrateur</span>
            </span>
            <Button variant="ghost" size="icon" aria-label="Se déconnecter" onClick={logout}>
              <LogOut />
            </Button>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="min-w-0 bg-background">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur md:px-6">
          <SidebarTrigger aria-label="Afficher ou masquer la navigation" />
          <Separator orientation="vertical" className="h-5" />
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <PackageSearch className="size-4 text-primary" aria-hidden />
            <span className="truncate font-medium">Quoreich Marketplace</span>
          </div>
          <div className="ml-auto hidden text-xs text-muted-foreground sm:block">
            Espace sécurisé
          </div>
        </header>
        <div className="container-page w-full py-7 md:py-10">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
