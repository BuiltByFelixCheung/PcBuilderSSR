import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { SsrDataProvider } from "@/query/route-data";
import { BuilderPage } from "@/pages/build/BuilderPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadSavedBuild } from "@/ssr/loaders";

export async function loader({ request, params }: LoaderFunctionArgs) {
  if (!params.buildId) throw new Response("Not found", { status: 404 });
  return loadSavedBuild(request, params.buildId);
}

export const meta = metaFromLoader;
export default function Route() {
  const data = useLoaderData<typeof loader>();
  return (
    <SsrDataProvider initialData={(data as { initialData?: unknown }).initialData}>
      <BuilderPage />
    </SsrDataProvider>
  );
}
