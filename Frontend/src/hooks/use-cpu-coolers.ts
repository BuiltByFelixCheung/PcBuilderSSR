import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  cpuCoolerKeys,
  getCpuCoolerById,
  listCpuCoolers,
  type CpuCoolerListParams,
} from "@/api/catalog/cpu-coolers";

export function useCpuCoolers(params: CpuCoolerListParams, initialData?: Awaited<ReturnType<typeof listCpuCoolers>>) {
  return useQuery({
    initialData,
    queryKey: cpuCoolerKeys.list(params),
    queryFn: () => listCpuCoolers(params),
    placeholderData: keepPreviousData,
  });
}

export function useCpuCooler(id: string | undefined, initialData?: Awaited<ReturnType<typeof getCpuCoolerById>>) {
  return useQuery({
    initialData,
    queryKey: cpuCoolerKeys.detail(id ?? ""),
    queryFn: () => getCpuCoolerById(id!),
    enabled: Boolean(id),
  });
}
