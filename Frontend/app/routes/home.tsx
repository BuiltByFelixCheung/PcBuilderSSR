import type { LoaderFunctionArgs } from "react-router";
import { HomePage } from "@/pages/HomePage";
import { metaFromLoader, pageMeta, requestLanguage } from "@/seo/router-meta";
import i18n from "@/i18n";

export async function loader({ request }: LoaderFunctionArgs) {
  const t = i18n.getFixedT(requestLanguage(request), "common");
  const baseUrl = (process.env.PUBLIC_APP_URL || new URL(request.url).origin).replace(/\/$/, "");
  return {
    meta: pageMeta(request, {
      title: t("seo.homeTitle"),
      description: t("seo.homeDescription"),
      path: "/",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: t("seo.homeTitle"),
        description: t("seo.homeDescription"),
        url: `${baseUrl}/`,
      },
    }),
  };
}

export const meta = metaFromLoader;
export default HomePage;
