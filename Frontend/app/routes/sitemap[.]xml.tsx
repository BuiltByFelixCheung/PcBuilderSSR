import type { LoaderFunctionArgs } from "react-router";

/**
 * The catalog is owned by the API, so its dynamic URL inventory remains there
 * and is proxied by the SSR host. Deploy with API_INTERNAL_URL set to the API.
 */
export async function loader({ request }: LoaderFunctionArgs) {
  const apiBase = (
    process.env.API_INTERNAL_URL || "http://localhost:5155"
  ).replace(/\/$/, "");
  const upstream = await fetch(new URL(`${apiBase}/sitemap.xml`), {
    headers: { Accept: "application/xml" },
    signal: request.signal,
  });
  if (!upstream.ok) {
    throw new Response("The sitemap is temporarily unavailable", {
      status: 502,
    });
  }

  return new Response(upstream.body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=600",
    },
  });
}
