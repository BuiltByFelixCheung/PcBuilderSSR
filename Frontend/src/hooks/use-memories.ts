import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  memoryKeys,
  getMemoryById,
  listMemories,
  type MemoryListParams,
} from "@/api/catalog/memories";

export function useMemories(params: MemoryListParams, initialData?: Awaited<ReturnType<typeof listMemories>>) {
  return useQuery({
    initialData,
    queryKey: memoryKeys.list(params),
    queryFn: () => listMemories(params),
    placeholderData: keepPreviousData,
  });
}

export function useMemory(id: string | undefined, initialData?: Awaited<ReturnType<typeof getMemoryById>>) {
  return useQuery({
    initialData,
    queryKey: memoryKeys.detail(id ?? ""),
    queryFn: () => getMemoryById(id!),
    enabled: Boolean(id),
  });
}
