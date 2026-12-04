import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getStorageDriveById,
  listStorageDrives,
  storageDriveKeys,
  type StorageDriveListParams,
} from "@/api/catalog/storage-drives";

export function useStorageDrives(params: StorageDriveListParams, initialData?: Awaited<ReturnType<typeof listStorageDrives>>) {
  return useQuery({
    initialData,
    queryKey: storageDriveKeys.list(params),
    queryFn: () => listStorageDrives(params),
    placeholderData: keepPreviousData,
  });
}

export function useStorageDrive(id: string | undefined, initialData?: Awaited<ReturnType<typeof getStorageDriveById>>) {
  return useQuery({
    initialData,
    queryKey: storageDriveKeys.detail(id ?? ""),
    queryFn: () => getStorageDriveById(id!),
    enabled: Boolean(id),
  });
}
