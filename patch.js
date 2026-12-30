// Brings what is on screen to new markup by changing only what differs: an element that stays the same is the same
// element, so it keeps its focus and its animation, and nothing around a changed number is drawn again.
const kind = n => (n.nodeType === 1 ? `${n.localName}.${(n.getAttribute("class") || "").split(" ")[0]}` : n.nodeType);

function attrs(el, to) {
  for (const { name } of [...el.attributes]) if (!to.hasAttribute(name)) el.removeAttribute(name);
  for (const { name, value } of to.attributes) if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

function children(el, to) {
  let at = el.firstChild;
  for (const want of [...to.childNodes]) {
    let same = at;
    while (same && kind(same) !== kind(want)) same = same.nextSibling;
    if (!same) { el.insertBefore(want, at); continue; }
    while (at !== same) { const gone = at; at = at.nextSibling; gone.remove(); }
    at = same.nextSibling;
    node(same, want);
  }
  while (at) { const gone = at; at = at.nextSibling; gone.remove(); }
}

function node(el, to) {
  if (el.nodeType !== 1) { if (el.nodeValue !== to.nodeValue) el.nodeValue = to.nodeValue; return; }
  if (el.isEqualNode(to)) return;
  attrs(el, to);
  children(el, to);
}

const parsed = html => { const t = document.createElement("template"); t.innerHTML = html; return t.content; };
/** Everything inside `el`. */
export const patchInside = (el, html) => children(el, parsed(html));
/** `el` itself, from the markup of one element. */
export const patch = (el, html) => node(el, parsed(html.trim()).firstElementChild);
