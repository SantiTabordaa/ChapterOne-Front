import type { Genero } from "./genero";
import type { HistorialClub } from "./historialClub";
import type { PosteoClub } from "./posteoClub";
import type { Solicitud } from "./solicitud";
import type { Usuario } from "./usuario";

export interface Club {
  idClub: number;
  nombreClub: string;
  descrip?: string | null;
  genero?: Genero | null;
  admin?: Usuario | null;
  privado: boolean;
  posteos?: PosteoClub[];
  historialesClub?: HistorialClub[];
  solicitudes?: Solicitud[];
}

export interface PerfilUsuarioClub {
  idUsuario: number;
  nombre?: string | null;
  apellido?: string | null;
  username: string;
  urlFotoPerfil?: string | null;
}

export interface MiembroClub extends PerfilUsuarioClub {
  rol?: string | null;
  fechaUnion?: string | null;
  esAdministradorClub: boolean;
}
