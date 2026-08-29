let lastTarget = null;
let lastPoint = null;
let highlightTimer = null;

const NON_TEXT_TYPES = ["checkbox", "radio", "submit", "button", "file", "hidden", "range", "color"];

function isEditableElement(el) {
  if (!(el instanceof Element)) {
    return false;
  }
  if (el.isContentEditable) {
    return true;
  }
  if (el.tagName === "TEXTAREA") {
    return true;
  }
  if (el.tagName === "INPUT") {
    return !NON_TEXT_TYPES.includes(el.type);
  }
  return false;
}

function editableFromEvent(event) {
  for (const node of event.composedPath()) {
    if (isEditableElement(node)) {
      return node;
    }
  }
  return null;
}

document.addEventListener(
  "contextmenu",
  (event) => {
    const editable = editableFromEvent(event);
    if (editable) {
      lastTarget = editable;
    }
    lastPoint = { x: event.clientX, y: event.clientY };
  },
  true
);

document.addEventListener(
  "focusin",
  (event) => {
    const editable = editableFromEvent(event);
    if (editable) {
      lastTarget = editable;
    }
  },
  true
);

function targetFromPoint() {
  if (!lastPoint) {
    return null;
  }
  const atPoint = document.elementFromPoint(lastPoint.x, lastPoint.y);
  let el = atPoint;
  while (el && el !== document.documentElement) {
    if (isEditableElement(el)) {
      return el;
    }
    el = el.parentElement;
  }
  return null;
}

function resolveTarget() {
  if (lastTarget && lastTarget.isConnected) {
    return lastTarget;
  }
  const fromPoint = targetFromPoint();
  if (fromPoint) {
    return fromPoint;
  }
  const active = document.activeElement;
  return active && isEditableElement(active) ? active : null;
}

function insertIntoFormElement(el, value) {
  const start = el.selectionStart != null ? el.selectionStart : el.value.length;
  const end = el.selectionEnd != null ? el.selectionEnd : el.value.length;

  if (typeof el.setRangeText === "function") {
    el.setRangeText(value, start, end, "end");
  } else {
    el.value = el.value.slice(0, start) + value + el.value.slice(end);
  }

  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  el.focus();
}

function insertIntoEditable(el, value) {
  el.focus();
  const inserted = document.execCommand("insertText", false, value);
  if (!inserted) {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(document.createTextNode(value));
    } else {
      el.appendChild(document.createTextNode(value));
    }
  }
}

function flash(el) {
  const original = el.style.outline;
  el.style.outline = "2px solid #1a73e8";
  el.style.outlineOffset = "2px";
  clearTimeout(highlightTimer);
  highlightTimer = setTimeout(() => {
    el.style.outline = original;
    el.style.outlineOffset = "";
  }, 1500);
}

function fillValue(value) {
  const target = resolveTarget();
  if (!target) {
    return false;
  }
  try {
    if (target.isContentEditable) {
      insertIntoEditable(target, value);
    } else {
      insertIntoFormElement(target, value);
    }
    flash(target);
    lastTarget = null;
    lastPoint = null;
    console.info("Autofill: inserted into", target.tagName, target.id || "");
    return true;
  } catch (err) {
    console.error("Autofill: insertion failed", err);
    return false;
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === "FILL_FIELD") {
    const target = resolveTarget();
    if (!target) {
      console.warn("Autofill: no editable target found");
      return;
    }
    sendResponse(fillValue(message.value));
  }
});