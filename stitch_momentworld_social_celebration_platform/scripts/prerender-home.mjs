import { readFile, writeFile } from "node:fs/promises";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { createServer } from "vite";

const vite = await createServer({ configFile: "vite.config.ts", server: { middlewareMode: true }, appType: "custom" });

try {
  const [{ AppRoutes }, { HOME_FAQS }, { createGoogleTagManagerSnippet }] = await Promise.all([
    vite.ssrLoadModule("/app/App.tsx"),
    vite.ssrLoadModule("/app/pages/HomepageEditorialContent.tsx"),
    vite.ssrLoadModule("/scripts/gtm-snippet.ts"),
  ]);
  const initialDate = new Date().toISOString().slice(0, 10);
  const appHtml = renderToString(createElement(StrictMode, null,
    createElement(StaticRouter, { location: "/" }, createElement(AppRoutes, { initialDate })),
  ));
  const indexPath = new URL("../dist/client/index.html", import.meta.url);
  let html = await readFile(indexPath, "utf8");
  const root = '<div id="root" data-prerendered="false"></div>';
  if (!html.includes(root)) throw new Error("Vite output is missing the expected homepage mount point.");
  html = html.replace(root, `<div id="root" data-prerendered="true" data-prerender-date="${initialDate}">${appHtml}</div>`);
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQS.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
  const faqScript = `<script type="application/ld+json" id="homepage-faq-jsonld">${JSON.stringify(faqJsonLd).replaceAll("<", "\\u003c")}</script>`;
  html = html.replace("</head>", `${faqScript}\n  </head>`);
  const gtmScript = createGoogleTagManagerSnippet(process.env.VITE_GTM_ID);
  if (gtmScript) html = html.replace("</head>", `${gtmScript}\n  </head>`);
  await writeFile(indexPath, html);
  console.log(`Prerendered the WishSpark homepage and ${HOME_FAQS.length} visible FAQs.`);
} finally {
  await vite.close();
}
