export type Currency = "XOF" | "USD";

export function formatMoney(amount: number | string, currency: Currency): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(Number(amount));
}
