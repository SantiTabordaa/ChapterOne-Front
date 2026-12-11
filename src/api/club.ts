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

export async function denunciarPosteoClub(
  idPosteo: number,
  motivo?: string,
): Promise<PosteoClubResumen> {
  return apiPost<PosteoClubResumen>(`/posteos/${idPosteo}/denunciar`, {
    motivo,
  });
}

export async function desestimarDenunciaPosteoClub(
  idPosteo: number,
): Promise<PosteoClubResumen> {
  return apiPut<PosteoClubResumen>(
    `/posteos/${idPosteo}/desestimar-denuncia`,
    {},
  );
}

export async function fetchPosteosDenunciados(
  idClub?: number,
): Promise<PosteoClubResumen[]> {
  return apiGet<PosteoClubResumen[]>(
    idClub != null
      ? `/posteos/denunciados?idClub=${idClub}`
      : "/posteos/denunciados",
  );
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

export interface ClubInputPayload {
  nombreClub: string;
  descripcion?: string | null;
  idGenero: number;
  esPrivado: boolean;
  idLibroMes?: number;
  mesAnio?: string;
}

export interface LibroMesInputPayload {
  idLibro: number;
  mesAnio?: string;
}

export async function crearClub(payload: ClubInputPayload): Promise<ClubDetalleDTO> {
  return apiPost<ClubDetalleDTO>(`/clubes`, payload);
}

export async function actualizarClub(
  idClub: number,
  payload: ClubInputPayload,
): Promise<ClubDetalleDTO> {
  return apiPut<ClubDetalleDTO>(`/clubes/${idClub}`, payload);
}

export async function establecerLibroMesClub(
  idClub: number,
  payload: LibroMesInputPayload,
): Promise<ClubDetalleDTO> {
  return apiPut<ClubDetalleDTO>(`/clubes/${idClub}/libro-mes`, payload);
}

export async function eliminarClub(idClub: number): Promise<void> {
  return apiDelete(`/clubes/${idClub}`);
}

export function getCurrentMesAnio(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

const MESES_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export function formatMesAnioNombre(mesAnio?: string | null): string | null {
  if (!mesAnio) return null;
  const match = /^(\d{4})-(\d{2})$/.exec(mesAnio.trim());
  if (!match) return mesAnio;
  const monthIdx = Number(match[2]) - 1;
  return MESES_ES[monthIdx] ?? mesAnio;
}

export async function fetchMiembrosClub(id: number): Promise<MiembroClub[]> {
  return apiGet<MiembroClub[]>(`/clubes/${id}/miembros`);
}
