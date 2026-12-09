import type {
  SolicitudClub,
  SolicitudPendienteClub,
} from "../entities/solicitud";
import { apiGet, apiGetOptional, apiPatch, apiPost } from "./client";

export function fetchMiSolicitudPorClub(
  idClub: number,
): Promise<SolicitudClub | null> {
  return apiGetOptional<SolicitudClub>(`/solicitudes/club/${idClub}`);
}

export function crearSolicitudClub(idClub: number): Promise<SolicitudClub> {
  return apiPost<SolicitudClub>("/solicitudes", { idClub });
}

export function fetchSolicitudesPendientesPorClub(
  idClub: number,
): Promise<SolicitudPendienteClub[]> {
  return apiGet<SolicitudPendienteClub[]>(
    `/solicitudes/club/${idClub}/pendientes`,
  );
}

export function aceptarSolicitudClub(
  idSolicitud: number,
): Promise<SolicitudClub> {
  return apiPatch<SolicitudClub>(`/solicitudes/${idSolicitud}/aceptar`);
}

export function rechazarSolicitudClub(
  idSolicitud: number,
): Promise<SolicitudClub> {
  return apiPatch<SolicitudClub>(`/solicitudes/${idSolicitud}/rechazar`);
}
