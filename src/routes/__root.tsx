import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { fetchSiteContent, useSiteContent } from "@/lib/site-content";
import { WhatsappButton } from "@/components/site/whatsapp-button";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { useLang, useLangStore } from "@/lib/i18n";
import { useThemeStore } from "@/lib/theme";

function NotFoundComponent() {
  const lang = useLang();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">
          {lang === "fr" ? "Page introuvable" : "Page not found"}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {lang === "fr"
            ? "La page demandée n'existe pas ou a été déplacée."
            : "The page you're looking for doesn't exist or has been moved."}
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {lang === "fr" ? "Retour à l'accueil" : "Go home"}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const lang = useLang();
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {lang === "fr" ? "Cette page ne s'est pas chargée" : "This page didn't load"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {lang === "fr"
            ? "Une erreur est survenue. Vous pouvez réessayer ou revenir à l'accueil."
            : "Something went wrong on our end. You can try refreshing or head back home."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {lang === "fr" ? "Réessayer" : "Try again"}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {lang === "fr" ? "Retour à l'accueil" : "Go home"}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: () => fetchSiteContent(),
  staleTime: 60_000,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "QUOREICH GROUP — Intelligence Beyond Boundaries" },
      {
        name: "description",
        content: "Enterprise software and technology services from Burkina Faso.",
      },
      { name: "author", content: "QUOREICH GROUP SARL" },
      { property: "og:site_name", content: "QUOREICH GROUP" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "index,follow" },
      { property: "og:image", content: "https://www.quoreichgroup.bf/quoreich-logo.png" },
      { property: "og:image:alt", content: "QUOREICH GROUP — Intelligence Beyond Boundaries" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Playfair+Display:wght@500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const THEME_INIT_SCRIPT = `(function(){try{if(location.pathname.startsWith('/admin'))return;var raw=localStorage.getItem('quoreich-theme');if(!raw)return;var parsed=JSON.parse(raw);if(parsed&&parsed.state&&parsed.state.theme==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { settings } = useSiteContent();
  const theme = useThemeStore((state) => state.theme);
  const isAdminRoute = useRouterState({
    select: (state) => state.location.pathname.startsWith("/admin"),
  });

  useEffect(() => {
    void useThemeStore.persist.rehydrate();
    void useLangStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    const isDark = !isAdminRoute && theme === "dark";
    document.documentElement.classList.toggle("dark", isDark);
  }, [isAdminRoute, theme]);

  return (
    <QueryClientProvider client={queryClient}>
      {!isAdminRoute && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "QUOREICH GROUP SARL",
              url: "https://www.quoreichgroup.bf",
              logo: "https://www.quoreichgroup.bf/quoreich-logo.png",
              description:
                "Société technologique burkinabè spécialisée dans les logiciels d'entreprise et les services numériques.",
              address: {
                "@type": "PostalAddress",
                addressCountry: "BF",
              },
              email: settings.email,
              telephone: settings.phones,
            }),
          }}
        />
      )}
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        {!isAdminRoute && <SiteHeader />}
        {isAdminRoute ? (
          <div className="flex-1">
            <Outlet />
          </div>
        ) : (
          <main id="main-content" className="flex-1">
            <Outlet />
          </main>
        )}
        {!isAdminRoute && <SiteFooter />}
        {!isAdminRoute && <WhatsappButton />}
      </div>
    </QueryClientProvider>
  );
}
