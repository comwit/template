let activeWork = 0;

/** Explicitly protect non-form work (uploads, external SDKs, custom editors). */
export function holdAppUpdate() {
  if (typeof window === "undefined") return () => {};
  activeWork++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeWork--;
    window.dispatchEvent(new Event("comwit:work-end"));
  };
}

/** Edits are retained until reverted, reset, or removed by navigation. Submit is not proof of save. */
export function trackUpdateSafety(onChange: () => void) {
  const dirty = new Set<Element>();
  const initial = new WeakMap<Element, string>();
  const selector = 'input,textarea,select,[contenteditable="true"],[role="textbox"]';
  const value = (element: Element) => {
    if (element instanceof HTMLInputElement) return `${element.value}:${element.checked}`;
    if (element instanceof HTMLSelectElement) return JSON.stringify([...element.selectedOptions].map(o => o.value));
    if (element instanceof HTMLTextAreaElement) return element.value;
    return element.textContent ?? "";
  };
  const editable = (target: EventTarget | null) => target instanceof Element ? target.closest(selector) : null;
  const remember = (event: Event) => {
    const element = editable(event.target);
    if (element && !initial.has(element)) initial.set(element, value(element));
  };
  const edit = (event: Event) => {
    const element = editable(event.target);
    if (element) {
      if (initial.has(element) && initial.get(element) === value(element)) dirty.delete(element);
      else dirty.add(element);
    }
    onChange();
  };
  const reset = (event: Event) => {
    setTimeout(() => {
      if (event.defaultPrevented) return;
      for (const element of dirty) {
        if (event.target instanceof Element && event.target.contains(element)
          && initial.has(element) && initial.get(element) === value(element)) dirty.delete(element);
      }
      onChange();
    });
  };
  const end = onChange;
  document.addEventListener("focusin", remember, true);
  document.addEventListener("beforeinput", remember, true);
  document.addEventListener("input", edit, true);
  document.addEventListener("change", edit, true);
  document.addEventListener("reset", reset, true);
  document.addEventListener("focusout", onChange);
  window.addEventListener("comwit:work-end", end);
  const observer = new MutationObserver(onChange);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-busy", "data-update-blocked"] });
  return {
    safe() {
      for (const element of dirty) if (!element.isConnected) dirty.delete(element);
      // Payment SDK work may outlive the network request that prepared it.
      return activeWork === 0 && dirty.size === 0 && !editable(document.activeElement)
        && !/\/(checkout|payment|payments|pay)(\/|$)/i.test(window.location.pathname)
        && !document.querySelector('[aria-busy="true"],[data-update-blocked="true"]');
    },
    stop() {
      observer.disconnect();
      document.removeEventListener("focusin", remember, true);
      document.removeEventListener("beforeinput", remember, true);
      document.removeEventListener("input", edit, true);
      document.removeEventListener("change", edit, true);
      document.removeEventListener("reset", reset, true);
      document.removeEventListener("focusout", onChange);
      window.removeEventListener("comwit:work-end", end);
    },
  };
}
