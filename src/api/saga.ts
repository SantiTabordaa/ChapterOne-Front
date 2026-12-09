import { apiGet } from "./client";
import type { Saga } from "../entities/saga";

export async function fetchSagas(): Promise<Saga[]> {
  return apiGet<Saga[]>("/sagas");
}
