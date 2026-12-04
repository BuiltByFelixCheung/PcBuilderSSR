import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  metaFromLoader,
  pageMeta,
  privateMeta,
  productMeta,
  requestLanguage,
} from "@/seo/router-meta";

function renderMeta(data: Parameters<typeof metaFromLoader>[0]["data"]) {
  return renderToStaticMarkup(
    <>
      {metaFromLoader({ data }).map((descriptor, index) => {
        if ("title" in descriptor) return <title key={index}>{String(descriptor.title)}</title>;
        if ("tagName" in descriptor && descriptor.tagName === "script") {
          return (
            <script
              key={index}
              id={String(descriptor.id ?? "")}
              type={String(descriptor.type ?? "")}
              dangerouslySetInnerHTML={{
                __html: String(
                  (descriptor.dangerouslySetInnerHTML as { __html?: string })?.__html ?? "",
                ),
              }}
            />
          );
        }
        if ("name" in descriptor) {
          return <meta key={index} name={String(descriptor.name)} content={String(descriptor.content ?? "")} />;
        }
        if ("tagName" in descriptor) {
          return <link key={index} rel="canonical" href={String(descriptor.href ?? "")} />;
        }
        return null;
      })}
    </>,
  );
}

const request = new Request("https://pcbuilder.example/catalog/cpus");

describe("React Router SSR metadata", () => {
  it("renders title, description, canonical URL, robots, and product JSON-LD", () => {
    const meta = productMeta(request, {
      name: "Ryzen 7 7800X3D",
      manufacturer: "AMD",
      category: "CPUs",
      categoryPath: "/catalog/cpus",
      path: "/catalog/cpus/019a1cd0-15fd-7e73-92fc-8f9968bc17e3",
    });
    const html = renderMeta({ meta });

    expect(html).toContain("Ryzen 7 7800X3D | PC Builder");
    expect(html).toContain('name="description" content="Ryzen 7 7800X3D by AMD. CPUs."');
    expect(html).toContain('rel="canonical" href="https://pcbuilder.example/catalog/cpus/019a1cd0-15fd-7e73-92fc-8f9968bc17e3"');
    expect(html).toContain('name="robots" content="index,follow"');
    expect(meta.jsonLd).toBeDefined();
    expect(JSON.stringify(meta.jsonLd)).toContain('"@type":"Product"');
  });

  it("marks private pages noindex and provides a fallback title", () => {
    expect(renderMeta({ meta: privateMeta(request, "/account") })).toContain(
      'name="robots" content="noindex,nofollow"',
    );
    expect(renderMeta(undefined)).toContain("<title>PC Builder</title>");
  });

  it("uses an absolute public app URL when configured", () => {
    const previous = process.env.PUBLIC_APP_URL;
    process.env.PUBLIC_APP_URL = "https://builds.example/";
    try {
      const meta = pageMeta(request, { path: "/builds" });
      expect(meta.canonicalUrl).toBe("https://builds.example/builds");
    } finally {
      if (previous === undefined) delete process.env.PUBLIC_APP_URL;
      else process.env.PUBLIC_APP_URL = previous;
    }
  });

  it("reads the server language from query string or Accept-Language", () => {
    expect(requestLanguage(new Request("https://x.test/?lng=en"))).toBe("en");
    expect(requestLanguage(new Request("https://x.test/", { headers: { "Accept-Language": "zh-HK" } }))).toBe("zh-HK");
    expect(requestLanguage(request)).toBe("en");
    expect(
      requestLanguage(new Request("https://x.test/", { headers: { cookie: "theme=dark; i18next=zh-HK" } })),
    ).toBe("zh-HK");
  });
});
