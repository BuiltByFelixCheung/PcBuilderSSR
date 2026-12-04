import type { LoaderFunctionArgs } from "react-router";
import { GpuSeriesListPage } from "@/pages/master-data/gpu-series/GpuSeriesListPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, {
    role: "Admin",
    path: "master-data/gpu-series",
  });
}

export const meta = metaFromLoader;
export default GpuSeriesListPage;
