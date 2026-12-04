import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  cpuKeys,
  getCpuById,
  listCpus,
  type CpuListParams,
} from "@/api/catalog/cpus";

export function useCpus(params: CpuListParams, initialData?: Awaited<ReturnType<typeof listCpus>>) {
  return useQuery({
    initialData,
    queryKey: cpuKeys.list(params),
    queryFn: () => listCpus(params),
    placeholderData: keepPreviousData,
  });
}

export function useCpu(id: string | undefined, initialData?: Awaited<ReturnType<typeof getCpuById>>) {
  return useQuery({
    initialData,
    queryKey: cpuKeys.detail(id ?? ""),
    queryFn: () => getCpuById(id!),
    enabled: Boolean(id),
  });
}
