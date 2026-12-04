import type { LoaderFunctionArgs } from "react-router";
import { BuilderPage } from "@/pages/build/BuilderPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadBuilderPage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadBuilderPage(request, "builds/current");
}

export const meta = metaFromLoader;
export default BuilderPage;
