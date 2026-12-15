import { getCompanies, getContacts } from "./api.js";

const numberFormat = new Intl.NumberFormat("pt-BR");

export function summarizeDashboard(companies, contacts) {
  return {
    companies: companies.length,
    contacts: contacts.length,
    activeContacts: contacts.filter((contact) => contact.status === "active").length,
  };
}

function setMetric(id, value) {
  const target = document.querySelector(`#${id}`);
  if (target) target.textContent = numberFormat.format(value);
}

function setNotice(message, kind = "success", retry = null) {
  const notice = document.querySelector("#dashboard-status");
  notice.replaceChildren();
  notice.className = `notice-banner notice-${kind}`;
  notice.setAttribute("role", kind === "error" ? "alert" : "status");

  const icon = document.createElement("span");
  icon.className = "notice-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = kind === "error" ? "!" : "i";
  const text = document.createElement("p");
  text.textContent = message;
  notice.append(icon, text);
  if (retry) {
    const button = document.createElement("button");
    button.className = "inline-action";
    button.type = "button";
    button.textContent = "Tentar novamente";
    button.addEventListener("click", retry, { once: true });
    notice.append(button);
  }
}

function activityRow(label, name, dateValue) {
  const item = document.createElement("li");
  item.className = "activity-item";
  const marker = document.createElement("span");
  marker.className = "activity-marker";
  marker.setAttribute("aria-hidden", "true");
  const body = document.createElement("span");
  body.className = "activity-copy";
  const title = document.createElement("strong");
  title.textContent = label;
  const detail = document.createElement("span");
  detail.textContent = name;
  body.append(title, detail);
  const time = document.createElement("time");
  const date = new Date(dateValue);
  if (!Number.isNaN(date.valueOf())) {
    time.dateTime = date.toISOString();
    time.textContent = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(date);
  } else {
    time.textContent = "";
  }
  item.append(marker, body, time);
  return item;
}

function renderActivity(companies, contacts) {
  const region = document.querySelector("#dashboard-activity");
  region.replaceChildren();
  const events = [
    ...companies.map((company) => ({ label: "Empresa cadastrada", name: company.name, date: company.created_at })),
    ...contacts.map((contact) => ({ label: "Contato cadastrado", name: contact.name, date: contact.created_at })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  if (events.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state compact-empty";
    const title = document.createElement("strong");
    title.textContent = "Nenhum registro recente";
    const detail = document.createElement("p");
    detail.textContent = "Empresas e contatos cadastrados aparecerão nesta área.";
    empty.append(title, detail);
    region.append(empty);
    return;
  }

  const list = document.createElement("ul");
  list.className = "activity-list";
  events.forEach((event) => list.append(activityRow(event.label, event.name, event.date)));
  region.append(list);
}

export async function loadDashboard() {
  ["metric-companies", "metric-contacts", "metric-active-contacts"].forEach((id) => {
    const target = document.querySelector(`#${id}`);
    if (target) target.textContent = "…";
  });
  setNotice("Carregando dados da API local…", "loading");
  try {
    const [companies, contacts] = await Promise.all([getCompanies(), getContacts()]);
    const metrics = summarizeDashboard(companies, contacts);
    setMetric("metric-companies", metrics.companies);
    setMetric("metric-contacts", metrics.contacts);
    setMetric("metric-active-contacts", metrics.activeContacts);
    renderActivity(companies, contacts);
    setNotice("Indicadores atualizados com dados retornados pela API local.", "success");
  } catch (error) {
    ["metric-companies", "metric-contacts", "metric-active-contacts"].forEach((id) => {
      const target = document.querySelector(`#${id}`);
      if (target) target.textContent = "—";
    });
    setNotice(error.message, "error", loadDashboard);
  }
}
