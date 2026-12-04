import i18n, { type AppLanguage } from "@/i18n";
import type { MetaDescriptor } from "react-router";

export type SsrPageMeta = {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: "index,follow" | "noindex,nofollow";
  jsonLd?: unknown;
};

export type LoaderMetaArgs = {
  data?: { meta?: SsrPageMeta };
};

export function requestLanguage(request: Request): AppLanguage {
  const queryLanguage = new URL(request.url).searchParams.get("lng");
  const cookieLanguage = request.headers
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("i18next="))
    ?.slice("i18next=".length);
  const headerLanguage = request.headers.get("accept-language") ?? "";
  const language = queryLanguage || cookieLanguage || headerLanguage;
  return language.toLowerCase().startsWith("zh") ? "zh-HK" : "en";
}

export function publicBaseUrl(request: Request): string {
  const configured = process.env.PUBLIC_APP_URL?.trim();
  return (configured || new URL(request.url).origin).replace(/\/$/, "");
}

export function absoluteUrl(baseUrl: string, path: string): string {
  return `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

export function pageMeta(
  request: Request,
  input: {
    title?: string;
    description?: string;
    path: string;
    robots?: SsrPageMeta["robots"];
    jsonLd?: unknown;
  },
): SsrPageMeta {
  const t = i18n.getFixedT(requestLanguage(request), "common");
  return {
    title: input.title ?? t("seo.homeTitle"),
    description: input.description ?? t("seo.homeDescription"),
    canonicalUrl: absoluteUrl(publicBaseUrl(request), input.path),
    robots: input.robots ?? "index,follow",
    jsonLd: input.jsonLd,
  };
}

export function catalogListMeta(
  request: Request,
  category: string,
  path: string,
): SsrPageMeta {
  const t = i18n.getFixedT(requestLanguage(request), "common");
  const baseUrl = publicBaseUrl(request);
  return pageMeta(request, {
    title: t("seo.titled", { name: category }),
    description: t("messages.browseCatalogLead"),
    path,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: t("seo.homeName"), item: absoluteUrl(baseUrl, "/") },
        { "@type": "ListItem", position: 2, name: category, item: absoluteUrl(baseUrl, path) },
      ],
    },
  });
}

export function productMeta(
  request: Request,
  input: {
    category: string;
    categoryPath: string;
    path: string;
    name: string;
    manufacturer?: string;
    pictureId?: string;
  },
): SsrPageMeta {
  const t = i18n.getFixedT(requestLanguage(request), "common");
  const baseUrl = publicBaseUrl(request);
  const brand = input.manufacturer?.trim();
  const description = brand
    ? t("seo.productDescription", {
        name: input.name,
        manufacturer: brand,
        category: input.category,
      })
    : t("seo.productDescriptionNoBrand", {
        name: input.name,
        category: input.category,
      });
  const crumbs = [
    { name: t("seo.homeName"), path: "/" },
    { name: input.category, path: input.categoryPath },
  ];

  return pageMeta(request, {
    title: t("seo.titled", { name: input.name }),
    description,
    path: input.path,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          ...crumbs,
          { name: input.name, path: input.path },
        ].map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          item: absoluteUrl(baseUrl, item.path),
        })),
      },
      {
        "@context": "https://schema.org",
        "@type": "Product",
        name: input.name,
        category: input.category,
        url: absoluteUrl(baseUrl, input.path),
        ...(brand ? { brand: { "@type": "Brand", name: brand } } : {}),
        ...(input.pictureId
          ? {
              image: absoluteUrl(baseUrl, `/api/catalog/pictures/${input.pictureId}/content`),
            }
          : {}),
      },
    ],
  });
}

export function privateMeta(request: Request, path: string): SsrPageMeta {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return pageMeta(request, { path: normalizedPath, robots: "noindex,nofollow" });
}

export function metaFromLoader({ data }: LoaderMetaArgs): MetaDescriptor[] {
  const meta = data?.meta;
  return [
    { charSet: "utf-8" },
    { name: "viewport", content: "width=device-width, initial-scale=1.0" },
    { title: meta?.title ?? "PC Builder" },
    meta
      ? [
          { name: "description", content: meta.description },
          { name: "robots", content: meta.robots },
          { tagName: "link", rel: "canonical", href: meta.canonicalUrl },
        ]
      : [],
  ].flat();
}
