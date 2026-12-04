import type { LoaderFunctionArgs } from "react-router";
import { ChassisCreatePage } from "@/pages/catalog/chassis/ChassisCreatePage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, { role: "Admin", path: "/catalog/chassis/new" });
}

export const meta = metaFromLoader;
export default ChassisCreatePage;
