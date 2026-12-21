// La altura real incluye los controles, el área segura y el margen de la ventana.
export function reserveDockSpace(dock: HTMLDivElement | null) {
  if (!dock) return;
  const root = document.documentElement;
  const measure = () => {
    const height = dock.getBoundingClientRect().height;
    const bottom = Number.parseFloat(getComputedStyle(dock).bottom) || 0;
    root.style.setProperty("--dock-clearance", Math.ceil(height + bottom + 16) + "px");
  };
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(dock);
  window.addEventListener("resize", measure);
  return () => {
    window.removeEventListener("resize", measure);
    observer.disconnect();
    root.style.removeProperty("--dock-clearance");
  };
}
