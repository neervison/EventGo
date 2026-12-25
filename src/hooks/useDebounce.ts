import { useEffect, useState } from 'react';

/** Espera a que el valor se estabilice antes de usarlo (búsqueda sin ruido). */
export function useDebounce<T>(valor: T, esperaMs = 300): T {
  const [valorEstable, setValorEstable] = useState(valor);
  useEffect(() => {
    const temporizador = setTimeout(() => setValorEstable(valor), esperaMs);
    return () => clearTimeout(temporizador);
  }, [valor, esperaMs]);
  return valorEstable;
}
