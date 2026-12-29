import { createContext, useContext } from "react";

export type AdminIdentity = {
  id: number;
  email: string;
  role: "SUPER_ADMIN" | "ADMIN" | "CLIENT";
  isActive?: boolean;
  suspendedAt?: string | null;
};

export const isAdminRole = (role: AdminIdentity["role"]) =>
  role === "ADMIN" || role === "SUPER_ADMIN";

export type AdminSession = {
  user: AdminIdentity;
  logout: () => void;
};

export const AdminContext = createContext<AdminSession | null>(null);

export function useAdminSession() {
  const session = useContext(AdminContext);
  if (!session) {
    throw new Error("useAdminSession must be used within the admin workspace.");
  }
  return session;
}
