import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { SsrDataProvider } from "@/query/route-data";
import { catalogSection } from "@/catalog-sections";
import { metaFromLoader } from "@/seo/router-meta";
import { loadCatalogDetail } from "@/ssr/loaders";
import { WiredNetworkAdapterDetailPage } from "@/pages/catalog/wired-network-adapters/WiredNetworkAdapterDetailPage";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const section = catalogSection("wired-network-adapters");
  const id = params.wiredNetworkAdapterId;
  if (!id) throw new Response("Not found", { status: 404 });
  return loadCatalogDetail(request, section, id);
}

export const meta = metaFromLoader;
export default function Route() {
  const data = useLoaderData<typeof loader>();
  return (
    <SsrDataProvider initialData={(data as { initialData?: unknown }).initialData}>
      <WiredNetworkAdapterDetailPage />
    </SsrDataProvider>
  );
}
