import type { LoaderFunctionArgs } from "react-router";
import { CpuCreatePage } from "@/pages/catalog/cpus/CpuCreatePage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, { role: "Admin", path: "/catalog/cpus/new" });
}

export const meta = metaFromLoader;
export default CpuCreatePage;
