import type { LoaderFunctionArgs } from "react-router";
import { CpuSeriesListPage } from "@/pages/master-data/cpu-series/CpuSeriesListPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, {
    role: "Admin",
    path: "master-data/cpu-series",
  });
}

export const meta = metaFromLoader;
export default CpuSeriesListPage;
