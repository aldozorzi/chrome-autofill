importScripts("storage.js");

const ROOT_MENU_ID = "fields-filler-root";

async function refreshMenus() {
  await chrome.contextMenus.removeAll();

  const fields = await getFields();
  if (fields.length === 0) {
    return;
  }

  chrome.contextMenus.create({
    id: ROOT_MENU_ID,
    title: "Autofill",
    contexts: ["editable"]
  });

  for (const field of fields) {
    chrome.contextMenus.create({
      id: field.id,
      title: field.key,
      parentId: ROOT_MENU_ID,
      contexts: ["editable"]
    });
  }
}

async function notifyError(message) {
  try {
    await chrome.notifications.create({
      type: "basic",
      iconUrl: "icons/icon128.png",
      title: "Autofill",
      message: message
    });
  } catch (err) {
    console.warn("Autofill: notification failed", err);
  }
}

async function deliverValue(tabId, value) {
  for (let attempt = 0; attempt < 2; attempt++) {
    let resp = null;
    let rejected = false;
    try {
      resp = await chrome.tabs.sendMessage(tabId, { type: "FILL_FIELD", value });
    } catch (err) {
      rejected = true;
    }
    if (!rejected && resp === true) {
      return { ok: true, inserted: true };
    }
    if (attempt === 1) {
      return rejected ? { ok: false } : { ok: true, inserted: false };
    }
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tabId, allFrames: true },
        files: ["content.js"]
      });
    } catch (err2) {
      return { ok: false };
    }
  }
  return { ok: true, inserted: false };
}

async function handleMenuItemClick(tabId, menuItemId) {
  const fields = await getFields();
  const field = fields.find((f) => f.id === menuItemId);
  if (!field) {
    return;
  }

  const result = await deliverValue(tabId, field.value);
  if (!result.ok) {
    notifyError("Cannot access this page (restricted URL?). Reload the page and try again.");
  } else if (!result.inserted) {
    notifyError("No editable input found under the mouse.");
  }
}

chrome.runtime.onInstalled.addListener(refreshMenus);
chrome.runtime.onStartup.addListener(refreshMenus);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.fields) {
    refreshMenus();
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab || !tab.id || info.menuItemId === ROOT_MENU_ID) {
    return;
  }
  handleMenuItemClick(tab.id, info.menuItemId);
});