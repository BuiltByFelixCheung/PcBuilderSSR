import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getWiredNetworkAdapterById,
  listWiredNetworkAdapters,
  wiredNetworkAdapterKeys,
  type WiredNetworkAdapterListParams,
} from "@/api/catalog/wired-network-adapters";

export function useWiredNetworkAdapters(params: WiredNetworkAdapterListParams, initialData?: Awaited<ReturnType<typeof listWiredNetworkAdapters>>) {
  return useQuery({
    initialData,
    queryKey: wiredNetworkAdapterKeys.list(params),
    queryFn: () => listWiredNetworkAdapters(params),
    placeholderData: keepPreviousData,
  });
}

export function useWiredNetworkAdapter(id: string | undefined, initialData?: Awaited<ReturnType<typeof getWiredNetworkAdapterById>>) {
  return useQuery({
    initialData,
    queryKey: wiredNetworkAdapterKeys.detail(id ?? ""),
    queryFn: () => getWiredNetworkAdapterById(id!),
    enabled: Boolean(id),
  });
}
