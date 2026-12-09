import { Libro } from "../entities";
import { apiGet } from "./client";

export interface LibroFilters {
  generoId?: number | null;
  q?: string;
}

export async function fetchLibroById(id: number): Promise<Libro> {
  return apiGet<Libro>(`/libros/${id}`);
}

export async function fetchLibros(filters?: LibroFilters): Promise<Libro[]> {
  const params = new URLSearchParams();
  if (filters?.generoId != null && !Number.isNaN(filters.generoId)) {
    params.set("generoId", String(filters.generoId));
  }
  const trimmedQ = filters?.q?.trim();
  if (trimmedQ) {
    params.set("q", trimmedQ);
  }
  const query = params.toString();
  return apiGet<Libro[]>(query ? `/libros?${query}` : `/libros`);
}

export async function fetchLibrosRecomendados(
  cantidad: number = 5,
): Promise<Libro[]> {
  return apiGet<Libro[]>(`/libros/recomendados?limite=${cantidad}`);
}
