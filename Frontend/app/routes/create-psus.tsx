import type { LoaderFunctionArgs } from "react-router";
import { PsuCreatePage } from "@/pages/catalog/psus/PsuCreatePage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, { role: "Admin", path: "/catalog/psus/new" });
}

export const meta = metaFromLoader;
export default PsuCreatePage;
