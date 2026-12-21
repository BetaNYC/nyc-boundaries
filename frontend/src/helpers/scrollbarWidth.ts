// Sets --scrollbar on the panel to the width of the list's scrollbar
// The title line pads by it to keep its webpage link over the rows' links
export function scrollbarWidth(list: HTMLElement) {
  const panel = list.closest('aside');
  const update = () =>
    panel?.style.setProperty('--scrollbar', `${list.offsetWidth - list.clientWidth}px`);
  // The content box narrows when a scrollbar appears
  const observer = new ResizeObserver(update);
  observer.observe(list);
  update();
  return {
    destroy() {
      observer.disconnect();
      panel?.style.removeProperty('--scrollbar');
    }
  };
}
