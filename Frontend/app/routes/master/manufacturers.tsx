import type { LoaderFunctionArgs } from "react-router";
import { ManufacturerListPage } from "@/pages/master-data/manufacturers/ManufacturerListPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, {
    role: "Admin",
    path: "master-data/manufacturers",
  });
}

export const meta = metaFromLoader;
export default ManufacturerListPage;
