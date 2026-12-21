/* Tiny DOM helpers: build elements with createElement and textContent only (no innerHTML with data).
   Attributes: strings and numbers are set as attributes, `true` sets a bare attribute, `false`/`null`/`undefined` skip it,
   and a function under `onXxx` adds an event listener for `xxx`. */

export type Handler = (event: Event) => void;
export type Attrs = Record<string, string | number | boolean | Handler | null | undefined>;
export type Child = Node | string | number | false | null | undefined | readonly Child[];

function applyAttr(el: Element, key: string, value: Attrs[string]): void {
  if (typeof value === "function") {
    if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    return;
  }
  if (value === false || value === null || value === undefined) return;
  el.setAttribute(key, value === true ? "" : String(value));
}

function appendChildren(parent: Node, children: readonly Child[]): void {
  for (const child of children) {
    if (child === false || child === null || child === undefined) continue;
    if (Array.isArray(child)) appendChildren(parent, child);
    else if (typeof child === "string" || typeof child === "number")
      parent.appendChild(document.createTextNode(String(child)));
    else parent.appendChild(child as Node);
  }
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) applyAttr(el, key, value);
  appendChildren(el, children);
  return el;
}

/* SVG elements live in their own namespace; the attributes work the same way. */
export function svgEl(tag: string, attrs: Attrs = {}, ...children: Child[]): SVGElement {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) applyAttr(el, key, value);
  appendChildren(el, children);
  return el;
}
