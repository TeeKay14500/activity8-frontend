import { API_BASE_URL } from "./config.js";
import { recordService } from "./data.js";

const STATUSES = ["Pending", "In progress", "Completed"];

const form = document.getElementById("record-form");
const formHeading = document.getElementById("form-heading");
const editingNote = document.getElementById("editing-note");
const titleInput = document.getElementById("title");
const categoryInput = document.getElementById("category");
const descriptionInput = document.getElementById("description");
const statusInput = document.getElementById("status");
const saveBtn = document.getElementById("save-btn");
const cancelBtn = document.getElementById("cancel-btn");
const searchInput = document.getElementById("search");
const filterStatus = document.getElementById("filter-status");
const messageBox = document.getElementById("message");
const countBox = document.getElementById("count");
const listBox = document.getElementById("record-list");
const detailsBox = document.getElementById("details");
const detailsBody = document.getElementById("details-body");
const closeDetailsBtn = document.getElementById("close-details");

let records = [];
let editingId = null;
let loadFailed = false;

// About links point at the live backend
document.getElementById("api-guide-link").href = API_BASE_URL + "/";
document.getElementById("health-link").href = API_BASE_URL + "/health";

function showMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = "message " + type;
  messageBox.hidden = false;
}

function clearMessage() {
  messageBox.hidden = true;
  messageBox.textContent = "";
}

// Browser-side checks for quick feedback. The backend checks every request again.
function readAndValidate() {
  const record = {
    title: titleInput.value.trim(),
    category: categoryInput.value.trim(),
    description: descriptionInput.value.trim(),
    status: statusInput.value,
  };
  if (record.title.length < 3 || record.title.length > 80) {
    return { error: "Title must have 3 to 80 characters.", field: titleInput };
  }
  if (record.category.length < 2 || record.category.length > 40) {
    return { error: "Category must have 2 to 40 characters.", field: categoryInput };
  }
  if (record.description.length < 5 || record.description.length > 300) {
    return { error: "Description must have 5 to 300 characters.", field: descriptionInput };
  }
  if (!STATUSES.includes(record.status)) {
    return { error: "Choose Pending, In progress or Completed.", field: statusInput };
  }
  return { record };
}

function statusClass(status) {
  return status.toLowerCase().replace(/\s+/g, "-");
}

function makeButton(label, className, handler) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  if (className) button.className = className;
  button.addEventListener("click", handler);
  return button;
}

function getFiltered() {
  const term = searchInput.value.trim().toLowerCase();
  const status = filterStatus.value;
  return records.filter((record) => {
    const matchesTitle = record.title.toLowerCase().includes(term);
    const matchesStatus = status === "" || record.status === status;
    return matchesTitle && matchesStatus;
  });
}

function render() {
  const shown = getFiltered();
  listBox.replaceChildren();

  countBox.textContent = `Showing ${shown.length} of ${records.length} record${records.length === 1 ? "" : "s"}.`;

  if (shown.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = records.length === 0
      ? "No records yet. Add the first request using the form above."
      : "No records match your search or filter.";
    listBox.appendChild(empty);
    return;
  }

  for (const record of shown) {
    const card = document.createElement("article");
    card.className = "record-card";

    const heading = document.createElement("h3");
    heading.textContent = `#${record.id} ${record.title}`;

    const badge = document.createElement("span");
    badge.className = "badge " + statusClass(record.status);
    badge.textContent = record.status;

    const category = document.createElement("p");
    category.textContent = "Category: " + record.category;

    const buttons = document.createElement("div");
    buttons.className = "buttons";
    buttons.append(
      makeButton("View", "secondary", () => viewRecord(record.id)),
      makeButton("Edit", "secondary", () => startEdit(record.id)),
      makeButton("Delete", "danger", () => deleteRecord(record.id))
    );

    card.append(heading, badge, category, buttons);
    listBox.appendChild(card);
  }
}

async function loadRecords() {
  showMessage("Loading records...", "info");
  try {
    records = await recordService.list();
    loadFailed = false;
    clearMessage();
  } catch (error) {
    loadFailed = true;
    records = [];
    showMessage("Could not load records: " + error.message, "error");
  }
  render();
  if (loadFailed) countBox.textContent = "Records are unavailable right now.";
}

async function viewRecord(id) {
  try {
    const record = await recordService.get(id);
    detailsBody.replaceChildren();
    const rows = [
      ["ID", String(record.id)],
      ["Title", record.title],
      ["Category", record.category],
      ["Description", record.description],
      ["Status", record.status],
    ];
    for (const [label, value] of rows) {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      detailsBody.append(dt, dd);
    }
    detailsBox.hidden = false;
    detailsBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (error) {
    showMessage("Could not load that record: " + error.message, "error");
  }
}

function startEdit(id) {
  const record = records.find((item) => item.id === id);
  if (!record) {
    showMessage("That record is no longer in the list. Reloading.", "error");
    loadRecords();
    return;
  }
  editingId = record.id;
  titleInput.value = record.title;
  categoryInput.value = record.category;
  descriptionInput.value = record.description;
  statusInput.value = record.status;
  formHeading.textContent = "Edit request";
  editingNote.textContent = `Editing record #${record.id}. The ID cannot be changed.`;
  editingNote.hidden = false;
  saveBtn.textContent = "Save changes";
  cancelBtn.hidden = false;
  clearMessage();
  form.scrollIntoView({ behavior: "smooth", block: "start" });
  titleInput.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  statusInput.value = "Pending";
  formHeading.textContent = "Add a request";
  editingNote.hidden = true;
  saveBtn.textContent = "Add record";
  cancelBtn.hidden = true;
}

async function deleteRecord(id) {
  if (!window.confirm(`Delete record #${id}? This cannot be undone.`)) return;
  try {
    await recordService.remove(id);
    if (editingId === id) resetForm();
    detailsBox.hidden = true;
    await loadRecords();
    showMessage("Record deleted successfully.", "success");
  } catch (error) {
    showMessage("Delete failed: " + error.message, "error");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearMessage();

  const { record, error, field } = readAndValidate();
  if (error) {
    showMessage(error, "error");
    field.focus();
    return;
  }

  saveBtn.disabled = true;
  const wasEditing = editingId !== null;
  try {
    if (wasEditing) {
      await recordService.update(editingId, record);
    } else {
      await recordService.create(record);
    }
    resetForm();
    await loadRecords();
    // Success is shown only after the backend confirmed the action.
    showMessage(wasEditing ? "Record updated successfully." : "Record added successfully.", "success");
  } catch (err) {
    // Keep the input so the user can try again.
    showMessage((wasEditing ? "Update failed: " : "Add failed: ") + err.message, "error");
  } finally {
    saveBtn.disabled = false;
  }
});

cancelBtn.addEventListener("click", () => {
  resetForm();
  showMessage("Edit cancelled. The stored record was not changed.", "info");
});

closeDetailsBtn.addEventListener("click", () => {
  detailsBox.hidden = true;
});

searchInput.addEventListener("input", render);
filterStatus.addEventListener("change", render);

loadRecords();
