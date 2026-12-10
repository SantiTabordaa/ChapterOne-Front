import {
  apiDelete,
  apiGet,
  apiPost,
  apiPostFormData,
  apiPut,
} from "./client";
import type { AutorListado } from "../entities/autorListado";
import type { Autor } from "../entities/autor";

export interface AutorPayload {
  nombre: string;
  apellido: string;
  pseudonimo?: string | null;
  nacionalidad?: string | null;
  fechaNacimiento?: string | null;
  fechaFallecimiento?: string | null;
  lugarNacimiento?: string | null;
  lugarFallecimiento?: string | null;
  resumen?: string | null;
  urlFoto?: string | null;
}

export async function fetchAutoresListado(): Promise<AutorListado[]> {
  return apiGet<AutorListado[]>("/autores/listado");
}

export async function fetchAutorById(id: number): Promise<Autor> {
  return apiGet<Autor>(`/autores/${id}`);
}

export async function crearAutor(payload: AutorPayload): Promise<Autor> {
  return apiPost<Autor>("/autores", payload);
}

export async function actualizarAutor(
  id: number,
  payload: AutorPayload,
): Promise<Autor> {
  return apiPut<Autor>(`/autores/${id}`, payload);
}

export async function subirFotoAutor(id: number, file: File): Promise<Autor> {
  const formData = new FormData();
  formData.append("file", file);
  return apiPostFormData<Autor>(`/autores/${id}/foto`, formData);
}

export async function eliminarAutor(id: number): Promise<void> {
  return apiDelete(`/autores/${id}`);
}
