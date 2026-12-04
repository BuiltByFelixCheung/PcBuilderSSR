import type { LoaderFunctionArgs } from "react-router";
import { GpuListPage } from "@/pages/master-data/gpus/GpuListPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, {
    role: "Admin",
    path: "master-data/gpus",
  });
}

export const meta = metaFromLoader;
export default GpuListPage;
