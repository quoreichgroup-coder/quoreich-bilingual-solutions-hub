export class AdminApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

type AdminRequestOptions = {
  method?: string;
  body?: unknown;
};

let unauthorizedHandler: (() => void) | null = null;

export function setAdminUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function notifyIfSessionExpired(path: string, status: number): void {
  if (status === 401 && path !== "/auth/login" && path !== "/auth/me") {
    unauthorizedHandler?.();
  }
}

const configuredApiUrl = import.meta.env["VITE_API_URL"];
if (import.meta.env.PROD && !configuredApiUrl) {
  throw new Error("VITE_API_URL must be set to the deployed API base URL before building.");
}

const localHosts = ["localhost", "127.0.0.1", "::1"];

export function resolveAdminApiBase(
  configuredUrl: string | undefined,
  pageHostname?: string,
): string {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(configuredUrl || "http://localhost:3000/api/v1");
  } catch {
    throw new Error("VITE_API_URL must be a valid absolute URL.");
  }
  if (
    pageHostname &&
    localHosts.includes(pageHostname) &&
    localHosts.includes(parsedUrl.hostname)
  ) {
    parsedUrl.hostname = pageHostname;
  }
  return parsedUrl.toString().replace(/\/$/, "");
}

const pageHostname = typeof window === "undefined" ? undefined : window.location.hostname;
const apiBase = resolveAdminApiBase(configuredApiUrl, pageHostname);
let parsedApiUrl: URL;
try {
  parsedApiUrl = new URL(apiBase);
} catch {
  throw new Error("VITE_API_URL must be a valid absolute URL.");
}
if (!["http:", "https:"].includes(parsedApiUrl.protocol)) {
  throw new Error("VITE_API_URL must use HTTP or HTTPS.");
}
if (
  import.meta.env.PROD &&
  (parsedApiUrl.protocol !== "https:" ||
    !["/api/v1", "/api/v1/"].includes(parsedApiUrl.pathname) ||
    ["localhost", "127.0.0.1", "::1", "0.0.0.0"].includes(parsedApiUrl.hostname))
) {
  throw new Error("VITE_API_URL must use a public HTTPS URL ending in /api/v1 in production.");
}

export async function adminRequest<T>(path: string, options: AdminRequestOptions = {}): Promise<T> {
  const headers = new Headers({
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  });
  let body: BodyInit | undefined;

  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }

  const request: RequestInit = {
    method: options.method ?? "GET",
    headers,
    credentials: "include",
  };
  if (body !== undefined) request.body = body;
  const response = await fetch(`${apiBase}${path}`, request);
  const responseBody = await response.text();
  let data: unknown;

  try {
    data = responseBody ? JSON.parse(responseBody) : undefined;
  } catch {
    data = responseBody;
  }

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "message" in data
        ? (data as { message: unknown }).message
        : undefined;
    const detail = Array.isArray(message)
      ? message.join(", ")
      : typeof message === "string"
        ? message
        : response.statusText || "La requête a échoué.";
    notifyIfSessionExpired(path, response.status);
    throw new AdminApiError(detail, response.status);
  }

  return data as T;
}

export function adminUpload<T>(
  path: string,
  formData: FormData,
  onProgress: (progress: number) => void,
  method = "POST",
): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(method, `${apiBase}${path}`);
    request.withCredentials = true;
    request.setRequestHeader("Accept", "application/json");
    request.setRequestHeader("X-Requested-With", "XMLHttpRequest");
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    });
    request.addEventListener("error", () => {
      reject(new AdminApiError("Impossible de joindre le serveur.", 0));
    });
    request.addEventListener("abort", () => {
      reject(new AdminApiError("Le téléversement a été interrompu.", 0));
    });
    request.addEventListener("load", () => {
      let data: unknown;
      try {
        data = request.responseText ? JSON.parse(request.responseText) : undefined;
      } catch {
        data = request.responseText;
      }

      if (request.status < 200 || request.status >= 300) {
        const message =
          typeof data === "object" && data !== null && "message" in data
            ? (data as { message: unknown }).message
            : undefined;
        const detail = Array.isArray(message)
          ? message.join(", ")
          : typeof message === "string"
            ? message
            : request.statusText || "Le téléversement a échoué.";
        notifyIfSessionExpired(path, request.status);
        reject(new AdminApiError(detail, request.status));
        return;
      }

      resolve(data as T);
    });
    request.send(formData);
  });
}

export function getAdminApiError(error: unknown): string {
  if (error instanceof AdminApiError) {
    if (error.message === "Invalid credentials") {
      return "Adresse e-mail ou mot de passe incorrect.";
    }
    if (error.status === 429) {
      return "Trop de tentatives. Patientez quelques minutes avant de réessayer.";
    }
    if (error.message === "The super administrator account is protected") {
      return "Le compte super administrateur est protégé.";
    }
    if (error.message === "Only the super administrator can manage administrators") {
      return "Seul le super administrateur peut gérer les administrateurs.";
    }
    if (error.message === "Unauthorized") {
      return "Session non reconnue. Rechargez la page et reconnectez-vous.";
    }
  }
  return error instanceof Error ? error.message : "Une erreur inattendue est survenue.";
}
