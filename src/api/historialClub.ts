import { apiGet } from "./client";
import type { HistorialClubDTO } from "../entities/historialClub";

export async function fetchHistorialPorClub(
  idClub: number,
): Promise<HistorialClubDTO[]> {
  return apiGet<HistorialClubDTO[]>(`/historiales/club/${idClub}`);
}
