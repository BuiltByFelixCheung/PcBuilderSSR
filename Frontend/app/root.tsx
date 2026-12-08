import { useEffect, useState, type ReactNode } from "react";
import {
  Link,
  Links,
  Meta,
  ScrollRestoration,
  Scripts,
  data as routeData,
  isRouteErrorResponse,
  useLoaderData,
  useMatches,
  useRouteLoaderData,
  type HeadersFunction,
  type LoaderFunctionArgs,
  type MetaDescriptor,
  type MetaFunction,
} from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { I18nextProvider } from "react-i18next";
import { AuthProvider } from "@/auth";
import { PcBuildProvider } from "@/builds";
import { AppLayout } from "@/components/layout/AppLayout";
import i18n, { type AppLanguage } from "@/i18n";
import type { ProductType } from "@/api/master-data";
import { pageMeta, requestLanguage } from "@/seo/router-meta";
import {
  loadReferenceData,
  seedReferenceData,
} from "@/query/reference-data";
import { createQueryClient } from "@/query/query-client";
import { getServerSession } from "./server/auth";
import { themeScript } from "./theme";
import "@/index.css";
import "@/AppShell.css";

const catalogProductTypes: Record<string, ProductType> = {
  chassis: "chassis",
  cpus: "cpu",
  memories: "ram",
  storage: "storagedrive",
  psus: "psu",
  "cpu-coolers": "cpucooler",
  "chassis-fans": "chassisfan",
  "graphics-cards": "graphicscard",
  "wired-network-adapters": "wirednetworkadapter",
  "wireless-network-adapters": "wirelessnetworkadapter",
  motherboards: "motherboard",
};

export async function loader({ request }: LoaderFunctionArgs) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  const url = new URL(request.url);
  const productType = catalogProductTypes[url.pathname.split("/")[2] ?? ""];
  const language: AppLanguage = requestLanguage(request);
  await i18n.changeLanguage(language);

  // getServerSession primes the per-request cache before API reads potentially
  // need the access token. This prevents duplicate refresh-token rotation.
  const [fullSession, references] = await Promise.all([
    getServerSession(request, headers),
    loadReferenceData(request, productType),
  ]);

  return routeData(
    {
      session: fullSession ? { user: fullSession.user } : null,
      references,
      language,
      meta: pageMeta(request, { path: url.pathname }),
    },
    { headers },
  );
}

export function headers({ loaderHeaders }: Parameters<HeadersFunction>[0]) {
  return loaderHeaders;
}

export function links() {
  return [{ rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }];
}

export function meta({ data }: Parameters<MetaFunction>[0]): MetaDescriptor[] {
  const page = isRootLoaderData(data) ? data.meta : undefined;

  return [
    { charSet: "utf-8" },
    { name: "viewport", content: "width=device-width, initial-scale=1.0" },
    { title: page?.title || "PC Builder" },
    ...(page?.description
      ? [{ name: "description", content: page.description }]
      : []),
    {
      name: "robots",
      content:
        page?.robots === "noindex,nofollow" ? "noindex,nofollow" : "index,follow",
    },
    ...(page?.canonicalUrl
      ? [{ tagName: "link", rel: "canonical", href: page.canonicalUrl }]
      : []),
  ];
}

type RootLoaderData = Awaited<ReturnType<typeof loader>>["data"];

function isRootLoaderData(data: unknown): data is RootLoaderData {
  return Boolean(data && typeof data === "object" && "meta" in data);
}

export default function Root() {
  const loaderData = useLoaderData<typeof loader>();
  const matches = useMatches();
  const jsonLd = [...matches]
    .reverse()
    .map((match) => (match.data as { meta?: { jsonLd?: unknown } } | undefined)?.meta?.jsonLd)
    .find((value) => value != null);

  return (
    <RootDocument loaderData={loaderData} jsonLd={jsonLd}>
      <RootProviders loaderData={loaderData}>
        <AppLayout />
      </RootProviders>
    </RootDocument>
  );
}

/** Keep the shared shell for SSR loader errors without exposing API details. */
export function ErrorBoundary({ error }: { error: unknown }) {
  const loaderData = useRouteLoaderData<typeof loader>("root");
  const status = isRouteErrorResponse(error) ? error.status : 500;

  return (
    <RootDocument loaderData={loaderData}>
      <RootProviders loaderData={loaderData}>
        <AppLayout>
          <section className="account-page">
            <div className="account-card">
              <h1>
                {status === 404
                  ? "Page not found"
                  : status === 502
                    ? "The API is temporarily unavailable."
                    : "Something went wrong."}
              </h1>
              <p>
                {status === 404
                  ? "The requested resource could not be found."
                  : "Please try again in a moment."}
              </p>
              <Link className="nav-link" to="/">
                Return home
              </Link>
            </div>
          </section>
        </AppLayout>
      </RootProviders>
    </RootDocument>
  );
}

function RootDocument({
  children,
  loaderData,
  jsonLd,
}: {
  children: ReactNode;
  loaderData?: RootLoaderData;
  jsonLd?: unknown;
}) {
  return (
    <html lang={loaderData?.language ?? "en"} suppressHydrationWarning>
      <head>
        <Meta />
        {jsonLd != null ? (
          <script
            id="page-jsonld"
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
            }}
          />
        ) : null}
        <Links />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

function RootProviders({
  children,
  loaderData,
}: {
  children: ReactNode;
  loaderData?: RootLoaderData;
}) {
  const [queryClient] = useState(() => {
    const client = createQueryClient();
    // Seed before children render on the server and the first client render.
    // Each request/mount owns one QueryClient; none is shared globally.
    if (loaderData) seedReferenceData(client, loaderData.references);
    return client;
  });

  useEffect(() => {
    if (!loaderData) return;
    seedReferenceData(queryClient, loaderData.references);
  }, [queryClient, loaderData]);

  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider initialSession={loaderData?.session}>
          <PcBuildProvider>{children}</PcBuildProvider>
        </AuthProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
}
