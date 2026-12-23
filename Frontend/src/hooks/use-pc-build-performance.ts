import { useQuery } from "@tanstack/react-query";
import {
  estimateBuildPerformance,
  pcBuildKeys,
  type PcBuildDraft,
} from "@/api/builds";

export function usePcBuildPerformance(draft: PcBuildDraft, enabled: boolean) {
  return useQuery({
    queryKey: pcBuildKeys.performance(draft),
    queryFn: () => estimateBuildPerformance(draft),
    enabled,
  });
}
