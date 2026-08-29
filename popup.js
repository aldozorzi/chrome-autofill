const addForm = document.getElementById("add-form");
const addKey = document.getElementById("add-key");
const addValue = document.getElementById("add-value");
const fieldList = document.getElementById("field-list");
const emptyState = document.getElementById("empty-state");

async function render() {
  const fields = await getFields();
  fieldList.innerHTML = "";

  emptyState.hidden = fields.length > 0;

  for (const field of fields) {
    const li = document.createElement("li");
    li.className = "field-row";
    li.dataset.id = field.id;

    const keyInput = document.createElement("input");
    keyInput.type = "text";
    keyInput.className = "row-key";
    keyInput.value = field.key;
    keyInput.disabled = true;

    const valueInput = document.createElement("input");
    valueInput.type = "text";
    valueInput.className = "row-value";
    valueInput.value = field.value;
    valueInput.disabled = true;

    const editBtn = document.createElement("button");
    editBtn.className = "btn row-edit";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => toggleEdit(li, keyInput, valueInput, editBtn, field));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn btn-danger row-delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", async () => {
      if (confirm(`Delete field "${field.key}"?`)) {
        await deleteField(field.id);
        await render();
      }
    });

    li.append(keyInput, valueInput, editBtn, deleteBtn);
    fieldList.appendChild(li);
  }
}

function toggleEdit(li, keyInput, valueInput, editBtn, field) {
  const editing = !keyInput.disabled;

  if (editing) {
    const key = keyInput.value.trim();
    if (!key) {
      alert("Label cannot be empty.");
      return;
    }
    updateField(field.id, key, valueInput.value).then(render);
  } else {
    keyInput.disabled = false;
    valueInput.disabled = false;
    editBtn.textContent = "Save";
    keyInput.focus();
  }
}

addForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const key = addKey.value.trim();
  if (!key) {
    alert("Label cannot be empty.");
    return;
  }
  await addField(key, addValue.value);
  addKey.value = "";
  addValue.value = "";
  await render();
  addKey.focus();
});

render();