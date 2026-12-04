import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  graphicsCardKeys,
  getGraphicsCardById,
  listGraphicsCards,
  type GraphicsCardListParams,
} from "@/api/catalog/graphics-cards";

export function useGraphicsCards(params: GraphicsCardListParams, initialData?: Awaited<ReturnType<typeof listGraphicsCards>>) {
  return useQuery({
    initialData,
    queryKey: graphicsCardKeys.list(params),
    queryFn: () => listGraphicsCards(params),
    placeholderData: keepPreviousData,
  });
}

export function useGraphicsCard(id: string | undefined, initialData?: Awaited<ReturnType<typeof getGraphicsCardById>>) {
  return useQuery({
    initialData,
    queryKey: graphicsCardKeys.detail(id ?? ""),
    queryFn: () => getGraphicsCardById(id!),
    enabled: Boolean(id),
  });
}
