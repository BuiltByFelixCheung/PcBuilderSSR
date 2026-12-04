import type { LoaderFunctionArgs } from "react-router";
import { ChipsetListPage } from "@/pages/master-data/chipsets/ChipsetListPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, {
    role: "Admin",
    path: "master-data/chipsets",
  });
}

export const meta = metaFromLoader;
export default ChipsetListPage;
