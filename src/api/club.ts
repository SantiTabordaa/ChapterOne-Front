import { apiDelete, apiGet, apiPost, apiPut } from "./client";
import type { Club, ClubDetalleDTO, MiembroClub, PosteoClubResumen } from "../entities/club";
import type { Resena } from "../entities/resena";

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

export async function fetchClubById(id: number): Promise<ClubDetalleDTO> {
  return apiGet<ClubDetalleDTO>(`/clubes/${id}`);
}

export async function fetchResenasLibroMesClub(id: number): Promise<Resena[]> {
  return apiGet<Resena[]>(`/clubes/${id}/libro-mes/resenas`);
}

export async function crearPosteoClub(
  idClub: number,
  contenido: string,
): Promise<PosteoClubResumen> {
  return apiPost<PosteoClubResumen>(`/posteos`, { idClub, contenido });
}

export async function actualizarPosteoClub(
  idPosteo: number,
  contenido: string,
): Promise<PosteoClubResumen> {
  return apiPut<PosteoClubResumen>(`/posteos/${idPosteo}`, { contenido });
}

export async function eliminarPosteoClub(idPosteo: number): Promise<void> {
  return apiDelete(`/posteos/${idPosteo}`);
}

export async function eliminarMiembroClub(
  idClub: number,
  idUsuario: number,
): Promise<void> {
  return apiDelete(`/clubes/${idClub}/miembros/${idUsuario}`);
}

export async function fetchClubesListado(): Promise<ClubListado[]> {
  return apiGet<ClubListado[]>(`/clubes/listado`);
}

export async function fetchMiembrosClub(id: number): Promise<MiembroClub[]> {
  return apiGet<MiembroClub[]>(`/clubes/${id}/miembros`);
}
