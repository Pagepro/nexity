// Embedded in the standalone HTML. Keep the controls independent of Node and the network.
export function reportControls() {
  const pl = document.documentElement.lang === "pl";
  const filters = document.querySelector("#findings form");
  const groups = [...document.querySelectorAll("[data-severity]")];
  const searchText = new Map(
    groups.map((group) => [
      group,
      [
        group.dataset.rule,
        ...Array.from(group.children)
          .filter((child) => !child.matches(".agent-prompt"))
          .map((child) => child.textContent),
      ]
        .join(" ")
        .toLowerCase(),
    ]),
  );

  function revealText(field, open, manual = false) {
    field.hidden = !open;
    const container = field.closest(".agent-prompt");
    if (!container) return;
    const toggle = container.querySelector("[data-preview-prompt]");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? (pl ? "Ukryj" : "Hide preview") : pl ? "Podgląd" : "Preview";
    container.querySelector(".manual").hidden = !manual;
  }

  // Delegation also covers the heading panel when the selected page changes.
  document.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-copy],button[data-preview-prompt]");
    if (!button) return;
    const field = document.getElementById(button.dataset.copy || button.getAttribute("aria-controls"));
    if (!field) return;
    if (!button.dataset.copy) {
      revealText(field, field.hidden);
      return;
    }
    const wasHidden = field.hidden;
    button.dataset.label ||= button.textContent;
    let copied = false;
    try {
      await navigator.clipboard.writeText(field.value);
      copied = true;
    } catch {
      // Plain HTTP reports, including private Tailscale addresses, may lack Clipboard API access.
      field.hidden = false;
      field.focus({ preventScroll: true });
      field.select();
      try {
        copied = document.execCommand("copy");
      } catch {}
      if (copied) {
        field.hidden = wasHidden;
        button.focus({ preventScroll: true });
      } else {
        revealText(field, true, true);
        field.scrollIntoView({ block: "nearest" });
      }
    }
    button.toggleAttribute("data-done", copied);
    button.textContent = copied ? (pl ? "Skopiowano" : "Copied") : pl ? "Zaznaczono" : "Selected";
    clearTimeout(button.copyTimer);
    button.copyTimer = setTimeout(() => {
      button.textContent = button.dataset.label;
      button.removeAttribute("data-done");
    }, 2200);
  });

  function preview(container, rows, limit) {
    if (rows.length <= limit) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "show-more";
    button.setAttribute("aria-controls", container.id);
    container.after(button);
    let expanded = false;
    function update() {
      const available = rows.filter((row) => !row.hidden);
      const remaining = available.length - limit;
      button.hidden = remaining <= 0;
      button.setAttribute("aria-expanded", String(expanded));
      button.textContent = expanded
        ? pl
          ? "Pokaż mniej"
          : "Show fewer"
        : pl
          ? "Pokaż pozostałe · " + remaining
          : "Show " + remaining + " more";
      available.forEach((row, i) => row.classList.toggle("past-preview", !expanded && i >= limit));
    }
    function set(open) {
      expanded = open;
      update();
    }
    button.addEventListener("click", () => {
      set(!expanded);
      if (expanded) {
        const firstNew = rows.filter((row) => !row.hidden)[limit];
        firstNew.scrollIntoView({ block: "nearest" });
      } else {
        button.scrollIntoView({ block: "nearest" });
      }
    });
    update();
    return set;
  }

  const showGroups = preview(document.getElementById("finding-list"), groups, 5);
  document.querySelectorAll("[data-preview]").forEach((wrap, i) => {
    wrap.id = "rows-" + i;
    preview(wrap, [...wrap.querySelectorAll("tbody tr")], Number(wrap.dataset.preview));
  });

  function filter() {
    if (!filters) return;
    const term = filters.elements.namedItem("term").value.trim().toLowerCase();
    const priority = filters.elements.namedItem("priority").value;
    let visible = 0;
    for (const group of groups) {
      group.hidden = (priority && group.dataset.severity !== priority) || !searchText.get(group).includes(term);
      if (!group.hidden) visible++;
      group.classList.toggle("searching", Boolean(term));
    }
    showGroups?.(false);
    filters.querySelector("output").textContent = pl
      ? "Widoczne grupy · " + visible
      : visible + (visible === 1 ? " group" : " groups");
  }
  if (filters) {
    filters.addEventListener("submit", (e) => e.preventDefault());
    filters.addEventListener("input", filter);
    filter();
  }

  function setupToggle(button) {
    const panels = [...document.querySelectorAll(button.dataset.toggleAll)];
    if (!panels.length) return;
    const expanded = () => panels.every((panel) => panel.open);
    function update() {
      button.textContent = expanded()
        ? pl
          ? "Zwiń wszystkie"
          : "Collapse all"
        : pl
          ? "Rozwiń wszystkie"
          : "Expand all";
    }
    button.hidden = false;
    button.addEventListener("click", () => {
      const open = !expanded();
      for (const panel of panels) panel.open = open;
      update();
    });
    for (const panel of panels) panel.addEventListener("toggle", update);
    update();
  }

  for (const button of document.querySelectorAll("[data-toggle-all]")) {
    if (!button.closest("#outline-page")) setupToggle(button);
  }

  function addHeadingLinks(available, choose) {
    for (const source of document.querySelectorAll("a[data-heading-source]")) {
      if (!available.has(source.href)) continue;
      const link = document.createElement("a");
      link.className = "see-outline";
      link.setAttribute("href", "#outline");
      link.textContent = pl ? "Nagłówki ↓" : "Headings ↓";
      link.setAttribute("aria-label", (pl ? "Zobacz nagłówki strony " : "View headings for ") + source.href);
      if (choose) link.addEventListener("click", () => choose(source.href));
      source.parentElement.append(link);
    }
  }
  const view = document.getElementById("outline-page");
  if (view) {
    const picker = document.querySelector(".outline-picker");
    const search = picker.querySelector("input");
    const select = picker.querySelector("select");
    const output = picker.querySelector("output");
    const options = [...select.options];
    const panels = new Map(
      [...document.querySelectorAll("template[data-page]")].map((t) => [t.dataset.page, t.content]),
    );
    const first = document.createDocumentFragment();
    first.append(...view.childNodes);
    panels.set(options.find((o) => o.defaultSelected).value, first);
    function show(open) {
      const fragment = panels.get(select.value);
      view.replaceChildren(...(fragment ? [fragment.cloneNode(true)] : []));
      const tree = view.querySelector(".outline-tree");
      if (!tree) return;
      tree.id = "heading-tree";
      tree.querySelector(".tree").id = "heading-branches";
      tree.open = open;
      setupToggle(tree.querySelector("[data-toggle-all]"));
    }
    function narrow(value) {
      const term = search.value.toLowerCase().trim();
      const matches = options.filter((o) => (o.value + " " + o.textContent).toLowerCase().includes(term));
      select.replaceChildren(...matches);
      select.disabled = !matches.length;
      if (matches.some((o) => o.value === value)) select.value = value;
      else select.selectedIndex = matches.length ? 0 : -1;
      output.textContent = matches.length
        ? matches.length + (matches.length === 1 ? " page" : " pages")
        : "No matching pages";
      show(true);
    }
    search.addEventListener("input", () => narrow(select.value));
    select.addEventListener("change", () => show(true));
    addHeadingLinks(panels, (url) => {
      search.value = "";
      narrow(url);
    });
    if (search.value) narrow(select.value);
    else show(false);
  } else {
    const source = document.querySelector("#outline .source-url");
    if (source) addHeadingLinks(new Set([source.href]));
  }

  function reveal(hash) {
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    if (target.id === "outline") {
      const tree = document.getElementById("heading-tree");
      if (tree) tree.open = true;
    }
    if (target.matches("[data-severity]")) {
      filters?.reset();
      filter();
      if (target.classList.contains("past-preview")) showGroups?.(true);
    }
    if (target.matches("details")) target.open = true;
    for (
      let parent = target.parentElement?.closest("details");
      parent;
      parent = parent.parentElement?.closest("details")
    )
      parent.open = true;
  }
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener("click", () => reveal(a.hash)));
  addEventListener("hashchange", () => reveal(location.hash));
  if (location.hash) reveal(location.hash);
  let collapsed;
  addEventListener("beforeprint", () => {
    if (collapsed) return;
    collapsed = document.querySelectorAll("details:not([open])");
    for (const group of collapsed) group.open = true;
  });
  addEventListener("afterprint", () => {
    for (const group of collapsed || []) group.open = false;
    collapsed = null;
  });
}
