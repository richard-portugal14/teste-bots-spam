import {
  createCompany, createContact, deleteCompany, getCompanies, getCompany, getContacts, updateCompany,
} from "./api.js";
import { closeDialog, showDialog } from "./dialog.js";

const companySearch = document.querySelector("#company-search");
const contactSearch = document.querySelector("#contact-search");
const contactStatus = document.querySelector("#contact-status");
let companies = [];
let contacts = [];
let contactRequestId = 0;
let editingCompanyId = null;
let deletingCompanyId = null;
let contactFormRequestId = 0;

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "—" : new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(date);
}

function cell(text, className = "") {
  const element = document.createElement("td");
  if (className) element.className = className;
  element.textContent = text || "—";
  return element;
}

function stateRow(tableBody, columnCount, title, detail, kind = "empty", retry = null) {
  tableBody.replaceChildren();
  const row = document.createElement("tr");
  const column = document.createElement("td");
  column.colSpan = columnCount;
  const state = document.createElement("div");
  state.className = `table-empty table-state-${kind}`;
  if (kind === "loading") {
    const spinner = document.createElement("span");
    spinner.className = "loading-spinner";
    spinner.setAttribute("aria-hidden", "true");
    state.append(spinner);
  }
  const heading = document.createElement("strong");
  heading.textContent = title;
  const explanation = document.createElement("span");
  explanation.textContent = detail;
  state.append(heading, explanation);
  if (retry) {
    const button = document.createElement("button");
    button.className = "inline-action";
    button.type = "button";
    button.textContent = "Tentar novamente";
    button.addEventListener("click", retry, { once: true });
    state.append(button);
  }
  column.append(state);
  row.append(column);
  tableBody.append(row);
}

function renderCompanies() {
  const tableBody = document.querySelector("#companies-table-body");
  document.querySelector("#companies-count").textContent = `${companies.length} ${companies.length === 1 ? "empresa cadastrada" : "empresas cadastradas"}`;
  const term = companySearch.value.trim().toLocaleLowerCase("pt-BR");
  const matches = companies.filter((company) =>
    [company.name, company.domain, company.website, company.industry]
      .some((value) => value?.toLocaleLowerCase("pt-BR").includes(term)),
  );
  if (matches.length === 0) {
    stateRow(
      tableBody,
      5,
      term ? "Nenhuma empresa corresponde à busca" : "Nenhuma empresa cadastrada",
      term ? "Tente outro nome, domínio ou segmento." : "As empresas cadastradas no banco aparecerão aqui.",
    );
    return;
  }

  tableBody.replaceChildren();
  matches.forEach((company) => {
    const row = document.createElement("tr");
    const name = cell(company.name, "primary-cell");
    const domain = cell(company.domain || company.website);
    const industry = cell(company.industry);
    const created = cell(formatDate(company.created_at));
    const actions = document.createElement("td");
    actions.className = "actions-cell";
    const edit = document.createElement("button");
    edit.className = "table-action";
    edit.type = "button";
    edit.dataset.companyAction = "edit";
    edit.dataset.companyId = company.id;
    edit.textContent = "Editar";
    const remove = document.createElement("button");
    remove.className = "table-action table-action-danger";
    remove.type = "button";
    remove.dataset.companyAction = "delete";
    remove.dataset.companyId = company.id;
    remove.textContent = "Excluir";
    actions.append(edit, remove);
    row.append(name, domain, industry, created, actions);
    tableBody.append(row);
  });
}

const statusLabels = { active: "Ativo", blocked: "Bloqueado", unsubscribed: "Descadastrado" };

function renderContacts() {
  const tableBody = document.querySelector("#contacts-table-body");
  document.querySelector("#contacts-count").textContent = `${contacts.length} ${contacts.length === 1 ? "contato neste filtro" : "contatos neste filtro"}`;
  const term = contactSearch.value.trim().toLocaleLowerCase("pt-BR");
  const matches = contacts.filter((contact) =>
    [contact.name, contact.email, contact.title, contact.company?.name, contact.status, contact.block_reason]
      .some((value) => value?.toLocaleLowerCase("pt-BR").includes(term)),
  );
  if (matches.length === 0) {
    stateRow(
      tableBody,
      5,
      term ? "Nenhum contato corresponde à busca" : "Nenhum contato neste filtro",
      term ? "Tente outro nome, e-mail ou empresa." : "Os contatos do banco aparecerão aqui.",
    );
    return;
  }

  tableBody.replaceChildren();
  matches.forEach((contact) => {
    const row = document.createElement("tr");
    const name = document.createElement("td");
    name.className = "primary-cell";
    name.textContent = contact.name;
    if (contact.title) {
      const title = document.createElement("small");
      title.className = "cell-secondary";
      title.textContent = contact.title;
      name.append(title);
    }
    const company = cell(contact.company?.name);
    const email = cell(contact.email);
    const status = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `status-badge status-${contact.status}`;
    badge.textContent = statusLabels[contact.status] || contact.status;
    if (contact.block_reason) badge.title = contact.block_reason;
    status.append(badge);
    const details = document.createElement("td");
    details.className = "record-id";
    details.textContent = `#${contact.id}`;
    row.append(name, company, email, status, details);
    tableBody.append(row);
  });
}

export async function loadCompanies() {
  const tableBody = document.querySelector("#companies-table-body");
  document.querySelector("#companies-count").textContent = "Carregando empresas…";
  tableBody.setAttribute("aria-busy", "true");
  stateRow(tableBody, 5, "Carregando empresas…", "Consultando os registros no SQLite.", "loading");
  try {
    companies = await getCompanies();
    renderCompanies();
  } catch (error) {
    document.querySelector("#companies-count").textContent = "Falha ao carregar";
    stateRow(tableBody, 5, "Não foi possível carregar empresas", error.message, "error", loadCompanies);
  } finally {
    tableBody.removeAttribute("aria-busy");
  }
}

export async function loadContacts() {
  const tableBody = document.querySelector("#contacts-table-body");
  const requestId = ++contactRequestId;
  const status = contactStatus.value;
  document.querySelector("#contacts-count").textContent = "Carregando contatos…";
  tableBody.setAttribute("aria-busy", "true");
  stateRow(tableBody, 5, "Carregando contatos…", "Consultando os registros no SQLite.", "loading");
  try {
    contacts = await getContacts(status ? { status } : {});
    if (requestId === contactRequestId) renderContacts();
  } catch (error) {
    if (requestId === contactRequestId) {
      document.querySelector("#contacts-count").textContent = "Falha ao carregar";
      stateRow(tableBody, 5, "Não foi possível carregar contatos", error.message, "error", loadContacts);
    }
  } finally {
    if (requestId === contactRequestId) tableBody.removeAttribute("aria-busy");
  }
}

const companyDialog = document.querySelector("#company-dialog");
const companyForm = document.querySelector("#company-form");
const companyDeleteDialog = document.querySelector("#company-delete-dialog");
const companyFeedback = document.querySelector("#companies-feedback");
const contactDialog = document.querySelector("#contact-dialog");
const contactForm = document.querySelector("#contact-form");
const contactCompanySelect = document.querySelector("#contact-company");
const contactFeedback = document.querySelector("#contacts-feedback");
function setCompanyFeedback(message, type = "success") {
  companyFeedback.hidden = false;
  companyFeedback.className = `feedback-banner feedback-${type}`;
  companyFeedback.textContent = message;
}

function setFormError(message = "") {
  const error = document.querySelector("#company-form-error");
  error.textContent = message;
  error.hidden = !message;
}

function fillCompanyForm(company) {
  for (const field of ["name", "domain", "website", "industry", "notes"]) {
    companyForm.elements.namedItem(field).value = company?.[field] || "";
  }
}

async function openCompanyForm(companyId = null) {
  editingCompanyId = companyId;
  companyForm.reset();
  setFormError("");
  companyFeedback.hidden = true;
  document.querySelector("#company-dialog-title").textContent = companyId ? "Editar empresa" : "Adicionar empresa";
  const submit = document.querySelector("#company-submit-button");
  submit.disabled = Boolean(companyId);
  submit.textContent = companyId ? "Carregando…" : "Salvar empresa";
  showDialog(companyDialog);

  if (companyId) {
    try {
      const company = await getCompany(companyId);
      if (editingCompanyId !== companyId) return;
      fillCompanyForm(company);
      submit.disabled = false;
      submit.textContent = "Salvar alterações";
    } catch (error) {
      setFormError(`Não foi possível carregar a empresa: ${error.message}`);
      submit.disabled = true;
    }
  }
}

async function saveCompany(event) {
  event.preventDefault();
  setFormError("");
  const submit = document.querySelector("#company-submit-button");
  const originalText = submit.textContent;
  submit.disabled = true;
  submit.textContent = "Salvando…";
  const values = new FormData(companyForm);
  const payload = {
    name: String(values.get("name")).trim(),
    domain: String(values.get("domain")).trim() || null,
    website: String(values.get("website")).trim() || null,
    industry: String(values.get("industry")).trim() || null,
    notes: String(values.get("notes")).trim() || null,
  };

  try {
    if (editingCompanyId) {
      await updateCompany(editingCompanyId, payload);
      closeDialog(companyDialog);
      setCompanyFeedback("Empresa atualizada com sucesso.");
    } else {
      await createCompany(payload);
      closeDialog(companyDialog);
      setCompanyFeedback("Empresa cadastrada com sucesso.");
    }
    editingCompanyId = null;
    await loadCompanies();
  } catch (error) {
    setFormError(error.message);
    submit.disabled = false;
    submit.textContent = originalText;
  }
}

function openDeleteConfirmation(companyId) {
  const company = companies.find((item) => item.id === Number(companyId));
  if (!company) return;
  deletingCompanyId = company.id;
  document.querySelector("#delete-company-name").textContent = company.name;
  document.querySelector("#company-delete-error").hidden = true;
  showDialog(companyDeleteDialog);
}

async function confirmCompanyDelete() {
  const button = document.querySelector("#confirm-delete-company");
  const error = document.querySelector("#company-delete-error");
  button.disabled = true;
  button.textContent = "Excluindo…";
  error.hidden = true;
  try {
    await deleteCompany(deletingCompanyId);
    closeDialog(companyDeleteDialog);
    setCompanyFeedback("Empresa excluída com sucesso.");
    deletingCompanyId = null;
    await loadCompanies();
  } catch (requestError) {
    error.textContent = requestError.message;
    error.hidden = false;
  } finally {
    button.disabled = false;
    button.textContent = "Excluir empresa";
  }
}

function setContactFormError(message = "") {
  const error = document.querySelector("#contact-form-error");
  error.textContent = message;
  error.hidden = !message;
}

async function openContactForm() {
  const requestId = ++contactFormRequestId;
  const submit = document.querySelector("#contact-submit-button");
  contactForm.reset();
  setContactFormError("");
  contactFeedback.hidden = true;
  contactCompanySelect.replaceChildren(new Option("Carregando empresas…", ""));
  contactCompanySelect.disabled = true;
  submit.disabled = true;
  submit.textContent = "Carregando…";
  showDialog(contactDialog);

  try {
    const availableCompanies = await getCompanies();
    if (requestId !== contactFormRequestId) return;
    contactCompanySelect.replaceChildren(new Option("Selecione uma empresa", ""));
    if (availableCompanies.length === 0) {
      contactCompanySelect.replaceChildren(new Option("Nenhuma empresa cadastrada", ""));
      setContactFormError("Cadastre uma empresa antes de adicionar contatos.");
      submit.textContent = "Salvar contato";
      return;
    }
    availableCompanies.forEach((company) => {
      contactCompanySelect.add(new Option(company.name, String(company.id)));
    });
    contactCompanySelect.disabled = false;
    submit.disabled = false;
    submit.textContent = "Salvar contato";
  } catch (error) {
    if (requestId !== contactFormRequestId) return;
    contactCompanySelect.replaceChildren(new Option("Falha ao carregar empresas", ""));
    setContactFormError(`Não foi possível carregar as empresas: ${error.message}`);
    submit.textContent = "Salvar contato";
  }
}

async function saveContact(event) {
  event.preventDefault();
  setContactFormError("");
  const submit = document.querySelector("#contact-submit-button");
  submit.disabled = true;
  submit.textContent = "Salvando…";
  const values = new FormData(contactForm);
  const payload = {
    company_id: Number(values.get("company_id")),
    name: String(values.get("name")).trim(),
    email: String(values.get("email")).trim(),
    title: String(values.get("title")).trim() || null,
  };

  try {
    const contact = await createContact(payload);
    const resultMessages = {
      active: "Contato cadastrado com sucesso.",
      blocked: "Contato cadastrado, mas o e-mail está bloqueado e não deve ser prospectado.",
      unsubscribed: "Contato cadastrado como descadastrado; o e-mail continua suprimido.",
    };
    closeDialog(contactDialog);
    contactFeedback.hidden = false;
    contactFeedback.className = `feedback-banner feedback-${contact.status === "active" ? "success" : "warning"}`;
    contactFeedback.textContent = resultMessages[contact.status] || "Contato cadastrado. O status foi definido pelo backend.";
    contactSearch.value = "";
    contactStatus.value = "";
    await loadContacts();
  } catch (error) {
    setContactFormError(error.message);
    submit.disabled = false;
    submit.textContent = "Salvar contato";
  }
}

companySearch.addEventListener("input", renderCompanies);
contactSearch.addEventListener("input", renderContacts);
contactStatus.addEventListener("change", loadContacts);
document.querySelector("#add-company-button").addEventListener("click", () => openCompanyForm());
companyForm.addEventListener("submit", saveCompany);
document.querySelector("#cancel-company-form").addEventListener("click", () => closeDialog(companyDialog));
document.querySelector("#cancel-company-form-footer").addEventListener("click", () => closeDialog(companyDialog));
document.querySelector("#cancel-delete-company").addEventListener("click", () => closeDialog(companyDeleteDialog));
document.querySelector("#cancel-delete-company-footer").addEventListener("click", () => closeDialog(companyDeleteDialog));
document.querySelector("#confirm-delete-company").addEventListener("click", confirmCompanyDelete);
document.querySelector("#companies-table-body").addEventListener("click", (event) => {
  const action = event.target.closest("[data-company-action]");
  if (!action) return;
  if (action.dataset.companyAction === "edit") openCompanyForm(Number(action.dataset.companyId));
  if (action.dataset.companyAction === "delete") openDeleteConfirmation(action.dataset.companyId);
});
document.querySelector("#add-contact-button").addEventListener("click", openContactForm);
contactForm.addEventListener("submit", saveContact);
document.querySelector("#cancel-contact-form").addEventListener("click", () => closeDialog(contactDialog));
document.querySelector("#cancel-contact-form-footer").addEventListener("click", () => closeDialog(contactDialog));
