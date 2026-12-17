import { Link, data } from "react-router";
import { PageStatus } from "@/components/PageStatus";
import { ui } from "@/i18n/translate-enum";
import { metaFromLoader, pageMeta } from "@/seo/router-meta";
import type { LoaderFunctionArgs } from "react-router";

export async function loader({ request }: LoaderFunctionArgs) {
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

export const meta = metaFromLoader;

export default function NotFoundPage() {
  return (
    <section className="catalog-page">
      <h1>404</h1>
      <PageStatus>
        {ui.empty("pageNotFound")}{" "}
        <Link to="/">{ui.seo("homeName")}</Link>
      </PageStatus>
    </section>
  );
}
