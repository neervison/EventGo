import { useCallback, useEffect, useState } from 'react';
import { clienteApi } from '../services/clienteApi';
import { esquemaClave } from '../services/validacion';

/** Sesión del usuario: el token vive en el almacén seguro del sistema. */
export function useSesion() {
  const [autenticado, setAutenticado] = useState(false);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    void clienteApi.hayToken().then((hay) => {
      if (activo) {
        setAutenticado(hay);
        setCargando(false);
      }
    });
    return () => {
      activo = false;
    };
  }, []);

  const entrar = useCallback(async (correo: string, clave: string): Promise<string | null> => {
    const valida = esquemaClave.safeParse(clave);
    if (!valida.success) return valida.error.issues[0]?.message ?? 'Clave no válida';
    const res = await clienteApi.post<{ token: string }>('/auth/login', { correo, clave });
    if (res.ok && res.datos) {
      await clienteApi.guardarToken(res.datos.token);
      setAutenticado(true);
      return null;
    }
    return 'Correo o clave incorrectos';
  }, []);

  const registrar = useCallback(async (nombre: string, correo: string, clave: string): Promise<string | null> => {
    const valida = esquemaClave.safeParse(clave);
    if (!valida.success) return valida.error.issues[0]?.message ?? 'Clave no válida';
    const res = await clienteApi.post<{ token: string }>('/auth/register', { nombre, correo, clave });
    if (res.ok && res.datos) {
      await clienteApi.guardarToken(res.datos.token);
      setAutenticado(true);
      return null;
    }
    return res.error?.mensaje ?? 'No se pudo crear la cuenta';
  }, []);

  const salir = useCallback(async () => {
    await clienteApi.cerrarSesion();
    setAutenticado(false);
  }, []);

  return { autenticado, cargando, entrar, registrar, salir };
}
