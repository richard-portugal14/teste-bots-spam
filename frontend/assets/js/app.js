import { loadDashboard } from "./dashboard.js";
import { loadCompanies, loadContacts } from "./directories.js";

const pageNames = {
  dashboard: "Visão geral",
  research: "Pesquisas",
  companies: "Empresas",
  contacts: "Contatos",
  messages: "Mensagens",
  runs: "Execuções",
  history: "Histórico",
};

const sidebar = document.querySelector("#sidebar");
const backdrop = document.querySelector("#sidebar-backdrop");
const menuToggle = document.querySelector("#menu-toggle");
const currentPage = document.querySelector("#current-page");
const mainContent = document.querySelector("#main-content");

function closeMenu() {
  sidebar.classList.remove("is-open");
  backdrop.classList.remove("is-visible");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Abrir menu");
}

function openMenu() {
  sidebar.classList.add("is-open");
  backdrop.classList.add("is-visible");
  menuToggle.setAttribute("aria-expanded", "true");
  menuToggle.setAttribute("aria-label", "Fechar menu");
}

function showPage(pageId, updateHistory = true) {
  const selectedPage = pageNames[pageId] ? pageId : "dashboard";

  document.querySelectorAll("[data-page]").forEach((page) => {
    const isSelected = page.dataset.page === selectedPage;
    page.classList.toggle("is-visible", isSelected);
    page.hidden = !isSelected;
  });

  document.querySelectorAll("[data-page-link]").forEach((link) => {
    const isSelected = link.dataset.pageLink === selectedPage;
    link.classList.toggle("is-active", isSelected);
    if (isSelected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  currentPage.textContent = pageNames[selectedPage];
  document.title = `${pageNames[selectedPage]} · Lead Hunter`;
  closeMenu();
  if (selectedPage === "dashboard") loadDashboard();
  if (selectedPage === "companies") loadCompanies();
  if (selectedPage === "contacts") loadContacts();
  if (updateHistory && window.location.hash !== `#${selectedPage}`) {
    window.history.pushState({ page: selectedPage }, "", `#${selectedPage}`);
  }
  mainContent.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page-link]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    showPage(link.dataset.pageLink);
  });
});

menuToggle.addEventListener("click", () => {
  if (sidebar.classList.contains("is-open")) closeMenu();
  else openMenu();
});
backdrop.addEventListener("click", closeMenu);
window.addEventListener("popstate", () => showPage(window.location.hash.slice(1), false));
window.addEventListener("hashchange", () => showPage(window.location.hash.slice(1), false));
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

showPage(window.location.hash.slice(1) || "dashboard", false);
