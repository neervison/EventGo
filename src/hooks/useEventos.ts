import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RepositorioEventos } from '../services/RepositorioEventos';

/** Paginación por cursor + caché: la base de la optimización de la API. */
export function useEventos() {
  return useInfiniteQuery({
    queryKey: ['eventos'],
    queryFn: ({ pageParam }) => RepositorioEventos.listar(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (_ultima, paginas) =>
      paginas[paginas.length - 1]?.length === 20 ? String(paginas.length * 20) : undefined,
    staleTime: 60_000,
    retry: 3,
  });
}

export function useAsistir() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (eventoId: string) => RepositorioEventos.asistir(eventoId),
    onSuccess: () => cliente.invalidateQueries({ queryKey: ['eventos'] }),
  });
}
