import { chassisListParamsFromSearch } from "@/api/catalog/params/chassis-list-params";
import { motherboardListParamsFromSearch } from "@/api/catalog/params/motherboard-list-params";
import { cpuListParamsFromSearch } from "@/api/catalog/params/cpu-list-params";
import { graphicsCardListParamsFromSearch } from "@/api/catalog/params/graphics-card-list-params";
import { memoryListParamsFromSearch } from "@/api/catalog/params/memory-list-params";
import { storageDriveListParamsFromSearch } from "@/api/catalog/params/storage-drive-list-params";
import { psuListParamsFromSearch } from "@/api/catalog/params/psu-list-params";
import { cpuCoolerListParamsFromSearch } from "@/api/catalog/params/cpu-cooler-list-params";
import { chassisFanListParamsFromSearch } from "@/api/catalog/params/chassis-fan-list-params";
import { wiredNetworkAdapterListParamsFromSearch } from "@/api/catalog/params/wired-network-adapter-list-params";
import { wirelessNetworkAdapterListParamsFromSearch } from "@/api/catalog/params/wireless-network-adapter-list-params";
import type { ProductType } from "@/api/catalog/pictures";

export type CatalogSection = {
  key: string;
  labelKey: string;
  apiPath: string;
  productType: ProductType;
  manufacturerType:
    | "chassis"
    | "chassisfan"
    | "cpu"
    | "cpucooler"
    | "graphicscard"
    | "motherboard"
    | "psu"
    | "ram"
    | "storagedrive"
    | "wirednetworkadapter"
    | "wirelessnetworkadapter";
  parameter: string;
  listParams: (searchParams: URLSearchParams) => {
    pageIndex: number;
    pageSize: number;
    sortBy?: string;
    sortDirection?: string;
    filter: unknown;
  };
};

export const CATALOG_SECTIONS: CatalogSection[] = [
  {
    key: "chassis",
    labelKey: "products.chassis",
    apiPath: "/catalog/chassis",
    productType: "Chassis",
    manufacturerType: "chassis",
    parameter: "chassisId",
    listParams: chassisListParamsFromSearch,
  },
  {
    key: "motherboards",
    labelKey: "products.motherboards",
    apiPath: "/catalog/motherboard",
    productType: "Motherboard",
    manufacturerType: "motherboard",
    parameter: "motherboardId",
    listParams: motherboardListParamsFromSearch,
  },
  {
    key: "cpus",
    labelKey: "products.cpus",
    apiPath: "/catalog/cpu",
    productType: "Cpu",
    manufacturerType: "cpu",
    parameter: "cpuId",
    listParams: cpuListParamsFromSearch,
  },
  {
    key: "graphics-cards",
    labelKey: "products.graphicsCards",
    apiPath: "/catalog/graphics-card",
    productType: "GraphicsCard",
    manufacturerType: "graphicscard",
    parameter: "graphicsCardId",
    listParams: graphicsCardListParamsFromSearch,
  },
  {
    key: "memories",
    labelKey: "products.ram",
    apiPath: "/catalog/ram",
    productType: "Ram",
    manufacturerType: "ram",
    parameter: "memoryId",
    listParams: memoryListParamsFromSearch,
  },
  {
    key: "storage",
    labelKey: "products.storage",
    apiPath: "/catalog/storage-drive",
    productType: "StorageDrive",
    manufacturerType: "storagedrive",
    parameter: "storageId",
    listParams: storageDriveListParamsFromSearch,
  },
  {
    key: "psus",
    labelKey: "products.psus",
    apiPath: "/catalog/psu",
    productType: "Psu",
    manufacturerType: "psu",
    parameter: "psuId",
    listParams: psuListParamsFromSearch,
  },
  {
    key: "cpu-coolers",
    labelKey: "products.cpuCoolers",
    apiPath: "/catalog/cpu-cooler",
    productType: "CpuCooler",
    manufacturerType: "cpucooler",
    parameter: "cpuCoolerId",
    listParams: cpuCoolerListParamsFromSearch,
  },
  {
    key: "chassis-fans",
    labelKey: "products.chassisFans",
    apiPath: "/catalog/chassis-fan",
    productType: "ChassisFan",
    manufacturerType: "chassisfan",
    parameter: "chassisFanId",
    listParams: chassisFanListParamsFromSearch,
  },
  {
    key: "wired-network-adapters",
    labelKey: "products.wiredNetworkAdapters",
    apiPath: "/catalog/wired-network-adapter",
    productType: "WiredNetworkAdapter",
    manufacturerType: "wirednetworkadapter",
    parameter: "wiredNetworkAdapterId",
    listParams: wiredNetworkAdapterListParamsFromSearch,
  },
  {
    key: "wireless-network-adapters",
    labelKey: "products.wirelessNetworkAdapters",
    apiPath: "/catalog/wireless-network-adapter",
    productType: "WirelessNetworkAdapter",
    manufacturerType: "wirelessnetworkadapter",
    parameter: "wirelessNetworkAdapterId",
    listParams: wirelessNetworkAdapterListParamsFromSearch,
  },
];

export function catalogSection(key: string | undefined): CatalogSection {
  const section = CATALOG_SECTIONS.find((item) => item.key === key);
  if (!section) {
    throw new Response("Catalog section not found", { status: 404 });
  }
  return section;
}
