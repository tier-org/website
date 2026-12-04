import { EleventyI18nPlugin } from "@11ty/eleventy";

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(EleventyI18nPlugin, {
    defaultLanguage: "en",
  });

  // "/ru/docs/encryption/" -> "/docs/encryption/"; only the leading language segment.
  eleventyConfig.addFilter("stripLang", (url) =>
    (url || "/").replace(/^\/(en|ru|cn)(?=\/|$)/, "") || "/",
  );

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
