import { apiDelete, apiGet, apiPost, apiPut } from "./client";
import type {
  HistorialClubDTO,
  HistorialClubInput,
} from "../entities/historialClub";

export async function fetchHistorialPorClub(
  idClub: number,
): Promise<HistorialClubDTO[]> {
  return apiGet<HistorialClubDTO[]>(`/historiales/club/${idClub}`);
}

export async function crearHistorialClub(
  payload: HistorialClubInput,
): Promise<HistorialClubDTO> {
  return apiPost<HistorialClubDTO>("/historiales", payload);
}

export async function actualizarHistorialClub(
  idHistorial: number,
  payload: HistorialClubInput,
): Promise<HistorialClubDTO> {
  return apiPut<HistorialClubDTO>(`/historiales/${idHistorial}`, payload);
}

export async function eliminarHistorialClub(idHistorial: number): Promise<void> {
  await apiDelete(`/historiales/${idHistorial}`);
}
