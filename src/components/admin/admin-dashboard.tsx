import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Boxes,
  Clock3,
  GraduationCap,
  Lightbulb,
  Mail,
  PackageCheck,
  ShoppingBag,
} from "lucide-react";
import { useAdminSession } from "@/components/admin/admin-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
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
import { formatMoney, type Currency } from "@/lib/money";

type AdminProduct = {
  id: number;
  name: string;
  price: string | number;
  stock: number;
};

type AdminOrder = {
  id: number;
  total: string | number;
  currency: Currency;
  status: "PENDING" | "PAID" | "CANCELLED" | "SHIPPED";
  createdAt: string;
  user?: { email: string };
};

type AdminInquirySummary = {
  id: number;
  status: "NEW" | "IN_PROGRESS" | "RESOLVED" | "SPAM";
  notificationStatus: "PENDING" | "SENT" | "FAILED";
};

type AdminSolutionSummary = {
  id: number;
  published: boolean;
};

type AdminTrainingSummary = {
  id: number;
  published: boolean;
};

const statusLabel: Record<AdminOrder["status"], string> = {
  PENDING: "En attente",
  PAID: "Payée",
  CANCELLED: "Annulée",
  SHIPPED: "Expédiée",
};

export function AdminDashboard() {
  useAdminSession();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [inquiries, setInquiries] = useState<AdminInquirySummary[]>([]);
  const [solutions, setSolutions] = useState<AdminSolutionSummary[]>([]);
  const [trainings, setTrainings] = useState<AdminTrainingSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      adminRequest<AdminProduct[]>("/products"),
      adminRequest<AdminOrder[]>("/orders"),
      adminRequest<AdminInquirySummary[]>("/contact"),
      adminRequest<AdminSolutionSummary[]>("/admin/solutions"),
      adminRequest<AdminTrainingSummary[]>("/admin/trainings"),
    ])
      .then(([nextProducts, nextOrders, nextInquiries, nextSolutions, nextTrainings]) => {
        if (!active) return;
        setProducts(nextProducts);
        setOrders(nextOrders);
        setInquiries(nextInquiries);
        setSolutions(nextSolutions);
        setTrainings(nextTrainings);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getAdminApiError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const pendingOrders = orders.filter((order) => order.status === "PENDING");
  const lowStock = products.filter((product) => product.stock > 0 && product.stock <= 5);
  const newInquiries = inquiries.filter((inquiry) => inquiry.status === "NEW");
  const failedEmails = inquiries.filter((inquiry) => inquiry.notificationStatus === "FAILED");
  const publishedSolutions = solutions.filter((solution) => solution.published);
  const publishedTrainings = trainings.filter((training) => training.published);

  return (
    <section className="grid gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">QUOREICH · ADMINISTRATION</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Vue d’ensemble
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Les indicateurs clés de votre boutique, de vos solutions et de vos demandes de contact.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/">
            Voir le site
            <ArrowRight data-icon="inline-end" />
          </Link>
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Chargement impossible</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          title="Produits"
          value={products.length}
          description="Références dans la boutique"
          icon={Boxes}
          loading={loading}
        />
        <MetricCard
          title="Commandes"
          value={orders.length}
          description="Commandes enregistrées"
          icon={ShoppingBag}
          loading={loading}
        />
        <MetricCard
          title="À traiter"
          value={pendingOrders.length}
          description="Commandes en attente"
          icon={Clock3}
          loading={loading}
        />
        <MetricCard
          title="Stock bas"
          value={lowStock.length}
          description="Produits avec 5 unités ou moins"
          icon={PackageCheck}
          loading={loading}
        />
        <MetricCard
          title="Demandes de contact"
          value={newInquiries.length}
          description={
            failedEmails.length > 0
              ? `${inquiries.length} au total · ${failedEmails.length} e-mail(s) en échec`
              : `${inquiries.length} demande(s) enregistrée(s)`
          }
          icon={Mail}
          loading={loading}
        />
        <MetricCard
          title="Solutions publiées"
          value={publishedSolutions.length}
          description={`${solutions.length} fiche(s) au total dans la vitrine`}
          icon={Lightbulb}
          loading={loading}
        />
        <MetricCard
          title="Formations publiées"
          value={publishedTrainings.length}
          description={`${trainings.length} formation(s) au catalogue`}
          icon={GraduationCap}
          loading={loading}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="grid gap-1">
            <CardTitle>Commandes récentes</CardTitle>
            <CardDescription>Suivez les dernières commandes clients.</CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/admin/orders">
              Toutes les commandes
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="grid gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : orders.length === 0 ? (
            <Empty className="min-h-40 border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ShoppingBag aria-hidden />
                </EmptyMedia>
                <EmptyTitle>Aucune commande</EmptyTitle>
                <EmptyDescription>Les commandes récentes apparaîtront ici.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Commande</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.slice(0, 5).map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">#{order.id}</TableCell>
                    <TableCell>{order.user?.email ?? "Client"}</TableCell>
                    <TableCell>
                      <Badge variant={order.status === "PENDING" ? "secondary" : "outline"}>
                        {statusLabel[order.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatMoney(order.total, order.currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  loading,
}: {
  title: string;
  value: number;
  description: string;
  icon: typeof Boxes;
  loading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
        <div className="grid gap-1">
          <CardDescription>{title}</CardDescription>
          {loading ? (
            <Skeleton className="h-8 w-14" />
          ) : (
            <CardTitle className="text-3xl">{value}</CardTitle>
          )}
        </div>
        <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon aria-hidden />
        </span>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">{description}</CardContent>
    </Card>
  );
}
