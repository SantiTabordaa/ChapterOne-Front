import { apiGet } from "./client";
import type { Club, MiembroClub } from "../entities/club";

export interface ClubListado {
  id_club: number;
  nombre_club: string;
  descripcion?: string | null;
  genero?: string | null;
  cantidad_integrantes: number;
  es_privado: boolean;
}

export async function fetchClubes(): Promise<Club[]> {
  return apiGet<Club[]>(`/clubes`);
}

export async function fetchClubById(id: number): Promise<Club> {
  return apiGet<Club>(`/clubes/${id}`);
}

export async function fetchClubesListado(): Promise<ClubListado[]> {
  return apiGet<ClubListado[]>(`/clubes/listado`);
}

export async function fetchMiembrosClub(id: number): Promise<MiembroClub[]> {
  return apiGet<MiembroClub[]>(`/clubes/${id}/miembros`);
}
