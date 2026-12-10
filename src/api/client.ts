const BACKEND_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";
const API_BASE = `${BACKEND_BASE}/api`;
const SESSION_KEYS = ["token", "urlFotoPerfil", "username", "uid", "rol"] as const;
export const SESSION_UPDATED_EVENT = "chapterone:session-updated";

function notifySessionUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SESSION_UPDATED_EVENT));
  }
}

export function clearSession() {
  for (const key of SESSION_KEYS) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
  notifySessionUpdated();
}

function getActiveSessionStorage(): Storage | null {
  if (localStorage.getItem("token")) return localStorage;
  if (sessionStorage.getItem("token")) return sessionStorage;
  return null;
}

function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return false;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(window.atob(base64));
    if (typeof payload.exp === "number") {
      return payload.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return false;
  }
}

export function getAuthToken(): string | null {
  const token =
    localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) return null;
  if (isTokenExpired(token)) {
    clearSession();
    return null;
  }
  return token;
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(window.atob(base64));
  } catch {
    return null;
  }
}

export function getCurrentUserId(): number | null {
  const token = getAuthToken();
  if (!token) return null;
  const payload = decodeJwtPayload(token);
  if (payload && typeof payload.uid === "number") {
    return payload.uid;
  }
  const storedUid =
    localStorage.getItem("uid") || sessionStorage.getItem("uid");
  if (storedUid) {
    const parsed = Number(storedUid);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function getCurrentUsername(): string | null {
  const token = getAuthToken();
  if (!token) return null;
  const storage = getActiveSessionStorage();
  const stored = storage?.getItem("username");
  if (stored && stored.trim() !== "") return stored;
  const payload = decodeJwtPayload(token);
  return typeof payload?.sub === "string" && payload.sub.trim() !== ""
    ? payload.sub
    : null;
}

export function getCurrentProfilePhoto(): string | null {
  const token = getAuthToken();
  if (!token) return null;
  const storage = getActiveSessionStorage();
  const stored = storage?.getItem("urlFotoPerfil");
  if (stored !== null && stored !== undefined) {
    return stored && stored !== "noPhotoSelected" ? stored : null;
  }
  const payload = decodeJwtPayload(token);
  const fromToken =
    typeof payload?.urlFotoPerfil === "string" ? payload.urlFotoPerfil : null;
  return fromToken && fromToken !== "noPhotoSelected" ? fromToken : null;
}

export function syncCurrentUserSession(updates: {
  username?: string | null;
  urlFotoPerfil?: string | null;
  rol?: string | null;
}) {
  const storage = getActiveSessionStorage();
  if (!storage) return;
  if (updates.username !== undefined) {
    storage.setItem("username", updates.username ?? "");
  }
  if (updates.urlFotoPerfil !== undefined) {
    const foto =
      updates.urlFotoPerfil && updates.urlFotoPerfil !== "noPhotoSelected"
        ? updates.urlFotoPerfil
        : "";
    storage.setItem("urlFotoPerfil", foto);
  }
  if (updates.rol !== undefined && updates.rol) {
    storage.setItem("rol", updates.rol);
  }
  notifySessionUpdated();
}

export function isCurrentUserAdmin(): boolean {
  const token = getAuthToken();
  if (!token) return false;
  const payload = decodeJwtPayload(token);
  const storage = getActiveSessionStorage();
  const storedRol = storage?.getItem("rol");
  const rawRol =
    (typeof payload?.rol === "string" && payload.rol.trim() !== ""
      ? payload.rol
      : null) ||
    (storedRol && storedRol.trim() !== "" ? storedRol : null) ||
    "";
  const normalized = rawRol.trim().toLowerCase();
  return normalized === "admin" || normalized === "role_admin";
}

const AUTH_PUBLIC_PATHS = [
  "/login",
  "/register",
  "/password-recovery",
  "/reset-password",
];

function handleUnauthorizedSession() {
  clearSession();
  if (typeof window !== "undefined") {
    const currentPath = window.location.pathname;
    const isOnAuthPage = AUTH_PUBLIC_PATHS.some((p) =>
      currentPath.startsWith(p),
    );
    if (!isOnAuthPage) {
      window.location.assign("/login");
    }
  }
}

function buildHeaders(extraHeaders?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    ...extraHeaders,
  };
  const token = getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function safeFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch {
    throw new Error(
      "No se pudo conectar con el servidor. Verificá tu conexión e intentá nuevamente.",
    );
  }
}

async function parseApiError(
  response: Response,
  fallback: string,
  hadAuthHeader = false,
): Promise<ApiError> {
  if (response.status === 401 && hadAuthHeader) {
    handleUnauthorizedSession();
  }
  try {
    const data = (await response.json()) as {
      message?: unknown;
      error?: unknown;
    };
    if (typeof data?.message === "string" && data.message.trim() !== "") {
      return new ApiError(data.message, response.status);
    }
    if (typeof data?.error === "string" && data.error.trim() !== "") {
      return new ApiError(data.error, response.status);
    }
  } catch {
    // El cuerpo no es JSON válido; se usa el mensaje de respaldo
  }
  if (response.status === 401) {
    return new ApiError(
      "Tu sesión expiró. Iniciá sesión nuevamente.",
      response.status,
    );
  }
  return new ApiError(fallback, response.status);
}

export async function apiGet<T>(path: string): Promise<T> {
  const headers = buildHeaders();
  const response = await safeFetch(`${API_BASE}${path}`, { headers });
  if (!response.ok) {
    throw await parseApiError(
      response,
      `HTTP ${response.status} al pedir ${path}`,
      Boolean(headers["Authorization"]),
    );
  }
  return (await response.json()) as T;
}

export async function apiGetOptional<T>(path: string): Promise<T | null> {
  const headers = buildHeaders();
  const response = await safeFetch(`${API_BASE}${path}`, { headers });
  if (response.status === 204 || response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw await parseApiError(
      response,
      `HTTP ${response.status} al pedir ${path}`,
      Boolean(headers["Authorization"]),
    );
  }
  return (await response.json()) as T;
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const headers = buildHeaders({ "Content-Type": "application/json" });
  const response = await safeFetch(`${API_BASE}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw await parseApiError(
      response,
      `HTTP ${response.status} al enviar ${path}`,
      Boolean(headers["Authorization"]),
    );
  }
  return (await response.json()) as T;
}

export async function apiPostFormData<T>(
  path: string,
  formData: FormData,
): Promise<T> {
  const headers = buildHeaders();
  const response = await safeFetch(`${API_BASE}${path}`, {
    method: "POST",
    headers,
    body: formData,
  });
  if (!response.ok) {
    throw await parseApiError(
      response,
      `HTTP ${response.status} al subir archivo en ${path}`,
      Boolean(headers["Authorization"]),
    );
  }
  return (await response.json()) as T;
}

export async function apiPut<T>(path: string, body: unknown): Promise<T> {
  const headers = buildHeaders({ "Content-Type": "application/json" });
  const response = await safeFetch(`${API_BASE}${path}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw await parseApiError(
      response,
      `HTTP ${response.status} al actualizar ${path}`,
      Boolean(headers["Authorization"]),
    );
  }
  return (await response.json()) as T;
}

export async function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  const hasBody = body !== undefined;
  const headers = buildHeaders(
    hasBody ? { "Content-Type": "application/json" } : undefined,
  );
  const response = await safeFetch(`${API_BASE}${path}`, {
    method: "PATCH",
    headers,
    body: hasBody ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    throw await parseApiError(
      response,
      `HTTP ${response.status} al actualizar ${path}`,
      Boolean(headers["Authorization"]),
    );
  }
  return (await response.json()) as T;
}

export async function apiDelete(path: string): Promise<void> {
  const headers = buildHeaders();
  const response = await safeFetch(`${API_BASE}${path}`, {
    method: "DELETE",
    headers,
  });
  if (!response.ok) {
    throw await parseApiError(
      response,
      `HTTP ${response.status} al eliminar ${path}`,
      Boolean(headers["Authorization"]),
    );
  }
}

export function assetUrl(path?: string | null): string | undefined {
  if (
    !path ||
    path === "noPhotoSelected" ||
    /^https?:\/\/example\.com\//i.test(path)
  ) {
    return undefined;
  }
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  // Normalize backslashes to forward slashes and ensure leading slash
  let p = path.replace(/\\\\/g, "/").replace(/\\/g, "/");
  if (!p.startsWith("/")) p = "/" + p;
  // Collapse duplicate slashes
  p = p.replace(/\/\/+/, "/");
  return `${BACKEND_BASE}${p}`;
}
