import type { LoaderFunctionArgs } from "react-router";
import { CpuCoolerCreatePage } from "@/pages/catalog/cpu-coolers/CpuCoolerCreatePage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, { role: "Admin", path: "/catalog/cpu-coolers/new" });
}

export const meta = metaFromLoader;
export default CpuCoolerCreatePage;
