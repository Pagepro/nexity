// Embedded in the standalone HTML. Keep the controls independent of Node and the network.
export function reportControls() {
  const pl = document.documentElement.lang === "pl";
  const filters = document.querySelector("#findings form");
  const groups = [...document.querySelectorAll("[data-severity]")];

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
      group.hidden =
        (priority && group.dataset.severity !== priority) || !group.textContent.toLowerCase().includes(term);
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

  for (const button of document.querySelectorAll("[data-toggle-all]")) {
    const panels = [...document.querySelectorAll(button.dataset.toggleAll)];
    if (!panels.length) continue;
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
