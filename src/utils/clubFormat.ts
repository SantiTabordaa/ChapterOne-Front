import type { PerfilUsuarioClub } from "../entities/club";

const FORMATO_FECHA_CLUB: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "short",
  year: "numeric",
};

function parsearFechaClub(fecha: string | number): Date | null {
  if (typeof fecha === "number") {
    const parsed = new Date(fecha);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const isoPrefix = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha.trim());
  if (isoPrefix) {
    const parsed = new Date(
      Number(isoPrefix[1]),
      Number(isoPrefix[2]) - 1,
      Number(isoPrefix[3]),
    );
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  const fallback = new Date(fecha);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function formatearFechaClub(fecha?: string | number | null): string {
  if (fecha == null || fecha === "") return "";
  const parsed = parsearFechaClub(fecha);
  if (parsed) {
    return parsed.toLocaleDateString("es-AR", FORMATO_FECHA_CLUB);
  }
  return typeof fecha === "string" ? fecha : "";
}

export function formatearNombreUsuario(
  persona: Pick<PerfilUsuarioClub, "nombre" | "apellido" | "username">,
): string {
  const completo = `${persona.nombre ?? ""} ${persona.apellido ?? ""}`.trim();
  return completo || `@${persona.username}`;
}

export function obtenerInicialUsuario(
  persona: Pick<PerfilUsuarioClub, "nombre" | "username">,
): string {
  return (persona.nombre?.trim() || persona.username || "?")
    .slice(0, 1)
    .toUpperCase();
}
