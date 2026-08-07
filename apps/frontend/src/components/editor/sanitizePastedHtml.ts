/**
 * Normalize list HTML for paste / save:
 * 1. Never leave `<p>` (or other blocks) as direct children of `ul`/`ol`.
 * 2. Unwrap `<p>` inside `<li>` so lists serialize as `<li>text</li>`.
 */
export function sanitizeEditorHtml(html: string): string {
  if (typeof window === "undefined" || !html.trim()) return html;

  const template = document.createElement("template");
  template.innerHTML = html;

  const blockSelector = "p, h1, h2, h3, h4, h5, h6, div, blockquote";

  // `<ul><p>…</p></ul>` → `<ul><li>…</li></ul>`
  template.content.querySelectorAll("ul, ol").forEach((list) => {
    Array.from(list.children).forEach((child) => {
      if (child.tagName === "LI") return;

      if (child.matches(blockSelector)) {
        const li = document.createElement("li");
        while (child.firstChild) {
          li.appendChild(child.firstChild);
        }
        list.replaceChild(li, child);
        return;
      }

      const li = document.createElement("li");
      list.replaceChild(li, child);
      li.appendChild(child);
    });
  });

  // `<li><p>…</p></li>` → `<li>…</li>` (keep nested lists / other blocks)
  template.content.querySelectorAll("li > p").forEach((paragraph) => {
    const parent = paragraph.parentElement;
    if (!parent) return;

    while (paragraph.firstChild) {
      parent.insertBefore(paragraph.firstChild, paragraph);
    }
    paragraph.remove();
  });

  return template.innerHTML;
}
