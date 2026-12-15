import { getCompanies, getContacts } from "./api.js";

const companySearch = document.querySelector("#company-search");
const contactSearch = document.querySelector("#contact-search");
const contactStatus = document.querySelector("#contact-status");
let companies = [];
let contacts = [];
let contactRequestId = 0;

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
    const details = document.createElement("td");
    details.className = "record-id";
    details.textContent = `#${company.id}`;
    row.append(name, domain, industry, created, details);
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

companySearch.addEventListener("input", renderCompanies);
contactSearch.addEventListener("input", renderContacts);
contactStatus.addEventListener("change", loadContacts);
