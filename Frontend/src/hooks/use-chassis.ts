import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  chassisKeys,
  getChassisById,
  listChassis,
  type ChassisListParams,
} from "@/api/catalog/chassis";

export function useChassis(params: ChassisListParams, initialData?: Awaited<ReturnType<typeof listChassis>>) {
  return useQuery({
    initialData,
    queryKey: chassisKeys.list(params),
    queryFn: () => listChassis(params),
    placeholderData: keepPreviousData,
  });
}

export function useChassisById(id: string | undefined, initialData?: Awaited<ReturnType<typeof getChassisById>>) {
  return useQuery({
    initialData,
    queryKey: chassisKeys.detail(id ?? ""),
    queryFn: () => getChassisById(id!),
    enabled: Boolean(id),
  });
}
