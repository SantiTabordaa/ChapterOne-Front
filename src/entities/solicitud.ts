import type { Club, PerfilUsuarioClub } from "./club";
import type { Usuario } from "./usuario";

export type EstadoSolicitud = "Pendiente" | "Aceptado" | "Rechazado";

export interface Solicitud {
  idSolicitud: number;
  estado: string;
  fechaSolicitud?: string | null;
  fechaUnion?: string | null;
  rol?: string | null;
  usuario: Usuario;
  club: Club;
}

export interface SolicitudClub {
  idSolicitud: number;
  idClub: number;
  idUsuario: number;
  estado: EstadoSolicitud | string;
  rol?: string | null;
  fechaSolicitud?: string | null;
  fechaUnion?: string | null;
}

export interface SolicitudPendienteClub extends PerfilUsuarioClub {
  idSolicitud: number;
  idClub: number;
  estado: EstadoSolicitud | string;
  fechaSolicitud?: string | null;
}
