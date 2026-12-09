import { useCallback, useRef, useState } from "react";
import { fetchMiembrosClub } from "../api/club";
import type { MiembroClub } from "../entities/club";

interface CargarMiembrosOptions {
  silent?: boolean;
}

export function useClubMiembros() {
  const [miembros, setMiembros] = useState<MiembroClub[]>([]);
  const [cargandoMiembros, setCargandoMiembros] = useState(false);
  const [errorMiembros, setErrorMiembros] = useState<string | null>(null);
  const requestSeqRef = useRef(0);

  const cargarMiembros = useCallback(
    async (idClub: number, options?: CargarMiembrosOptions) => {
      const seq = ++requestSeqRef.current;
      const silent = Boolean(options?.silent);
      if (!silent) {
        setCargandoMiembros(true);
      }
      setErrorMiembros(null);

      try {
        const data = await fetchMiembrosClub(idClub);
        if (seq !== requestSeqRef.current) return;
        setMiembros(data);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        if (!silent) {
          setErrorMiembros(
            err instanceof Error
              ? err.message
              : "No se pudo cargar el listado de miembros del club.",
          );
        }
      } finally {
        if (seq === requestSeqRef.current && !silent) {
          setCargandoMiembros(false);
        }
      }
    },
    [],
  );

  const agregarMiembroLocal = useCallback((nuevoMiembro: MiembroClub) => {
    setMiembros((prev) => {
      if (prev.some((m) => m.idUsuario === nuevoMiembro.idUsuario)) {
        return prev;
      }
      return [...prev, nuevoMiembro];
    });
  }, []);

  const resetearMiembros = useCallback(() => {
    requestSeqRef.current += 1;
    setMiembros([]);
    setCargandoMiembros(false);
    setErrorMiembros(null);
  }, []);

  return {
    miembros,
    cargandoMiembros,
    errorMiembros,
    cargarMiembros,
    agregarMiembroLocal,
    resetearMiembros,
  };
}
