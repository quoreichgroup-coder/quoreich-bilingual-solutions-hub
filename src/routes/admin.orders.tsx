import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Eye, RefreshCw, Search, ShoppingBag } from "lucide-react";
import { useAdminSession } from "@/components/admin/admin-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
  Empty,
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
import { formatMoney, type Currency } from "@/lib/money";

export const Route = createFileRoute("/admin/orders")({
  component: AdminOrdersPage,
});

type Order = {
  id: number;
  userId: number;
  total: number | string;
  currency: Currency;
  status: "PENDING" | "PAID" | "CANCELLED" | "SHIPPED";
  paymentMethod?: string;
  createdAt: string;
  shippingName?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  postalCode?: string | null;
  user?: { email: string };
  items: { id: number; quantity: number; price: string | number; product: { name: string } }[];
};

const statuses: { value: Order["status"]; label: string }[] = [
  { value: "PENDING", label: "En attente" },
  { value: "PAID", label: "Payée" },
  { value: "SHIPPED", label: "Expédiée" },
  { value: "CANCELLED", label: "Annulée" },
];

function AdminOrdersPage() {
  useAdminSession();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | Order["status"]>("ALL");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "ALL" && order.status !== statusFilter) return false;
      if (!query) return true;
      const haystack = [
        String(order.id),
        order.shippingName,
        order.user?.email,
        order.phone,
        order.city,
        ...order.items.map((item) => item.product.name),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [orders, search, statusFilter]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setOrders(await adminRequest<Order[]>("/orders"));
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const updateStatus = async (id: number, status: Order["status"]) => {
    setUpdating(id);
    setError("");
    try {
      await adminRequest(`/orders/${id}`, { method: "PATCH", body: { status } });
      setOrders((current) =>
        current.map((order) => (order.id === id ? { ...order, status } : order)),
      );
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setUpdating(null);
    }
  };

  return (
    <section className="grid gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">MARKETPLACE · SUIVI</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Commandes
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Consultez les achats et mettez à jour leur état de traitement.
          </p>
        </div>
        <Button variant="outline" onClick={() => void loadOrders()} disabled={loading}>
          <RefreshCw data-icon="inline-start" />
          Actualiser
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Opération impossible</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag aria-hidden />
                Toutes les commandes
              </CardTitle>
              <CardDescription>
                {loading
                  ? "Chargement…"
                  : `${filteredOrders.length} sur ${orders.length} commande${orders.length === 1 ? "" : "s"}`}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Rechercher (#id, client, produit)…"
                  aria-label="Rechercher une commande"
                  className="w-60 pl-8"
                />
              </div>
              <Select
                value={statusFilter}
                onValueChange={(value) => setStatusFilter(value as "ALL" | Order["status"])}
              >
                <SelectTrigger aria-label="Filtrer par statut" className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="ALL">Tous les statuts</SelectItem>
                    {statuses.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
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
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : filteredOrders.length === 0 ? (
            <Empty className="min-h-52 border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ShoppingBag aria-hidden />
                </EmptyMedia>
                <EmptyTitle>Aucune commande</EmptyTitle>
                <EmptyDescription>
                  {orders.length === 0
                    ? "Les commandes de vos clients apparaîtront ici."
                    : "Aucune commande ne correspond à vos filtres."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Commande</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Articles</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Détails</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">#{order.id}</TableCell>
                    <TableCell>
                      <div>
                        {order.shippingName || order.user?.email || `Client #${order.userId}`}
                      </div>
                      {order.phone && (
                        <div className="text-xs text-muted-foreground">{order.phone}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div>
                        {order.items.reduce((sum, item) => sum + item.quantity, 0)} article(s)
                      </div>
                      <div className="max-w-48 truncate text-xs text-muted-foreground">
                        {order.items.map((item) => item.product.name).join(", ")}
                      </div>
                    </TableCell>
                    <TableCell>
                      {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(
                        new Date(order.createdAt),
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatMoney(order.total, order.currency)}
                    </TableCell>
                    <TableCell>
                      <div className="grid gap-2">
                        <Badge
                          variant={
                            order.status === "PENDING"
                              ? "secondary"
                              : order.status === "CANCELLED"
                                ? "destructive"
                                : "outline"
                          }
                        >
                          {statuses.find((status) => status.value === order.status)?.label}
                        </Badge>
                        <Select
                          value={order.status}
                          onValueChange={(value) =>
                            void updateStatus(order.id, value as Order["status"])
                          }
                          disabled={updating === order.id}
                        >
                          <SelectTrigger
                            aria-label={`Statut de la commande ${order.id}`}
                            className="min-w-36"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {statuses.map((status) => (
                                <SelectItem key={status.value} value={status.value}>
                                  {status.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => setSelectedOrder(order)}>
                        <Eye data-icon="inline-start" />
                        Voir
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={selectedOrder !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedOrder(null);
        }}
      >
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Commande #{selectedOrder?.id}</DialogTitle>
            <DialogDescription>
              {selectedOrder
                ? new Intl.DateTimeFormat("fr-FR", {
                    dateStyle: "long",
                    timeStyle: "short",
                  }).format(new Date(selectedOrder.createdAt))
                : ""}
            </DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <div className="grid gap-5 text-sm">
              <div className="grid gap-2 rounded-lg border p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Client</p>
                  <p className="font-medium">
                    {selectedOrder.shippingName ||
                      selectedOrder.user?.email ||
                      `Client #${selectedOrder.userId}`}
                  </p>
                  {selectedOrder.user?.email && (
                    <p className="text-xs text-muted-foreground">{selectedOrder.user.email}</p>
                  )}
                  {selectedOrder.phone && (
                    <p className="text-xs text-muted-foreground">{selectedOrder.phone}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Livraison & Paiement</p>
                  <p>
                    {[selectedOrder.address, selectedOrder.postalCode, selectedOrder.city]
                      .filter(Boolean)
                      .join(", ") || "Adresse non renseignée"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Paiement : {selectedOrder.paymentMethod ?? "COD"}
                  </p>
                </div>
              </div>
              <div className="grid gap-2">
                <p className="font-medium">Articles ({selectedOrder.items.length})</p>
                <div className="divide-y rounded-lg border">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-4 p-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{item.product.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.quantity} × {formatMoney(item.price, selectedOrder.currency)}
                        </p>
                      </div>
                      <p className="shrink-0 font-medium">
                        {formatMoney(Number(item.price) * item.quantity, selectedOrder.currency)}
                      </p>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-muted/40 p-3 font-semibold">
                    <span>Total</span>
                    <span>{formatMoney(selectedOrder.total, selectedOrder.currency)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
