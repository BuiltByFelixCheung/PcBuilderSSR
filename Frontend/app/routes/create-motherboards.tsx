import type { LoaderFunctionArgs } from "react-router";
import { MotherboardCreatePage } from "@/pages/catalog/motherboards/MotherboardCreatePage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, { role: "Admin", path: "/catalog/motherboards/new" });
}

export const meta = metaFromLoader;
export default MotherboardCreatePage;
