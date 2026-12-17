import i18n from "@/i18n";
import { catalogApiSortField, type PagedResult } from "@/api/paging";
import { catalogPagingFromSearch } from "@/api/catalog/params/list-search";
import type { PcBuildDetail, PcBuildListItem } from "@/api/builds";
import type { ProductPicture } from "@/api/catalog/pictures";
import type { CatalogSection } from "@/catalog-sections";
import { serverCatalogQuery, serverGet } from "~/server/api";
import { getServerSession } from "~/server/auth";
import { data, redirect } from "react-router";
import {
  catalogListMeta,
  pageMeta,
  privateMeta,
  productMeta,
  requestLanguage,
} from "@/seo/router-meta";
import type { AuthRole } from "@/auth/types";

export type CatalogItem = {
  id: string;
  name: string;
  manufacturerName?: string;
};

export async function loadCatalogList(
  request: Request,
  section: CatalogSection,
) {
  const t = i18n.getFixedT(requestLanguage(request), "common");
  const category = t(`nav.${section.labelKey}`);
  const path = `/catalog/${section.key}`;
  const params = section.listParams(new URL(request.url).searchParams);
  const headers = new Headers();
  const initialData = await serverCatalogQuery<PagedResult<CatalogItem>>(
    request,
    section.apiPath,
    {
      ...params,
      sortBy: catalogApiSortField(params.sortBy),
      sortDirection: params.sortDirection === "desc" ? "desc" : "asc",
    },
    params.filter,
    headers,
  );

  return data(
    {
      initialData,
      meta: catalogListMeta(request, category, path),
    },
    { headers },
  );
}

export async function loadCatalogDetail(
  request: Request,
  section: CatalogSection,
  id: string,
) {
  const t = i18n.getFixedT(requestLanguage(request), "common");
  const category = t(`nav.${section.labelKey}`);
  const path = `/catalog/${section.key}/${id}`;
  const headers = new Headers();
  const product = await serverGet<CatalogItem>(
    request,
    `${section.apiPath}/${encodeURIComponent(id)}`,
    undefined,
    headers,
  );
  const pictures = await serverGet<ProductPicture[]>(
    request,
    "/catalog/pictures",
    { productType: section.productType, productId: id },
    headers,
  ).catch(() => []);

  return data(
    {
      initialData: product,
      meta: productMeta(request, {
        category,
        categoryPath: `/catalog/${section.key}`,
        path,
        name: product.name,
        manufacturer: product.manufacturerName,
        pictureId: pictures[0]?.id,
      }),
    },
    { headers },
  );
}

export async function loadPublicBuilds(request: Request) {
  const t = i18n.getFixedT(requestLanguage(request), "common");
  const initialData = await serverGet<PagedResult<PcBuildListItem>>(
    request,
    "/builds",
    catalogPagingFromSearch(new URL(request.url).searchParams),
  );
  const title = t("seo.titled", { name: t("pages.browseBuilds") });
  const description = t("messages.browseBuildsLead");

  return {
    initialData,
    meta: pageMeta(request, {
      title,
      description,
      path: "/builds",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t("seo.homeName"), item: publicAppUrl(request) },
          { "@type": "ListItem", position: 2, name: t("pages.browseBuilds"), item: publicAppUrl(request, "/builds") },
        ],
      },
    }),
  };
}

export async function loadSavedBuild(request: Request, id: string) {
  const t = i18n.getFixedT(requestLanguage(request), "common");
  const headers = new Headers();
  const initialData = await serverGet<PcBuildDetail>(
    request,
    `/builds/${encodeURIComponent(id)}`,
    undefined,
    headers,
    true,
  );
  const title = t("seo.titled", { name: initialData.name });
  const baseUrl = publicAppUrl(request);

  return data(
    {
      initialData,
      meta: pageMeta(request, {
        title,
        description: initialData.description?.trim() || t("labels.savedBuild"),
        path: `/builds/${id}`,
        robots: initialData.isPublic ? "index,follow" : "noindex,nofollow",
        jsonLd: initialData.isPublic
          ? {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: t("seo.homeName"), item: `${baseUrl}/` },
                { "@type": "ListItem", position: 2, name: t("pages.browseBuilds"), item: `${baseUrl}/builds` },
                { "@type": "ListItem", position: 3, name: initialData.name, item: `${baseUrl}/builds/${id}` },
              ],
            }
          : undefined,
      }),
    },
    { headers },
  );
}

export async function loadBuilderPage(request: Request, path: string) {
  const headers = new Headers();
  const session = await getServerSession(request, headers);
  if (session && !session.user.roles.includes("Member")) {
    throw redirect("/", { headers });
  }
  return data({ meta: privateMeta(request, path), user: session?.user }, { headers });
}

export async function loadPrivatePage(
  request: Request,
  options: {
    role?: AuthRole;
    member?: boolean;
    guest?: boolean;
    path: string;
    next?: string;
  },
) {
  const headers = new Headers();
  const session = await getServerSession(request, headers);
  if (options.guest) {
    if (session) {
      throw redirect(options.next ?? "/", { headers });
    }
  } else if (!session) {
    throw redirect(
      `/login?next=${encodeURIComponent(options.next ?? new URL(request.url).pathname)}`,
      { headers },
    );
  } else if (options.role && !session.user.roles.includes(options.role)) {
    throw new Response("Forbidden", { status: 403 });
  } else if (options.member && !session.user.roles.includes("Member")) {
    throw new Response("Forbidden", { status: 403 });
  }

  return data({ meta: privateMeta(request, options.path) }, { headers });
}

function publicAppUrl(request: Request, path = "/"): string {
  const configured = process.env.PUBLIC_APP_URL?.trim();
  const origin = configured || new URL(request.url).origin;
  return `${origin.replace(/\/$/, "")}${path}`;
}

export function loadNotFound(request: Request) {
  return data(
    {
      meta: pageMeta(request, {
        title: "Not found | PC Builder",
        description: "The requested page could not be found.",
        path: new URL(request.url).pathname,
        robots: "noindex,nofollow",
      }),
    },
    { status: 404 },
  );
}
