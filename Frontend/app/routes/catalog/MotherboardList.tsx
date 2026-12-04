import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { SsrDataProvider } from "@/query/route-data";
import { catalogSection } from "@/catalog-sections";
import { metaFromLoader } from "@/seo/router-meta";
import { loadCatalogList } from "@/ssr/loaders";
import { MotherboardListPage } from "@/pages/catalog/motherboards/MotherboardListPage";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadCatalogList(request, catalogSection("motherboards"));
}

export const meta = metaFromLoader;
export default function Route() {
  const data = useLoaderData<typeof loader>();
  return (
    <SsrDataProvider initialData={(data as { initialData?: unknown }).initialData}>
      <MotherboardListPage />
    </SsrDataProvider>
  );
}
