import type { SolicitudClub } from "../entities/solicitud";
import { apiGetOptional, apiPost } from "./client";

export function fetchMiSolicitudPorClub(
  idClub: number,
): Promise<SolicitudClub | null> {
  return apiGetOptional<SolicitudClub>(`/solicitudes/club/${idClub}`);
}

export function crearSolicitudClub(idClub: number): Promise<SolicitudClub> {
  return apiPost<SolicitudClub>("/solicitudes", { idClub });
}
