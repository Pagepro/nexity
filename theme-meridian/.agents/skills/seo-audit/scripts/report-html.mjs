import { address } from "./http.mjs";

export const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );

export function pageSource(url, pl = false, { compact = false, headings = false, open = true } = {}) {
  const href = address(url);
  if (!href) return "";
  const attrs = `href="${esc(href)}" target="_blank" rel="noopener noreferrer"`;
  const label = pl ? "Otwórz stronę" : "Open page";
  const path = esc(href).replace(/\/(?=[^/])/g, "/<wbr>");
  const action = open ? `<a class="open-page" ${attrs} aria-label="${label} · ${esc(href)}">${label} ↗</a>` : "";
  return `<span class="page-source${compact ? " compact" : ""}"><a class="source-url" ${attrs}${headings ? " data-heading-source" : ""}>${path}</a>${action}</span>`;
}

function cell(label, value, pl, source) {
  if (label === "URL" && address(value)) return pageSource(value, pl, { compact: true, open: false, ...source });
  const text = esc(value === "" ? "—" : (value ?? "—"));
  return ["URL", "Canonical", "Path", "Route"].includes(label) ? text.replace(/\/(?=[^/])/g, "/<wbr>") : text;
}

export function table(labels, rows, { limit = 5, rowClass, pl = false, source } = {}) {
  if (!rows.length) return '<p class="meta">No rows recorded.</p>';
  const columns = labels
    .map((label, i) => (label && rows.some((row) => row[i] != null && row[i] !== "") ? i : -1))
    .filter((i) => i >= 0);
  const head = columns.map((i) => `<th scope="col">${esc(labels[i])}</th>`).join("");
  const body = rows
    .map(
      (row, index) =>
        `<tr${rowClass ? ` class="${esc(rowClass(index))}"` : ""}>${columns.map((i) => `<td data-label="${esc(labels[i])}">${cell(labels[i], row[i], pl, source)}</td>`).join("")}</tr>`,
    )
    .join("");
  const preview = limit && rows.length > limit ? ` data-preview="${esc(limit)}"` : "";
  return `<div class="tablewrap"${preview}><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

export const plural = (n, term) => `${n} ${term}${n === 1 ? "" : "s"}`;
