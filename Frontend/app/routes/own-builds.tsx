import { data, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { SsrDataProvider } from "@/query/route-data";
import { ManageBuildsPage } from "@/pages/build/ManageBuildsPage";
import { catalogPagingFromSearch } from "@/api/catalog/params/list-search";
import type { PagedResult } from "@/api/paging";
import type { PcBuildListItem } from "@/api/builds";
import { serverGet } from "~/server/api";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  const session = await loadPrivatePage(request, {
    path: "/builds/me",
    next: "/builds/me",
  });
  const headers = new Headers(session.init?.headers);
  const initialData = await serverGet<PagedResult<PcBuildListItem>>(
    request,
    "/builds/me",
    catalogPagingFromSearch(new URL(request.url).searchParams),
    headers,
    true,
  );
  return data({ ...session.data, initialData }, { headers });
}

export const meta = metaFromLoader;
export default function Route() {
  const data = useLoaderData<typeof loader>();
  return (
    <SsrDataProvider initialData={(data as { initialData?: unknown }).initialData}>
      <ManageBuildsPage />
    </SsrDataProvider>
  );
}
