import { useEffect, useRef } from "react";

export function useScrollFade() {
  const frameRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const scroll = scrollRef.current;
    const content = contentRef.current;
    if (!frame || !scroll || !content) return;

    const update = () => {
      frame.toggleAttribute("data-scroll-above", scroll.scrollTop > 1);
      frame.toggleAttribute(
        "data-scroll-below",
        scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop > 1
      );
    };

    const observer = new ResizeObserver(update);
    observer.observe(scroll);
    observer.observe(content);
    scroll.addEventListener("scroll", update, { passive: true });
    update();

    return () => {
      observer.disconnect();
      scroll.removeEventListener("scroll", update);
    };
  }, []);

  return { frameRef, scrollRef, contentRef };
}
