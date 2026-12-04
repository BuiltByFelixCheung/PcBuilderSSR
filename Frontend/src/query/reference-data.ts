import type { QueryClient, QueryKey } from "@tanstack/react-query";
import {
  masterDataKeys,
  type ChipsetOption,
  type CpuSeriesOption,
  type GpuOption,
  type GpuSeriesOption,
  type Manufacturer,
  type NamedMasterData,
  type ProductType,
  type SocketOption,
} from "@/api/master-data";
import { serverGet } from "~/server/api";

export type ReferenceData = {
  manufacturers: Manufacturer[];
  sockets: SocketOption[];
  cpuSeries: CpuSeriesOption[];
  gpuSeries: GpuSeriesOption[];
  gpus: GpuOption[];
  chipsets: ChipsetOption[];
  catalogManufacturers: Partial<Record<ProductType, NamedMasterData[]>>;
};

const catalogManufacturerTypes = new Set<ProductType>([
  "chassis",
  "chassisfan",
  "cpu",
  "cpucooler",
  "graphicscard",
  "motherboard",
  "psu",
  "ram",
  "storagedrive",
  "wirednetworkadapter",
  "wirelessnetworkadapter",
]);

/** Fetch public option data once per document request; reuse it across the page. */
export async function loadReferenceData(
  request: Request,
  productType?: ProductType,
): Promise<ReferenceData> {
  const [manufacturers, sockets, cpuSeries, gpuSeries, gpus, chipsets, catalog] =
    await Promise.all([
      serverGet<Manufacturer[]>(request, "/master-data/manufacturer"),
      serverGet<SocketOption[]>(request, "/master-data/socket"),
      serverGet<CpuSeriesOption[]>(request, "/master-data/cpu-series"),
      serverGet<GpuSeriesOption[]>(request, "/master-data/gpu-series"),
      serverGet<GpuOption[]>(request, "/master-data/gpu"),
      serverGet<ChipsetOption[]>(request, "/master-data/chipset"),
      productType && catalogManufacturerTypes.has(productType)
        ? serverGet<NamedMasterData[]>(
            request,
            `/master-data/manufacturer/${productType}`,
          )
        : Promise.resolve(undefined),
    ]);

  return {
    manufacturers,
    sockets,
    cpuSeries,
    gpuSeries,
    gpus,
    chipsets,
    catalogManufacturers: catalog ? { [productType!]: catalog } : {},
  };
}

export function seedReferenceData(
  client: QueryClient,
  data: ReferenceData,
): void {
  const entries: [QueryKey, unknown][] = [
    [masterDataKeys.manufacturers, data.manufacturers],
    [masterDataKeys.sockets, data.sockets],
    [masterDataKeys.cpuSeries, data.cpuSeries],
    [masterDataKeys.gpuSeries, data.gpuSeries],
    [masterDataKeys.gpus, data.gpus],
    [masterDataKeys.chipsets, data.chipsets],
    ...Object.entries(data.catalogManufacturers).map(
      ([productType, manufacturers]) =>
        [
          masterDataKeys.manufacturersByProductType(productType as ProductType),
          manufacturers,
        ] as [QueryKey, unknown],
    ),
  ];

  for (const [key, value] of entries) {
    if (value !== undefined) client.setQueryData(key, value);
  }
}
