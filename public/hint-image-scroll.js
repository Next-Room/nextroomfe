/** @param {HTMLElement} gallery */
export function observeHintImageScroll(gallery) {
  const row = gallery.querySelector(".hint-detail__images");
  const previous = gallery.querySelector("[data-image-scroll='previous']");
  const next = gallery.querySelector("[data-image-scroll='next']");

  function update() {
    const maxScroll = row.scrollWidth - row.clientWidth;
    const hasOverflow = row.clientWidth > 0 && maxScroll > 1;
    row.tabIndex = hasOverflow ? 0 : -1;
    previous.hidden = !hasOverflow || row.scrollLeft <= 1;
    next.hidden = !hasOverflow || row.scrollLeft >= maxScroll - 1;
  }

  const scrollPrevious = () => row.scrollBy({ left: -row.clientWidth * 0.75 });
  const scrollNext = () => row.scrollBy({ left: row.clientWidth * 0.75 });
  previous.addEventListener("click", scrollPrevious);
  next.addEventListener("click", scrollNext);
  row.addEventListener("scroll", update, { passive: true });

  const resize = new ResizeObserver(update);
  resize.observe(row);
  for (const thumbnail of row.children) resize.observe(thumbnail);
  update();

  return () => {
    resize.disconnect();
    row.removeEventListener("scroll", update);
    previous.removeEventListener("click", scrollPrevious);
    next.removeEventListener("click", scrollNext);
  };
}
