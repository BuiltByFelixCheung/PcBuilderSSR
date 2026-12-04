import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getMotherboardById,
  listMotherboards,
  motherboardKeys,
  type MotherboardListParams,
} from "@/api/catalog/motherboards";

export function useMotherboards(params: MotherboardListParams, initialData?: Awaited<ReturnType<typeof listMotherboards>>) {
  return useQuery({
    initialData,
    queryKey: motherboardKeys.list(params),
    queryFn: () => listMotherboards(params),
    placeholderData: keepPreviousData,
  });
}

export function useMotherboard(id: string | undefined, initialData?: Awaited<ReturnType<typeof getMotherboardById>>) {
  return useQuery({
    initialData,
    queryKey: motherboardKeys.detail(id ?? ""),
    queryFn: () => getMotherboardById(id!),
    enabled: Boolean(id),
  });
}
