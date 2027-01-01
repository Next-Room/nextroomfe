const labelUpdates = new WeakMap();
let labelObserver;

function fitMiddle(text, width, label, percentage) {
  label.style.removeProperty("font-size");
  const measure = document.createElement("span");
  measure.style.cssText =
    "position:absolute;visibility:hidden;white-space:nowrap;inline-size:max-content";
  label.append(measure);

  const measureWidth = (value) => {
    measure.textContent = value;
    return measure.getBoundingClientRect().width;
  };

  try {
    if (measureWidth(text) <= width) return text;

    const suffix = percentage ? `(${percentage})` : "";
    const code = suffix ? text.slice(0, -suffix.length) : text;
    const characters = Array.from(code);
    for (
      let visible = characters.length - 1;
      visible >= (suffix ? 1 : 2);
      visible--
    ) {
      const start = characters.slice(0, Math.ceil(visible / 2)).join("");
      const end = characters
        .slice(characters.length - Math.floor(visible / 2))
        .join("");
      const candidate = start + ".." + end + suffix;
      if (measureWidth(candidate) <= width) return candidate;
    }

    if (percentage) {
      if (measureWidth(".." + suffix) <= width) return ".." + suffix;
      if (measureWidth(suffix) <= width) return suffix;
      const percentageWidth = measureWidth(percentage);
      if (percentageWidth > width) {
        const fontSize = parseFloat(getComputedStyle(label).fontSize);
        label.style.fontSize = `${(fontSize * width) / percentageWidth}px`;
      }
      return percentage;
    }

    return characters.length > 2
      ? characters[0] + ".." + characters.at(-1)
      : text;
  } finally {
    measure.remove();
  }
}

/**
 * @param {HTMLElement} label
 * @param {string} text
 * @param {(value: string) => void} updateText
 * @param {string} [percentage]
 */
export function observeHintLabel(label, text, updateText, percentage) {
  const row = label.closest("li");
  if (!row) return () => {};

  if (!labelObserver) {
    labelObserver = new ResizeObserver((entries) => {
      for (const { target } of entries) labelUpdates.get(target)?.();
    });
  }

  let lastWidth;
  function update(force = false) {
    const width = row.getBoundingClientRect().width;
    if (!width || (lastWidth === width && !force)) return;
    lastWidth = width;
    updateText(fitMiddle(text, width, label, percentage));
  }

  labelUpdates.set(row, update);
  labelObserver.observe(row);
  update();
  document.fonts.ready.then(() => {
    if (labelUpdates.get(row) === update) update(true);
  });

  return () => {
    labelObserver.unobserve(row);
    labelUpdates.delete(row);
  };
}
