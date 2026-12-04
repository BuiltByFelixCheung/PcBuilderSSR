import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { SsrDataProvider } from "@/query/route-data";
import { catalogSection } from "@/catalog-sections";
import { metaFromLoader } from "@/seo/router-meta";
import { loadCatalogList } from "@/ssr/loaders";
import { GraphicsCardListPage } from "@/pages/catalog/graphics-cards/GraphicsCardListPage";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadCatalogList(request, catalogSection("graphics-cards"));
}

export const meta = metaFromLoader;
export default function Route() {
  const data = useLoaderData<typeof loader>();
  return (
    <SsrDataProvider initialData={(data as { initialData?: unknown }).initialData}>
      <GraphicsCardListPage />
    </SsrDataProvider>
  );
}
