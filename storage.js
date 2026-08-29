const STORAGE_KEY = "fields";

async function getFields() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || [];
}

async function saveFields(fields) {
  await chrome.storage.local.set({ [STORAGE_KEY]: fields });
}

async function addField(key, value) {
  const fields = await getFields();
  fields.push({ id: crypto.randomUUID(), key: key, value: value });
  await saveFields(fields);
  return fields;
}

async function updateField(id, key, value) {
  const fields = await getFields();
  const field = fields.find((f) => f.id === id);
  if (field) {
    field.key = key;
    field.value = value;
    await saveFields(fields);
  }
  return fields;
}

async function deleteField(id) {
  const fields = await getFields();
  const next = fields.filter((f) => f.id !== id);
  await saveFields(next);
  return next;
}