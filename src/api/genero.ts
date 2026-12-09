import { apiDelete, apiGet, apiPost, apiPut } from "./client";
import type { GeneroListado } from "../entities/generoListado";

export async function fetchGeneros(): Promise<GeneroListado[]> {
  return apiGet<GeneroListado[]>("/generos");
}

export async function crearGenero(nombreGen: string): Promise<GeneroListado> {
  return apiPost<GeneroListado>("/generos", { nombreGen: nombreGen.trim() });
}

export async function actualizarGenero(
  id: number,
  nombreGen: string,
): Promise<GeneroListado> {
  return apiPut<GeneroListado>(`/generos/${id}`, {
    nombreGen: nombreGen.trim(),
  });
}

export async function eliminarGenero(id: number): Promise<void> {
  return apiDelete(`/generos/${id}`);
}
