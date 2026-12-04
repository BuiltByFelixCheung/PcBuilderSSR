import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getPsuById,
  listPsus,
  psuKeys,
  type PsuListParams,
} from "@/api/catalog/psus";

export function usePsus(params: PsuListParams, initialData?: Awaited<ReturnType<typeof listPsus>>) {
  return useQuery({
    initialData,
    queryKey: psuKeys.list(params),
    queryFn: () => listPsus(params),
    placeholderData: keepPreviousData,
  });
}

export function usePsu(id: string | undefined, initialData?: Awaited<ReturnType<typeof getPsuById>>) {
  return useQuery({
    initialData,
    queryKey: psuKeys.detail(id ?? ""),
    queryFn: () => getPsuById(id!),
    enabled: Boolean(id),
  });
}
