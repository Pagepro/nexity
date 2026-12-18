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

function cell(label, value) {
  const text = esc(value === "" ? "—" : (value ?? "—"));
  return ["URL", "Canonical", "Path", "Route"].includes(label) ? text.replace(/\/(?=[^/])/g, "/<wbr>") : text;
}

export function table(labels, rows, { limit = 5, rowClass } = {}) {
  if (!rows.length) return '<p class="meta">No rows recorded.</p>';
  const columns = labels
    .map((label, i) => (label && rows.some((row) => row[i] != null && row[i] !== "") ? i : -1))
    .filter((i) => i >= 0);
  const head = columns.map((i) => `<th scope="col">${esc(labels[i])}</th>`).join("");
  const body = rows
    .map(
      (row, index) =>
        `<tr${rowClass ? ` class="${esc(rowClass(index))}"` : ""}>${columns.map((i) => `<td data-label="${esc(labels[i])}">${cell(labels[i], row[i])}</td>`).join("")}</tr>`,
    )
    .join("");
  const preview = limit && rows.length > limit ? ` data-preview="${esc(limit)}"` : "";
  return `<div class="tablewrap"${preview}><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

export const plural = (n, term) => `${n} ${term}${n === 1 ? "" : "s"}`;
