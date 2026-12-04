import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { SsrDataProvider } from "@/query/route-data";
import { catalogSection } from "@/catalog-sections";
import { metaFromLoader } from "@/seo/router-meta";
import { loadCatalogList } from "@/ssr/loaders";
import { WiredNetworkAdapterListPage } from "@/pages/catalog/wired-network-adapters/WiredNetworkAdapterListPage";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadCatalogList(request, catalogSection("wired-network-adapters"));
}

export const meta = metaFromLoader;
export default function Route() {
  const data = useLoaderData<typeof loader>();
  return (
    <SsrDataProvider initialData={(data as { initialData?: unknown }).initialData}>
      <WiredNetworkAdapterListPage />
    </SsrDataProvider>
  );
}
