import type { Club } from "./club";
import type { Libro } from "./libro";

export interface HistorialClub {
  idHistorial: number;
  club?: Club | null;
  libro?: Libro | null;
  mesAnio: string;
}

export interface HistorialClubDTO {
  idHistorial: number;
  idClub?: number | null;
  nombreClub?: string | null;
  idLibro?: number | null;
  tituloLibro?: string | null;
  mesAnio: string;
}

export interface HistorialClubInput {
  idClub: number;
  idLibro: number;
  mesAnio: string;
}
