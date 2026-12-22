import { origin } from "../content/routes.ts";
import { escape } from "./html.ts";

export function layout(
  route: string,
  title: string,
  main: string,
  language = "en",
) {
  const navigation = [["/", "dolfo.codes"], ["/posts/", "Writing"], [
    "/search/",
    "Search",
  ]].map(([href, label]) =>
    `<a href="${href}"${
      route === href ? ' aria-current="page"' : ""
    }>${label}</a>`
  ).join(" ");
  return `<!doctype html>
<html lang="${escape(language)}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · dolfo.codes</title><link rel="canonical" href="${
    origin + escape(route)
  }">
<style>
:root{color-scheme:light dark;--ink:#163334;--paper:#faf9f5;--link:#07665c;--rule:#bccac5}
@media(prefers-color-scheme:dark){:root{--ink:#e7eeea;--paper:#112122;--link:#83dec7;--rule:#47615f}}
body{margin:auto;padding:0 5vw 6rem;max-width:44rem;font:1.15rem/1.7 system-ui;color:var(--ink);background:var(--paper);overflow-wrap:anywhere}
nav{display:flex;gap:1em;align-items:center;padding:1.4em 0;border-bottom:1px solid var(--rule);font-size:1rem}
nav a:first-child{margin-right:auto;font-weight:800}a{color:var(--link);text-underline-offset:.2em}
nav a:not([aria-current]){text-decoration:none}a:hover{text-decoration:underline}
:focus-visible{outline:3px solid currentColor;outline-offset:4px}
h1,h2,h3{line-height:1.16;text-wrap:balance}h1{font: bold clamp(2rem,6vw,3.6rem)/1.08 Georgia,serif;margin:1.3em 0 .5em}
article{font:1.24rem/1.7 Georgia,serif}article h2,article h3{margin-top:2em}
time,small{font: .9rem system-ui}img,input{max-width:100%;box-sizing:border-box}
pre,table{display:block;overflow:auto}pre,td,th,input{padding:.6em;border:1px solid var(--rule)}
code{font-size:.9em}input{width:100%;font:inherit}
ol{list-style:none;padding:0}ol li{border-top:1px solid var(--rule);padding:1em 0}ol a{display:block;font-weight:650}
article ol{list-style:decimal;padding-left:2em}article ol li{border:0;padding:0}article ol a{display:inline}
</style></head><body><nav>${navigation}</nav><main>${main}</main></body></html>\n`;
}
