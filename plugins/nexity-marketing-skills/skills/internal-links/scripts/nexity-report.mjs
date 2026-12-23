// Edit .agents/reports/, then run node .agents/export.mjs. Each skill ships a standalone copy.
import { readFileSync } from "node:fs";

const logo = `<svg viewBox="27 100 201 56" fill="currentColor" role="img" aria-label="Nexity"><path d="M35.0244 142.933H27V110.578H35.1489L34.2158 114.809H34.4024C35.2733 113.274 36.8699 112.071 39.1922 111.2C41.556 110.287 44.293 109.831 47.4032 109.831C50.6379 109.831 53.4164 110.35 55.7387 111.387C58.1025 112.382 59.9272 113.813 61.2128 115.68C62.4983 117.505 63.1411 119.683 63.1411 122.213V142.933H55.1167V124.889C55.1167 122.317 54.2458 120.284 52.5041 118.791C50.7623 117.256 48.3778 116.489 45.3505 116.489C42.1987 116.489 39.6898 117.36 37.8237 119.102C35.9575 120.803 35.0244 123.147 35.0244 126.133V142.933Z"/><path d="M107.083 132.48C106.668 134.679 105.57 136.628 103.786 138.329C102.045 140.03 99.8052 141.357 97.0681 142.311C94.3727 143.265 91.3659 143.742 88.0484 143.742C84.0673 143.742 80.5422 143.037 77.4735 141.627C74.4049 140.175 72.0201 138.184 70.32 135.653C68.6198 133.082 67.7696 130.095 67.7696 126.693C67.7696 123.375 68.5988 120.45 70.2578 117.92C71.9579 115.39 74.3011 113.419 77.2869 112.009C80.3144 110.557 83.7769 109.831 87.6752 109.831C91.4903 109.831 94.8494 110.495 97.7524 111.822C100.697 113.15 102.978 114.996 104.595 117.36C106.212 119.724 107.021 122.462 107.021 125.573V128.436H76.5405C76.5821 130.302 77.0797 131.961 78.0334 133.413C78.9871 134.824 80.3144 135.944 82.0145 136.773C83.7563 137.561 85.7468 137.956 87.9862 137.956C90.9304 137.956 93.4186 137.458 95.4508 136.462C97.483 135.425 98.6649 134.098 98.9965 132.48H107.083ZM76.7271 123.831H98.4988C98.4988 122.172 98.0428 120.741 97.1303 119.538C96.2595 118.293 94.9948 117.339 93.3358 116.676C91.7185 115.97 89.8317 115.618 87.6752 115.618C84.6065 115.618 82.0561 116.385 80.024 117.92C78.0334 119.413 76.9343 121.384 76.7271 123.831Z"/><path d="M108.646 110.578H119.097L127.868 120.533L136.639 110.578H147.089L132.782 126.756L147.214 142.933H136.763L127.93 132.978L119.097 142.933H108.646L123.016 126.756L108.646 110.578Z"/><path d="M160.744 110.578V142.933H152.72V110.578H160.744ZM152.72 100H160.744V106.907H152.72V100Z"/><path d="M170.466 131.982V116.862H165.365V110.391L170.466 110.702V103.796H178.49V110.578H186.515V116.862H178.49V131.298C178.49 133.081 179.071 134.513 180.232 135.591C181.434 136.67 182.969 137.209 184.835 137.209C185.706 137.209 186.556 137.147 187.386 137.022C188.256 136.856 188.941 136.649 189.438 136.4V142.996C188.941 143.203 188.235 143.369 187.323 143.493C186.452 143.659 185.54 143.742 184.586 143.742C181.766 143.742 179.299 143.265 177.184 142.311C175.069 141.316 173.41 139.926 172.208 138.142C171.046 136.358 170.466 134.305 170.466 131.982Z"/><path d="M212.282 146.418C211.203 148.948 210.001 150.898 208.674 152.267C207.347 153.636 205.854 154.569 204.195 155.067C202.578 155.564 200.732 155.813 198.659 155.813C197.29 155.813 196.108 155.647 195.113 155.316V148.596C195.486 148.762 196.046 148.886 196.793 148.969C197.539 149.093 198.327 149.156 199.156 149.156C200.318 149.156 201.313 148.782 202.142 148.036C202.971 147.33 203.677 146.356 204.257 145.111L206.123 141.129L190.385 110.578H199.53L209.918 131.049H210.042L218.875 110.578H227.771L212.282 146.418Z"/></svg>`;
const style = `
:root{
  color-scheme:dark;
  --bg:#0a0a0a; --card:#171717; --secondary:#262626;
  --fg:#fafafa; --muted:#a1a1a1; --faint:#8a8a8a;
  --border:rgba(255,255,255,.1); --input:rgba(255,255,255,.15); --ring:#737373;
  --destructive:#ff6467; --destructive-soft:rgba(255,100,103,.14);
  --heading:"Libre Caslon Text",Georgia,"Times New Roman",serif;
  --sans:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  --mono:"Geist Mono",ui-monospace,SFMono-Regular,Menlo,monospace;
  --ease:cubic-bezier(0.16,1,0.3,1);
  --topbar:56px;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth;background:var(--bg)}
@media (prefers-reduced-motion: reduce){ html{scroll-behavior:auto} *{animation:none!important;transition:none!important} }
body{margin:0;background:var(--bg);color:var(--fg);font:350 15px/1.65 var(--sans);font-feature-settings:"tnum" 1;-webkit-font-smoothing:antialiased}
::selection{background:var(--fg);color:var(--bg)}
:focus-visible{outline:none;box-shadow:0 0 0 1px var(--ring),0 0 0 4px rgba(115,115,115,.3);border-radius:6px}
*{scrollbar-width:thin;scrollbar-color:var(--secondary) transparent}
a{color:var(--fg);text-decoration:underline;text-decoration-color:var(--input);text-underline-offset:4px;transition:text-decoration-color 150ms}
a:hover{text-decoration-color:var(--fg)}
strong{font-weight:500;color:var(--fg)}

.app{display:grid;grid-template-rows:var(--topbar) 1fr;grid-template-columns:240px minmax(0,1fr);min-height:100vh}
.topbar{position:sticky;top:0;z-index:30;grid-column:1/-1;display:flex;align-items:center;gap:14px;padding:0 24px;background:rgba(10,10,10,.85);backdrop-filter:saturate(1.2) blur(12px);-webkit-backdrop-filter:saturate(1.2) blur(12px);border-bottom:1px solid var(--border)}
.brand{display:flex;align-items:center;gap:12px;white-space:nowrap;text-decoration:none;color:var(--fg)}
.brand svg{height:18px;width:auto;display:block}
.brand .of{font-size:13px;color:var(--muted)}
.skill{display:inline-flex;align-items:center;height:26px;padding:0 10px;border:1px solid var(--border);border-radius:999px;background:var(--secondary);font:400 12px/1 var(--mono);color:var(--fg);white-space:nowrap}
.spacer{flex:1}
.runmeta{font-size:13px;color:var(--muted);white-space:nowrap}
.sidenav{position:sticky;top:var(--topbar);height:calc(100vh - var(--topbar));overflow-y:auto;border-right:1px solid var(--border);padding:28px 16px 40px 24px}
.nav-group{margin:28px 0 8px;font-size:13px;color:var(--faint)}
.nav-group:first-child{margin-top:0}
.nav a{position:relative;display:flex;align-items:baseline;gap:8px;padding:6px 0 6px 14px;color:var(--muted);font-size:14px;line-height:1.35;text-decoration:none;transition:color 150ms}
.nav a::before{content:"";position:absolute;left:0;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:var(--fg);opacity:0;transition:opacity 150ms}
.nav a:hover{color:var(--fg)}
.nav a[aria-current="true"]{color:var(--fg)}
.nav a[aria-current="true"]::before{opacity:1}
.nav a .n{margin-left:auto;font:400 12px var(--mono);color:var(--faint)}

.main{padding:0 56px 96px;min-width:0}
.sheet{max-width:880px;margin:0 auto}
.masthead{padding:64px 0 48px;border-bottom:1px solid var(--border)}
.masthead h1{margin:0;font:400 60px/1 var(--heading);letter-spacing:-.025em;text-wrap:balance}
.masthead .lede{margin:20px 0 0;max-width:56ch;font-size:18px;line-height:1.55;color:var(--muted)}
.masthead .lede a{color:var(--fg)}
.figures{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px;margin:40px 0 0;padding:0}
.figures a{display:block;text-decoration:none;color:var(--fg)}
.figures .v{display:block;font:400 36px/1 var(--heading);letter-spacing:-.025em;transition:opacity 150ms}
.figures .l{display:block;margin-top:8px;font-size:13px;line-height:1.4;color:var(--muted)}
.figures a:hover .l{color:var(--fg)}

section{padding:64px 0 56px;border-top:1px solid var(--border);scroll-margin-top:calc(var(--topbar) + 8px)}
.masthead + section{border-top:0}
h2{margin:0;font:400 36px/1.05 var(--heading);letter-spacing:-.025em;text-wrap:balance}
.prose{max-width:68ch}
.prose p{margin:18px 0 0;color:var(--muted)}
.prose p strong{color:var(--fg)}
a.fact{color:var(--fg);font-weight:400;text-decoration:underline dotted;text-decoration-color:rgba(255,255,255,.28);text-decoration-thickness:1px;text-underline-offset:4px}
a.fact:hover{text-decoration-style:solid;text-decoration-color:var(--fg)}
.tablewrap{margin:28px 0 0;overflow-x:auto;border:1px solid var(--border);border-radius:14px}
table{width:100%;border-collapse:collapse;font-size:13.5px;line-height:1.55}
th{background:var(--card);text-align:left;font-size:12px;font-weight:400;color:var(--faint);padding:12px 14px;border-bottom:1px solid var(--border);white-space:nowrap}
td{padding:12px 14px;border-top:1px solid var(--border);vertical-align:top}
tr:first-child td{border-top:0}
tbody tr{transition:background 150ms}
tbody tr:hover{background:rgba(255,255,255,.03)}
.note{margin:28px 0 0;max-width:68ch;font-size:13px;line-height:1.55;color:var(--faint)}
.note code{font:400 12px var(--mono);color:var(--muted)}
.footer{max-width:880px;margin:0 auto;padding:28px 0 0;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;font-size:13px;color:var(--muted)}
.footer .made{display:inline-flex;align-items:center;gap:10px;color:var(--fg);text-decoration:none}
.footer .made svg{height:14px;width:auto}
.footer .made:hover span{text-decoration:underline;text-underline-offset:4px}
@media (max-width: 920px){
  :root{--topbar:auto}
  .app{grid-template-columns:1fr;grid-template-rows:auto auto 1fr}
  .topbar{position:static;flex-wrap:wrap;min-height:56px;padding:12px 16px;gap:10px}
  .runmeta{display:none}
  .sidenav{position:sticky;top:0;z-index:20;height:auto;display:flex;gap:4px;overflow-x:auto;padding:8px 16px;border-right:0;border-bottom:1px solid var(--border);background:rgba(10,10,10,.92);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
  .nav-group{display:none}
  .nav{display:flex;gap:4px}
  .nav a{white-space:nowrap;padding:6px 12px;border-radius:999px;font-size:13px}
  .nav a::before{display:none}
  .nav a[aria-current="true"]{background:var(--secondary)}
  .nav a .n{margin-left:6px}
  .main{padding:0 16px 64px}
  .masthead{padding:40px 0 32px}
  .masthead h1{font-size:44px}
  .masthead .lede{font-size:16px}
  .figures{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
  .figures .v{font-size:30px}
  section{padding:44px 0 36px;scroll-margin-top:56px}
  h2{font-size:28px}
}
.brief{margin:40px 0 0;padding:24px 24px 12px;border:1px solid var(--border);border-radius:14px;background:var(--card)}
.brief h2{font-size:24px;line-height:1.25}
.brief-lede{margin:8px 0 0;font-size:14px;line-height:1.6;color:var(--muted);max-width:62ch}
.brief-list{margin:16px 0 0;padding:0;list-style:none}
.brief-list li{display:grid;grid-template-columns:44px minmax(0,1fr);gap:12px;padding:12px 0;border-top:1px solid var(--border);color:var(--fg)}
.app{overflow-wrap:anywhere}
.masthead{scroll-margin-top:56px}
[hidden]{display:none!important}
.meta,.muted{color:var(--muted);font:350 13px/1.55 var(--sans)}
code{font:400 12px/1.6 var(--mono)}
button,input[type=search],select,textarea{min-width:0;max-width:100%;padding:8px 14px;border:1px solid var(--input);border-radius:999px;background:var(--bg);color:var(--fg);font:400 13px/1.5 var(--sans)}
button,select,summary,label:has(input){cursor:pointer}
button:hover,select:hover{background:var(--secondary)}
button.primary{color:var(--bg);background:var(--fg)}
button.primary:hover{opacity:.86}
textarea{width:100%;resize:vertical;min-height:56px;border-radius:10px;font-size:14px}
input[type=checkbox]{vertical-align:middle;accent-color:var(--fg)}
.tag{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:var(--secondary);font:400 12px/1.35 var(--sans);color:var(--fg)}
.tag.high,.tag.missing{color:var(--destructive);background:var(--destructive-soft)}
.card{background:var(--card);padding:20px;border:1px solid var(--border);border-radius:14px;margin-top:12px}
.card.approved{border-color:var(--muted)}
.row{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-top:12px;font-size:13px;color:var(--muted)}
.row label{color:var(--fg)}
.tools{display:flex;flex-direction:column;gap:12px}
.tools .nav-group{margin-bottom:0}
.tools .nav-group:first-of-type{margin-top:0}
.tool-toggle{display:none}
.tools output{font-size:13px;color:var(--muted)}
@media(max-width:920px){
  .app{grid-template-columns:minmax(0,1fr)}
  .sidenav.tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:8px 16px;max-height:70vh;overflow-y:auto}
  .tool-toggle{display:flex;justify-content:center;gap:12px;align-items:center;background:var(--secondary)}
  .tool-toggle:after{content:"+"}
  .tool-toggle[aria-expanded=true]:after{content:"−"}
  .tool-toggle[aria-expanded=false] ~ :not(output){display:none}
  .tools output{grid-row:1;grid-column:2;text-align:right}
  .tools select{grid-column:1/-1}
  .tools>*{width:100%;padding-inline:6px;align-self:center}
  .tools #copy,.tools .primary{grid-column:1/-1}
  .card{padding:16px}
  .brief{padding:18px 16px 8px}
  .brief-list li{grid-template-columns:32px minmax(0,1fr);gap:8px}
  input[type=search],select,textarea{font-size:16px}
}
@media print{
  :root{color-scheme:light;--bg:#fff;--card:#f5f5f5;--secondary:#f5f5f5;--fg:#0a0a0a;--muted:#404040;--faint:#5c5c5c;--border:#e5e5e5;--input:#d4d4d4;--destructive:#c70036;--destructive-soft:#fde6e7}
  .topbar,.sidenav{display:none}
  .app{display:block}
  .main{padding:0}
  .tablewrap{max-height:none;overflow:visible}
  .sidenav.tools{display:none}
  .card,.brief,tr{break-inside:avoid}
  .masthead,section{padding:24px 0}
}
`;

const controls = `
const toggle = document.querySelector(".tool-toggle");
toggle.addEventListener("click", () => {
  toggle.setAttribute("aria-expanded", toggle.getAttribute("aria-expanded") !== "true");
});
`;

const navigation = `
const side = document.querySelector(".sidenav");
const links = [...side.querySelectorAll(".nav a")];
const sections = links.map(a => document.getElementById(a.hash.slice(1)));
let active;
function updateNav(){
  const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const index = atEnd && window.scrollY > 0 ? links.length - 1 : Math.max(0, sections.findLastIndex(s => s.getBoundingClientRect().top <= 90));
  const next = links[index];
  if (next === active) return;
  active?.removeAttribute("aria-current");
  active = next;
  active.setAttribute("aria-current", "true");
  if (side.scrollWidth > side.clientWidth) side.scrollLeft = active.offsetLeft - 16;
}
addEventListener("scroll", updateNav, {passive:true});
addEventListener("resize", updateNav);
addEventListener("load", updateNav);
updateNav();
`;

export const reportTime = (iso) =>
  String(iso).replace(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}):\d{2}(?:\.\d+)?Z$/, "$1 $2 UTC");

const escape = (text) => String(text ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function sidebar(nav) {
  return nav
    .map(
      ([group, entries]) => `<div class="nav-group">${escape(group)}</div>
    <nav class="nav" aria-label="${escape(group)}">${entries
      .map(
        ([id, label, n]) =>
          `<a href="#${escape(id)}">${escape(label)}${n == null ? "" : ` <span class="n">${escape(n)}</span>`}</a>`,
      )
      .join("")}</nav>`,
    )
    .join("");
}

function figure([value, label, id]) {
  const pair = `<span class="v">${escape(value)}</span><span class="l">${escape(label)}</span>`;
  return id ? `<a href="#${escape(id)}">${pair}</a>` : `<div>${pair}</div>`;
}

// Only the *Html slots accept markup. Escape values from the audit or CMS before composing them.
export function reportPage({
  skill,
  title,
  meta,
  ledeHtml,
  figures = [],
  nav,
  toolsHtml,
  briefHtml = "",
  contentHtml,
  css = "",
  endHtml = "",
  lang = "en",
  headHtml = "",
}) {
  const fonts = readFileSync(new URL("./nexity-fonts.css", import.meta.url), "utf8");
  const name = escape(skill);
  const heading = escape(title);
  return `<!doctype html>
<html lang="${escape(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
${headHtml}
<title>${heading} · Nexity Skills</title>
<style>${fonts}${style}${css}</style>
</head>
<body>
<div class="app">
<header class="topbar">
  <a class="brand" href="https://nexity.build" target="_blank" rel="noopener">${logo}<span class="of">Skills</span></a>
  <span class="skill">/${name}</span><span class="spacer"></span><span class="runmeta">${escape(meta)}</span>
</header>
${toolsHtml ? `<aside class="sidenav tools" aria-label="Review controls"><button type="button" class="tool-toggle" aria-expanded="false">Review tools</button>${toolsHtml}</aside>` : `<aside class="sidenav" aria-label="Sections">${sidebar(nav)}</aside>`}
<main class="main">
<div class="sheet">
  <div class="masthead" id="overview">
    <h1>${heading}</h1>
    <p class="lede">${ledeHtml}</p>
    ${figures.length ? `<div class="figures">${figures.map(figure).join("")}</div>` : ""}
    ${briefHtml}
  </div>
  ${contentHtml}
</div>
<footer class="footer"><a class="made" href="https://nexity.build" target="_blank" rel="noopener">${logo}<span>Made with Nexity Skills</span></a><span>/${name} · ${escape(meta)}</span></footer>
</main>
</div>
<script>${toolsHtml ? controls : navigation}</script>
${endHtml}
</body>
</html>`;
}
