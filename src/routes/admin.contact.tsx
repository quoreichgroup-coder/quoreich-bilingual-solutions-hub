import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Mail, RefreshCw, Search } from "lucide-react";
import { useAdminSession } from "@/components/admin/admin-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { adminRequest, getAdminApiError } from "@/lib/admin-api";

export const Route = createFileRoute("/admin/contact")({
  component: AdminContactPage,
});

type ContactInquiry = {
  id: number;
  fullName: string;
  company: string;
  email: string;
  phone: string | null;
  country: string;
  inquiryType: "GENERAL" | "DEMO" | "QUOTE" | "PARTNERSHIP";
  topic: string | null;
  message: string;
  status: "NEW" | "IN_PROGRESS" | "RESOLVED" | "SPAM";
  notificationStatus: "PENDING" | "SENT" | "FAILED";
  createdAt: string;
};

const inquiryTypeLabels: Record<ContactInquiry["inquiryType"], string> = {
  GENERAL: "Demande générale",
  DEMO: "Demande de démo",
  QUOTE: "Demande de devis",
  PARTNERSHIP: "Partenariat",
};

const inquiryStatuses: { value: ContactInquiry["status"]; label: string }[] = [
  { value: "NEW", label: "Nouvelle" },
  { value: "IN_PROGRESS", label: "En cours" },
  { value: "RESOLVED", label: "Résolue" },
  { value: "SPAM", label: "Indésirable" },
];

function AdminContactPage() {
  useAdminSession();
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<number | null>(null);
  const [retrying, setRetrying] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ContactInquiry["status"]>("ALL");

  const filteredInquiries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return inquiries.filter((inquiry) => {
      if (statusFilter !== "ALL" && inquiry.status !== statusFilter) return false;
      if (!query) return true;
      const haystack = [
        inquiry.fullName,
        inquiry.company,
        inquiry.email,
        inquiry.country,
        inquiry.topic,
        inquiry.message,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [inquiries, search, statusFilter]);

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setInquiries(await adminRequest<ContactInquiry[]>("/contact"));
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries]);

  async function updateStatus(id: number, status: ContactInquiry["status"]) {
    setUpdating(id);
    setError("");
    try {
      await adminRequest(`/contact/${id}/status`, { method: "PATCH", body: { status } });
      setInquiries((current) =>
        current.map((inquiry) => (inquiry.id === id ? { ...inquiry, status } : inquiry)),
      );
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setUpdating(null);
    }
  }

  async function retryNotification(id: number) {
    setRetrying(id);
    setError("");
    try {
      const result = await adminRequest<{
        notificationStatus: ContactInquiry["notificationStatus"];
      }>(`/contact/${id}/notify`, { method: "POST" });
      setInquiries((current) =>
        current.map((inquiry) =>
          inquiry.id === id
            ? { ...inquiry, notificationStatus: result.notificationStatus }
            : inquiry,
        ),
      );
    } catch (requestError) {
      setError(getAdminApiError(requestError));
    } finally {
      setRetrying(null);
    }
  }

  return (
    <section className="grid gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">SITE · CONTACT</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Demandes de contact
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Les 100 demandes les plus récentes, avec état de traitement et notification e-mail.
          </p>
        </div>
        <Button variant="outline" onClick={() => void loadInquiries()} disabled={loading}>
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

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher (nom, société, e-mail)…"
            aria-label="Rechercher une demande de contact"
            className="w-64 pl-8"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(value) => setStatusFilter(value as "ALL" | ContactInquiry["status"])}
        >
          <SelectTrigger aria-label="Filtrer par statut" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="ALL">Tous les statuts</SelectItem>
              {inquiryStatuses.map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  {status.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="grid gap-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : filteredInquiries.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail aria-hidden />
              Aucune demande
            </CardTitle>
            <CardDescription>
              {inquiries.length === 0
                ? "Les messages envoyés depuis le site apparaîtront ici."
                : "Aucune demande ne correspond à vos filtres."}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredInquiries.map((inquiry) => (
            <Card key={inquiry.id}>
              <CardHeader className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                  <CardTitle>{inquiry.fullName}</CardTitle>
                  <CardDescription className="mt-1">
                    <a className="text-primary hover:underline" href={`mailto:${inquiry.email}`}>
                      {inquiry.email}
                    </a>
                    {" · "}
                    {inquiry.company} · {inquiry.country}
                    {inquiry.phone ? ` · ${inquiry.phone}` : ""}
                  </CardDescription>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {inquiryTypeLabels[inquiry.inquiryType]}
                    {inquiry.topic ? ` · ${inquiry.topic}` : ""}
                    {" · "}
                    {new Intl.DateTimeFormat("fr-FR", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(inquiry.createdAt))}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={inquiry.notificationStatus === "SENT" ? "outline" : "destructive"}
                  >
                    {inquiry.notificationStatus === "SENT"
                      ? "E-mail envoyé"
                      : inquiry.notificationStatus === "PENDING"
                        ? "E-mail en attente"
                        : "Échec e-mail"}
                  </Badge>
                  <Select
                    value={inquiry.status}
                    onValueChange={(value) =>
                      void updateStatus(inquiry.id, value as ContactInquiry["status"])
                    }
                    disabled={updating === inquiry.id}
                  >
                    <SelectTrigger
                      aria-label={`Statut de la demande ${inquiry.id}`}
                      className="w-36"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {inquiryStatuses.map((status) => (
                          <SelectItem key={status.value} value={status.value}>
                            {status.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {inquiry.notificationStatus !== "SENT" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void retryNotification(inquiry.id)}
                      disabled={retrying === inquiry.id}
                    >
                      {retrying === inquiry.id ? "Envoi…" : "Renvoyer l’e-mail"}
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{inquiry.message}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
