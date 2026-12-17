import { Link } from "react-router";
import { PageStatus } from "@/components/PageStatus";
import { ui } from "@/i18n/translate-enum";
import { metaFromLoader } from "@/seo/router-meta";
import { loadNotFound } from "@/ssr/loaders";
import type { LoaderFunctionArgs } from "react-router";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadNotFound(request);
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
