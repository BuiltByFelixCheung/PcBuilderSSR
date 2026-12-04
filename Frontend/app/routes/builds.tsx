import type { LoaderFunctionArgs } from "react-router";
import { BrowseBuildPage } from "@/pages/build/BrowseBuildsPage";
import { useSsrRouteData } from "@/query/route-data";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPublicBuilds } from "@/ssr/loaders";
import type { PcBuildListItem } from "@/api/builds";
import type { PagedResult } from "@/api/paging";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPublicBuilds(request);
}

export const meta = metaFromLoader;

export default function BuildsRoute() {
  return (
    <BrowseBuildPage
      initialData={useSsrRouteData<PagedResult<PcBuildListItem>>("builds")}
    />
  );
}
