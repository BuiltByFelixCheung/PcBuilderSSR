import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  chassisFanKeys,
  getChassisFanById,
  listChassisFans,
  type ChassisFanListParams,
} from "@/api/catalog/chassis-fans";

export function useChassisFans(params: ChassisFanListParams, initialData?: Awaited<ReturnType<typeof listChassisFans>>) {
  return useQuery({
    initialData,
    queryKey: chassisFanKeys.list(params),
    queryFn: () => listChassisFans(params),
    placeholderData: keepPreviousData,
  });
}

export function useChassisFan(id: string | undefined, initialData?: Awaited<ReturnType<typeof getChassisFanById>>) {
  return useQuery({
    initialData,
    queryKey: chassisFanKeys.detail(id ?? ""),
    queryFn: () => getChassisFanById(id!),
    enabled: Boolean(id),
  });
}
