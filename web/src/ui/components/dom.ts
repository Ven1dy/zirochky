/** Tiny DOM helpers shared by the UI components. */

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls = '',
  parent?: HTMLElement,
  html?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}

/** A <button> that never takes keyboard focus (the game owns the keyboard). */
export function button(cls: string, parent: HTMLElement, html: string, label?: string): HTMLButtonElement {
  const b = el('button', cls, parent, html);
  b.type = 'button';
  b.tabIndex = -1;
  // A click would still focus it (tabIndex -1 only skips Tab) and leave a focus ring behind.
  b.addEventListener('mousedown', (e) => e.preventDefault());
  if (label) b.setAttribute('aria-label', label);
  return b;
}

/** Restart a CSS animation that is bound to a class. */
export function replay(node: HTMLElement, cls: string): void {
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
}

export const heroSrc = (id: string, frame: number): string =>
  `${import.meta.env.BASE_URL}heroes/${id}/front_${frame}.webp`;

export interface Component {
  update(s: import('../types').UiState, dt: number): void;
}
