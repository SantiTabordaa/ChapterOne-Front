import { apiDelete, apiGet, apiPost, apiPut } from "./client";
import type { Saga } from "../entities/saga";

export async function fetchSagas(): Promise<Saga[]> {
  return apiGet<Saga[]>("/sagas");
}

export async function fetchSagaById(id: number): Promise<Saga> {
  return apiGet<Saga>(`/sagas/${id}`);
}

export async function crearSaga(nombre: string): Promise<Saga> {
  return apiPost<Saga>("/sagas", { nombre: nombre.trim() });
}

export async function actualizarSaga(id: number, nombre: string): Promise<Saga> {
  return apiPut<Saga>(`/sagas/${id}`, { nombre: nombre.trim() });
}

export async function eliminarSaga(id: number): Promise<void> {
  return apiDelete(`/sagas/${id}`);
}
