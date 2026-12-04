import { useQuery } from "@tanstack/react-query";
import { getBuildById, pcBuildKeys } from "@/api/builds";

export function usePcBuildDetail(
  id: string | undefined,
  initialData?: Awaited<ReturnType<typeof getBuildById>>,
) {
  return useQuery({
    initialData,
    queryKey: pcBuildKeys.detail(id ?? ""),
    queryFn: () => getBuildById(id!),
    enabled: Boolean(id),
  });
}
