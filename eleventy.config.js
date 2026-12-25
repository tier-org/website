import { EleventyI18nPlugin } from "@11ty/eleventy";

const SITE = "https://tier.org";
const LANGS = ["en", "ru", "cn"];
const HREFLANG = { en: "en", ru: "ru", cn: "zh-Hans" };

// "/ru/docs/encryption/" -> "/docs/encryption/"; only the leading language segment.
const stripLang = (url) => (url || "/").replace(/^\/(en|ru|cn)(?=\/|$)/, "") || "/";

// Path of a page in a language. The English home page lives at "/" (the
// site root); "/en/" is a duplicate whose canonical URL is "/".
const langUrl = (basePath, lang) =>
  lang === "en" && basePath === "/" ? "/" : `/${lang}${basePath}`;

const ORG = {
  "@type": "Organization",
  "@id": `${SITE}/#organization`,
  name: "Tier",
  url: `${SITE}/`,
  logo: `${SITE}/assets/tier-logo.png`,
  email: "hello@tier.org",
  sameAs: ["https://github.com/tier-org"],
};

const WEBSITE = {
  "@type": "WebSite",
  "@id": `${SITE}/#website`,
  name: "Tier",
  url: `${SITE}/`,
  inLanguage: LANGS.map((l) => HREFLANG[l]),
  publisher: { "@id": ORG["@id"] },
};

const SOURCE = {
  "@type": "SoftwareSourceCode",
  name: "Tier Core",
  description: "Node, CLI, protocols, and shared libraries of the Tier peer-to-peer network.",
  codeRepository: "https://github.com/tier-org/tier-core",
  programmingLanguage: "C++",
  license: "https://www.apache.org/licenses/LICENSE-2.0",
  author: { "@id": ORG["@id"] },
};

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(EleventyI18nPlugin, {
    defaultLanguage: "en",
  });

  eleventyConfig.addGlobalData("site", { url: SITE, langs: LANGS, hreflang: HREFLANG });

  eleventyConfig.addFilter("stripLang", stripLang);
  eleventyConfig.addFilter("langUrl", langUrl);
  // Canonical path of a page: "/en/" folds into "/".
  eleventyConfig.addFilter("canonicalPath", (url) =>
    url === "/en/" ? "/" : url,
  );
  // First page of a collection with this URL, or undefined.
  eleventyConfig.addFilter("pageByUrl", (pages, url) =>
    (pages || []).find((p) => p.url === url),
  );

  // JSON-LD for a page. ctx: { url, lang, title, description, pageH1, docSlug, home }.
  eleventyConfig.addFilter("structuredData", (ctx) => {
    const lang = HREFLANG[ctx.lang] || "en";
    const url = `${SITE}${ctx.url === "/en/" ? "/" : ctx.url}`;
    const graph = [ORG, WEBSITE];
    if (ctx.home) {
      graph.push(SOURCE);
    } else if (ctx.docSlug !== undefined && ctx.docSlug !== null) {
      const docsUrl = `${SITE}/${ctx.lang}/docs/`;
      graph.push({
        "@type": "TechArticle",
        headline: ctx.pageH1,
        description: ctx.description,
        inLanguage: lang,
        url,
        isPartOf: { "@id": WEBSITE["@id"] },
        publisher: { "@id": ORG["@id"] },
      });
      const crumbs = [
        { name: "Tier", item: `${SITE}${langUrl("/", ctx.lang)}` },
        { name: ctx.docsLabel, item: docsUrl },
      ];
      if (ctx.docSlug) crumbs.push({ name: ctx.pageH1, item: url });
      graph.push({
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
      });
    } else {
      graph.push({
        "@type": "WebPage",
        name: ctx.title,
        description: ctx.description,
        inLanguage: lang,
        url,
        isPartOf: { "@id": WEBSITE["@id"] },
      });
    }
    // "<" escaped so the JSON can never close the <script> element.
    return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  });

  // Rendered page HTML -> plain text for llms-full.txt: headings become
  // Markdown headings, list items "- ", table rows "a | b", inline <code> in
  // backticks, <pre> blocks
  // fenced code; other tags are dropped and entities decoded.
  eleventyConfig.addFilter("htmlToText", (html) => {
    const decode = (s) =>
      s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
    const blocks = [];
    let s = String(html || "").replace(/<pre[^>]*>([\s\S]*?)<\/pre>/g, (_, code) => {
      blocks.push("```\n" + decode(code.replace(/<[^>]+>/g, "")).trim() + "\n```");
      return `\n\n@@PRE${blocks.length - 1}@@\n\n`;
    });
        s = s
      .replace(/<code[^>]*>([\s\S]*?)<\/code>/g, (_, c) => "`" + c.replace(/<[^>]+>/g, "") + "`")
      .replace(/<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/g, (_, n, t) => `\n\n${"#".repeat(Number(n) + 1)} ${t}\n\n`)
      .replace(/<li[^>]*>/g, "\n- ")
      .replace(/<\/t[dh]>\s*<t[dh][^>]*>/g, " | ")
      .replace(/<tr[^>]*>/g, "\n")
      .replace(/<\/(p|ul|ol|table|section|div)>/g, "\n\n")
      .replace(/<br\s*\/?>/g, "\n")
      .replace(/<[^>]+>/g, "");
    s = decode(s)
      .split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/@@PRE(\d+)@@/g, (_, i) => blocks[Number(i)]);
    return s.trim();
  });

  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy("src/styles.css");

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data",
    },
    htmlTemplateEngine: "njk",
  };
}
