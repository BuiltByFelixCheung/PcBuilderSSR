import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { SsrDataProvider } from "@/query/route-data";
import { catalogSection } from "@/catalog-sections";
import { metaFromLoader } from "@/seo/router-meta";
import { loadCatalogList } from "@/ssr/loaders";
import { WirelessNetworkAdapterListPage } from "@/pages/catalog/wireless-network-adapters/WirelessNetworkAdapterListPage";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadCatalogList(request, catalogSection("wireless-network-adapters"));
}

export const meta = metaFromLoader;
export default function Route() {
  const data = useLoaderData<typeof loader>();
  return (
    <SsrDataProvider initialData={(data as { initialData?: unknown }).initialData}>
      <WirelessNetworkAdapterListPage />
    </SsrDataProvider>
  );
}
