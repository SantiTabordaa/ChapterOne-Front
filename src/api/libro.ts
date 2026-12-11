import { Libro } from "../entities";
import {
  apiDelete,
  apiGet,
  apiPost,
  apiPostFormData,
  apiPut,
} from "./client";

export interface LibroFilters {
  generoId?: number | null;
  genero?: string | null;
  q?: string;
}

export interface LibroPayload {
  titulo: string;
  sinopsis?: string | null;
  nroTomo?: number | null;
  cantPag?: number | null;
  saga?: string | null;
  urlPortada?: string | null;
  autoresIds: number[];
  generosIds: number[];
}

export async function fetchLibroById(id: number): Promise<Libro> {
  return apiGet<Libro>(`/libros/${id}`);
}

export async function fetchLibros(filters?: LibroFilters): Promise<Libro[]> {
  const params = new URLSearchParams();
  if (filters?.generoId != null && !Number.isNaN(filters.generoId)) {
    params.set("generoId", String(filters.generoId));
  }
  const trimmedGenero = filters?.genero?.trim();
  if (trimmedGenero) {
    params.set("genero", trimmedGenero);
  }
  const trimmedQ = filters?.q?.trim();
  if (trimmedQ) {
    params.set("q", trimmedQ);
  }
  const query = params.toString();
  return apiGet<Libro[]>(query ? `/libros?${query}` : `/libros`);
}

export async function fetchLibrosOrdenados(
  filters?: LibroFilters,
): Promise<Libro[]> {
  const libros = await fetchLibros(filters);
  return [...libros].sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
}

export async function fetchLibrosRecomendados(
  cantidad: number = 5,
): Promise<Libro[]> {
  return apiGet<Libro[]>(`/libros/recomendados?limite=${cantidad}`);
}

export async function crearLibro(payload: LibroPayload): Promise<Libro> {
  return apiPost<Libro>("/libros", payload);
}

export async function actualizarLibro(
  id: number,
  payload: LibroPayload,
): Promise<Libro> {
  return apiPut<Libro>(`/libros/${id}`, payload);
}

export async function subirPortadaLibro(
  id: number,
  file: File,
): Promise<Libro> {
  const formData = new FormData();
  formData.append("file", file);
  return apiPostFormData<Libro>(`/libros/${id}/portada`, formData);
}

export async function eliminarLibro(id: number): Promise<void> {
  return apiDelete(`/libros/${id}`);
}
