import type { Genero } from "./genero";
import type { HistorialClub } from "./historialClub";
import type { Libro } from "./libro";
import type { PosteoClub } from "./posteoClub";
import type { Solicitud } from "./solicitud";
import type { Usuario } from "./usuario";

export interface UsuarioResumen {
  idUsuario: number;
  nombre?: string | null;
  apellido?: string | null;
  username: string;
  urlFotoPerfil?: string | null;
}

export interface AutorResumen {
  idAutor: number;
  nombre: string;
  apellido: string;
}

export interface LibroClubMes {
  idLibro: number;
  titulo: string;
  urlPortada?: string | null;
  autores: AutorResumen[];
  generos: string[];
  valoracionGeneral?: number | null;
}

export interface PosteoClubResumen {
  idPosteo: number;
  contenido: string;
  fechaHoraCreacion: string;
  usuario?: UsuarioResumen | null;
}

export interface MiembroClub {
  idUsuario: number;
  nombre?: string | null;
  apellido?: string | null;
  username: string;
  urlFotoPerfil?: string | null;
  esAdminClub: boolean;
}

export interface ClubDetalleDTO {
  idClub: number;
  nombreClub: string;
  descripcion?: string | null;
  genero?: string | null;
  esPrivado: boolean;
  admin?: UsuarioResumen | null;
  cantidadMiembros: number;
  esMiembro: boolean;
  puedeGestionar: boolean;
  puedeVerContenidoInterno: boolean;
  puedeVerPosteos: boolean;
  libroMes?: LibroClubMes | null;
  mesAnio?: string | null;
  promedioClubLibroMes?: number | null;
  cantidadResenasClub?: number | null;
  posteos: PosteoClubResumen[];
  miembros: MiembroClub[];
}

export interface Club {
  idClub: number;
  nombreClub: string;
  descrip?: string | null;
  genero?: Genero | null;
  admin?: Usuario | null;
  privado: boolean;
  cantidadUsuarios?: number;
  libroMes?: Libro | null;
  mesAnio?: string | null;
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
