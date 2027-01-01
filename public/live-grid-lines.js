function dividerGradient(direction, tracks) {
  const sizes = tracks
    .split(/\s+/)
    .filter((track) => track.endsWith("px"))
    .map(parseFloat);
  let boundary = 0;
  const stops = sizes.slice(0, -1).map((size) => {
    boundary += size;
    const start = boundary - 0.5;
    const end = boundary + 0.5;
    return `transparent ${start}px, rgba(255, 255, 255, 0.12) ${start}px ${end}px, transparent ${end}px`;
  });

  return stops.length && `linear-gradient(${direction}, ${stops.join(", ")})`;
}

/** @param {HTMLElement} grid */
export function observeLiveGridLines(grid) {
  function update() {
    const { gridTemplateColumns, gridTemplateRows } = getComputedStyle(grid);
    const columns =
      grid.clientHeight && dividerGradient("to right", gridTemplateColumns);
    const rows =
      grid.clientHeight && dividerGradient("to bottom", gridTemplateRows);
    grid.style.setProperty("--live-games-column-lines", columns || "none");
    grid.style.setProperty("--live-games-row-lines", rows || "none");
  }

  const resize = new ResizeObserver(update);

  function observeTracks() {
    resize.disconnect();
    resize.observe(grid);
    for (const cell of grid.children) resize.observe(cell);
  }

  const children = new MutationObserver((records) => {
    if (
      records.some(
        (record) => record.target === grid && record.type === "childList"
      )
    ) {
      observeTracks();
      update();
    } else if (
      records.some(
        (record) =>
          record.type === "attributes" &&
          (record.target === grid || record.target.parentNode === grid)
      )
    ) {
      update();
    }
  });

  children.observe(grid, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden"],
  });
  observeTracks();
  update();

  return () => {
    children.disconnect();
    resize.disconnect();
    grid.style.removeProperty("--live-games-column-lines");
    grid.style.removeProperty("--live-games-row-lines");
  };
}
