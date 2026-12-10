import type { RolUsuario, Usuario } from "../entities/usuario";
import { apiDelete, apiGet, apiPostFormData, apiPut } from "./client";

export interface UsuarioUpdatePayload {
  nombre?: string;
  apellido?: string;
  email?: string;
  username?: string;
  urlFotoPerfil?: string | null;
  password?: string;
  rol?: RolUsuario | string;
}

export interface UsuarioClub {
  idClub: number;
  nombreClub: string;
  descripcion?: string | null;
  genero?: string | null;
  privado: boolean;
  esAdministradorClub: boolean;
}

export function fetchUsuarios(): Promise<Usuario[]> {
  return apiGet<Usuario[]>("/usuarios");
}

export function fetchUsuarioById(id: number): Promise<Usuario> {
  return apiGet<Usuario>(`/usuarios/${id}`);
}

export function fetchClubesDeUsuario(id: number): Promise<UsuarioClub[]> {
  return apiGet<UsuarioClub[]>(`/usuarios/${id}/clubes`);
}

export function actualizarUsuario(
  id: number,
  payload: UsuarioUpdatePayload,
): Promise<Usuario> {
  return apiPut<Usuario>(`/usuarios/${id}`, payload);
}

export function subirFotoPerfilUsuario(
  id: number,
  archivo: File,
): Promise<Usuario> {
  const formData = new FormData();
  formData.append("file", archivo);
  return apiPostFormData<Usuario>(`/usuarios/${id}/foto`, formData);
}

export function eliminarUsuario(id: number): Promise<void> {
  return apiDelete(`/usuarios/${id}`);
}
