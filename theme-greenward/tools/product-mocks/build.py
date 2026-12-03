#!/usr/bin/env python3
"""Build the product-mock gallery: tools/product-mocks/out/index.html.

Every screen is plain HTML rendered on the Greenward *product* tokens
(product.py: Radix Sage + Grass), placed on the sunlit meadow, moss-ridge and
deep-forest landscape panels the marketing site uses behind product imagery
(mocks.py), with the full dashboard as one more screen (dashboard.py). The
gallery page carries a "Save PNG" button per panel that renders it at the size
the Sanity assets use. See docs/guides/product-mocks.md.

Run:  python3 tools/product-mocks/build.py   (or `pnpm mocks:build`)
Needs only the Python standard library.
"""
import base64
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, "..", ".."))
ASSETS = os.path.join(ROOT, "assets")
FONTS = os.path.join(REPO, "web", "src", "styles", "fonts", "MonaSans")
OUT = os.path.join(ROOT, "out")

sys.path.insert(0, ROOT)
import dashboard  # noqa: E402
import mocks  # noqa: E402
import product  # noqa: E402

ICONS = json.load(open(os.path.join(ROOT, "icons.json")))


def data_uri(path, mime):
    with open(path, "rb") as fh:
        return f"data:{mime};base64," + base64.b64encode(fh.read()).decode()


def ico(name, cls="ico"):
    if name not in ICONS:
        raise SystemExit(f"icon {name!r} is not in icons.json; add it with: node tools/product-mocks/extract-icons.mjs {name}")
    return (
        f'<svg class="{cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        f'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[name]}</svg>'
    )


def esc(text):
    return html.escape(text, quote=False)


A = lambda name: os.path.join(ASSETS, name)

# ── assets ───────────────────────────────────────────────────────────────────
MARK_SVG = open(A("greenward-mark.svg"), encoding="utf-8").read().strip()
# Invented vendors (BRAND.md): never a real brand or its logo here.
INTEGRATION_LOGOS = {"Cumulo": "logo-cumulo.svg", "Relay": "logo-relay.svg", "Frostbase": "logo-frostbase.svg"}
AVATAR = data_uri(A("avatar.jpg"), "image/jpeg")
BG_MEADOW = data_uri(A("bg-meadow-light.jpg"), "image/jpeg")
BG_MOSS = data_uri(A("bg-moss-ridge.jpg"), "image/jpeg")
BG_FOREST = data_uri(A("bg-deep-forest.jpg"), "image/jpeg")
INTER_FACE = (
    '@font-face{font-family:"Inter";font-style:normal;font-weight:100 900;font-display:swap;src:url('
    + data_uri(A("inter-variable.woff2"), "font/woff2")
    + ') format("woff2")}'
)
MONA_FACES = "".join(
    f'@font-face{{font-family:"Mona Sans SemiExpanded";font-weight:{weight};font-style:normal;font-display:swap;'
    f'src:url({data_uri(os.path.join(FONTS, f"MonaSans_SemiExpanded-{name}.ttf"), "font/ttf")}) format("truetype")}}'
    for weight, name in ((400, "Regular"), (500, "Medium"), (700, "Bold"))
)

dashboard.setup(ico=ico, esc=esc, MARK_SVG=MARK_SVG, AVATAR=AVATAR)
DASH_HTML = dashboard.dashboard()
DASH_TOAST_HTML = dashboard.dashboard(toast=True)
mocks.setup(ico=ico, esc=esc, MARK_SVG=MARK_SVG, data_uri=data_uri, A=A, INTEGRATION_LOGOS=INTEGRATION_LOGOS,
            DASH=DASH_HTML, DASH_TOAST=DASH_TOAST_HTML)

# ── page chrome: Radix Sage + Grass marketing tokens for the gallery ─────────
PAGE_CSS = (
    MONA_FACES
    + INTER_FACE
    + f":root{{--bg-meadow:url({BG_MEADOW});--bg-moss:url({BG_MOSS});--bg-forest:url({BG_FOREST})}}"
    + r"""
:root{color-scheme:light;
  --background:#fbfefc;--foreground:#1a211e;--card-muted:#f4f9f5;
  --muted:#ebf4ee;--muted-foreground:#46574f;--border:#d0e1d4;
  --primary:#297c3b;--primary-foreground:#ffffff;--accent-vivid:#46a758;
  --font-heading:Georgia,"Times New Roman",serif;
  --font-sans:"Inter","Mona Sans SemiExpanded",ui-sans-serif,system-ui,sans-serif;
  --radius-md:.65rem;--radius-lg:.9rem;--radius-xl:1.15rem;--shadow-card:0 0 0 1px var(--border)}
*,*::before,*::after{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--background);color:var(--foreground);font-family:var(--font-sans);font-size:1rem;line-height:1.5;-webkit-font-smoothing:antialiased}
img,svg{display:block;max-width:100%}
p,h1,h2{margin:0}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
[hidden]{display:none!important}
.ico{width:1rem;height:1rem;flex-shrink:0}
.section{width:100%;max-width:80rem;margin-inline:auto;padding-inline:1.25rem}
@media(min-width:64rem){.section{padding-inline:3.75rem}}
.pretitle{display:inline-flex;align-items:center;gap:.45rem;width:fit-content;padding:.28rem .8rem;border-radius:9999px;border:1px solid var(--border);background:#fff;font-size:.75rem;font-weight:500;letter-spacing:.02em;color:var(--muted-foreground)}
.pretitle::before{content:"";width:.42rem;height:.42rem;border-radius:9999px;background:var(--accent-vivid)}
.h-lg{font-family:var(--font-heading);font-size:2.25rem;font-weight:400;line-height:1.06;letter-spacing:-.022em;text-wrap:balance}
@media(min-width:48rem){.h-lg{font-size:2.85rem}}
.richtext{display:flex;flex-direction:column;gap:1rem;color:var(--muted-foreground)}
.richtext h1{color:var(--foreground)}
.richtext p{font-size:1rem}
.t16m{font-size:1rem;font-weight:600;color:var(--foreground)}
.t14{font-size:.875rem}.muted{color:var(--muted-foreground)}.tnum{font-variant-numeric:tabular-nums}
.label10{font-size:.625rem;font-weight:500;letter-spacing:.05em;text-transform:uppercase;color:var(--muted-foreground)}
.btn{display:inline-flex;height:2.15rem;align-items:center;justify-content:center;gap:.5rem;border-radius:9999px;border:1px solid var(--border);background:#fff;padding-inline:.9rem;font-size:.875rem;font-weight:500;white-space:nowrap;transition:background-color .2s,color .2s,border-color .2s}
.btn:hover{background:var(--primary);border-color:var(--primary);color:var(--primary-foreground)}
.btn:hover .muted{color:rgba(255,255,255,.8)}
.btn[disabled]{opacity:.5;pointer-events:none}
.g-wrap{display:flex;flex-direction:column;gap:4rem;padding-block:4rem}
.g-group{display:flex;flex-direction:column;gap:1.5rem}
.g-item{display:flex;flex-direction:column;gap:1rem}
.g-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1rem}
.g-head-text{display:flex;flex-direction:column;gap:.25rem}
.g-save .g-ico{transform:rotate(90deg)}
.g-stage{width:100%;max-width:40rem}
.g-stage.wide{max-width:56rem;padding:2.5rem 2rem;border-radius:var(--radius-lg);background:var(--card-muted);box-shadow:inset 0 0 0 1px var(--border)}
.g-out{display:flex;flex-direction:column;gap:.75rem;border-radius:var(--radius-lg);border:1px solid var(--border);background:var(--card-muted);padding:1rem;font-size:.875rem;color:var(--muted-foreground)}
.g-out img{width:100%;max-width:32rem;height:auto;border-radius:var(--radius-md);box-shadow:var(--shadow-card)}
.g-out b{font-weight:600;color:var(--foreground)}
/* export mode: the site draws the outer hairline and the rounded corners in code (hero: border
   foreground/15 + rounded-xl; split rows: the card-frame inset hairline), so the PNG ships without them */
.exporting .stage,.exporting .dash-frame,.exporting .composite .dash-frame{border-radius:0}
.exporting .stage::after,.exporting .dash-frame::after{display:none}
"""
)

EXPORT_JS = r"""
(function(){
  async function saveBlob(dataUrl, name){
    var downloads=null;try{if(window.claude&&window.claude.use){downloads=await window.claude.use('downloads')}}catch(e){downloads=null}
    if(downloads){var bin=atob(dataUrl.split(',')[1]),arr=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);var blob=new Blob([arr],{type:'image/png'});try{await downloads.save({filename:name,data:blob});return 'saved'}catch(e){return e&&e.code==='declined'?'declined':'failed'}}
    var a=document.createElement('a');a.href=dataUrl;a.download=name;document.body.appendChild(a);a.click();a.remove();return 'browser'}
  document.querySelectorAll('.g-save').forEach(function(btn){btn.addEventListener('click',async function(){
    var item=btn.closest('.g-item'),stage=item.querySelector('.g-stage').firstElementChild,out=item.querySelector('.g-out');
    var W=+item.dataset.w,H=+item.dataset.h,name='greenward-'+item.dataset.slug+'-'+W+'x'+H+'.png';
    btn.disabled=true;out.hidden=false;out.innerHTML='Rendering '+W+'×'+H+'…';
    try{
      if(!window.htmlToImage)throw new Error('html-to-image did not load (offline?)');
      await document.fonts.ready;
      // Fonts come from the page's own stylesheet (all data: URIs), so nothing is fetched.
      var fontCss='';for(const sheet of document.styleSheets){try{for(const rule of sheet.cssRules){if(rule instanceof CSSFontFaceRule)fontCss+=rule.cssText+'\n'}}catch(e){}}
      // Render at a fixed design width so the panel is exactly 4:3 (or the hero ratio) whatever the window size.
      var frame=item.querySelector('.g-stage'),prevW=frame.style.width,prevMax=frame.style.maxWidth,designW=W/2;
      frame.style.width=designW+'px';frame.style.maxWidth='none';frame.classList.add('exporting');await new Promise(function(r){setTimeout(r,80)});
      var box=stage.getBoundingClientRect(),ratioOff=Math.abs(box.width/box.height-W/H)>0.01;
      var opts={pixelRatio:2,cacheBust:false,fontEmbedCSS:fontCss};
      if(!ratioOff){opts.pixelRatio=1;opts.canvasWidth=W;opts.canvasHeight=H}
      var dataUrl;try{dataUrl=await htmlToImage.toPng(stage,opts)}finally{frame.style.width=prevW;frame.style.maxWidth=prevMax;frame.classList.remove('exporting')}
      out.innerHTML='';var img=new Image();img.src=dataUrl;img.alt=name;
      await new Promise(function(r){img.onload=r;img.onerror=r});
      var p=document.createElement('p');out.appendChild(p);out.appendChild(img);var how=await saveBlob(dataUrl,name);
      p.innerHTML='<b>'+name+'</b> · '+img.naturalWidth+'×'+img.naturalHeight+' px. '+(ratioOff?'The panel is taller than '+W+'×'+H+' at this size, so the file keeps its real proportions. ':'')+(how==='saved'?'Saved. ':how==='declined'?'Save cancelled. ':'')+'You can also right-click the preview and choose “Save image as…”.';
    }catch(e){out.innerHTML='Could not render: '+(e&&e.message?e.message:e)}
    btn.disabled=false;
  })});
})();
"""

LIB = '<script src="https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js"></script>'


def gallery_item(title, sub, fn):
    wide = title in mocks.WIDE
    sixteen = title in mocks.SIXTEEN_NINE
    target_w, target_h = (2880, 1605) if sixteen else (1360, 1020)
    base = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    # 4:3 panels come in two alignments, one per side of the split row (the page alternates).
    if sixteen:
        variants = [("", "", fn())]
    else:
        variants = [("right", "Screen flush right (image on the right of the row)", fn(align="right")),
                    ("left", "Screen flush left (image on the left of the row)", fn(align="left"))]
    blocks = ""
    for key, label, markup in variants:
        slug = f"{base}-{key}" if key else base
        blocks += f"""<div class="g-item" data-slug="{slug}" data-w="{target_w}" data-h="{target_h}">
      <div class="g-head"><div class="g-head-text">{f'<p class="t14 muted">{esc(label)}</p>' if label else ''}</div>
        <button type="button" class="btn g-save">{ico("arrow-right", "ico g-ico")}Save PNG <span class="muted tnum">{target_w}×{target_h}</span></button></div>
      <div class="g-stage{" wide" if wide else ""}" id="stage-{slug}">{markup}</div>
      <output class="g-out" hidden></output>
    </div>"""
    return f'<section class="g-group"><div class="g-head-text"><p class="t16m">{esc(title)}</p><p class="t14 muted">{esc(sub)}</p></div>{blocks}</section>'


def main():
    os.makedirs(OUT, exist_ok=True)
    items = "".join(gallery_item(title, sub, fn) for title, sub, fn in mocks.GALLERY)
    body = (
        '<main class="section g-wrap"><div class="richtext" style="max-width:38rem"><p class="pretitle">Greenward design system</p>'
        '<h1 class="h-lg">Product mocks</h1><p>Product screens for the Greenward marketing site, rendered on Radix Sage + Grass '
        'product tokens and placed on sunlit meadow, moss-ridge and deep-forest backdrops. Save PNG renders a panel at the size '
        'the Sanity assets use, without the outer hairline or rounded corners: the site adds those in code. '
        'How to add a screen: docs/guides/product-mocks.md.</p></div>'
        f"{items}</main>"
    )
    css = PAGE_CSS + product.PRODUCT_CSS + mocks.MOCK_CSS + dashboard.DASH_CSS
    page = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Greenward Product Mocks</title>
<style>{css}</style>
</head>
<body>
{body}
{LIB}
<script>{dashboard.DASH_JS}{EXPORT_JS}</script>
</body>
</html>"""
    path = os.path.join(OUT, "index.html")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(page)
    print(f"wrote {os.path.relpath(path, REPO)} ({len(page) // 1024} KB, {sum(2 if t not in mocks.SIXTEEN_NINE else 1 for t, _, _ in mocks.GALLERY)} panels)")


if __name__ == "__main__":
    main()
