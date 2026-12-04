import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getWirelessNetworkAdapterById,
  listWirelessNetworkAdapters,
  wirelessNetworkAdapterKeys,
  type WirelessNetworkAdapterListParams,
} from "@/api/catalog/wireless-network-adapters";

export function useWirelessNetworkAdapters(
  params: WirelessNetworkAdapterListParams, initialData?: Awaited<ReturnType<typeof listWirelessNetworkAdapters>>,
) {
  return useQuery({
    initialData,
    queryKey: wirelessNetworkAdapterKeys.list(params),
    queryFn: () => listWirelessNetworkAdapters(params),
    placeholderData: keepPreviousData,
  });
}

export function useWirelessNetworkAdapter(id: string | undefined, initialData?: Awaited<ReturnType<typeof getWirelessNetworkAdapterById>>) {
  return useQuery({
    initialData,
    queryKey: wirelessNetworkAdapterKeys.detail(id ?? ""),
    queryFn: () => getWirelessNetworkAdapterById(id!),
    enabled: Boolean(id),
  });
}
