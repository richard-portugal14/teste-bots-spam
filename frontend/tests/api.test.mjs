import assert from "node:assert/strict";
import test from "node:test";

import { ApiError, createApiClient } from "../assets/js/api.js";

function jsonResponse(value, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() { return JSON.stringify(value); },
  };
}

test("loads every page of companies using the implemented pagination contract", async () => {
  const requests = [];
  const fetchMock = async (url) => {
    requests.push(new URL(url));
    const offset = Number(new URL(url).searchParams.get("offset"));
    const rows = offset === 0 ? Array.from({ length: 500 }, (_, id) => ({ id })) : [{ id: 500 }];
    return jsonResponse(rows);
  };
  const api = createApiClient("http://127.0.0.1:8000/api/v1", fetchMock);
  const companies = await api.getCompanies();

  assert.equal(companies.length, 501);
  assert.deepEqual(requests.map((url) => url.pathname), ["/api/v1/companies", "/api/v1/companies"]);
  assert.deepEqual(requests.map((url) => url.searchParams.get("offset")), ["0", "500"]);
  assert.ok(requests.every((url) => url.searchParams.get("limit") === "500"));
});

test("uses the implemented contact status filter", async () => {
  let requestUrl;
  const api = createApiClient("http://127.0.0.1:8000/api/v1", async (url) => {
    requestUrl = new URL(url);
    return jsonResponse([]);
  });

  assert.deepEqual(await api.getContacts({ status: "blocked" }), []);
  assert.equal(requestUrl.pathname, "/api/v1/contacts");
  assert.equal(requestUrl.searchParams.get("status"), "blocked");
});

test("creates a contact through the implemented endpoint with only accepted fields", async () => {
  let request;
  const payload = { company_id: 12, name: "Pessoa de contato", email: "pessoa@example.com", title: "Compras" };
  const api = createApiClient("http://127.0.0.1:8000/api/v1", async (url, options) => {
    request = { url: new URL(url), options };
    return jsonResponse({ id: 3, ...payload, status: "active" }, 201);
  });

  const created = await api.createContact(payload);

  assert.equal(request.url.pathname, "/api/v1/contacts");
  assert.equal(request.options.method, "POST");
  assert.equal(request.options.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(request.options.body), payload);
  assert.equal(created.status, "active");
});

test("uses the company detail, create, update and delete endpoints", async () => {
  const requests = [];
  const fetchMock = async (url, options) => {
    requests.push({ url: new URL(url), options });
    if (options.method === "DELETE") return { ok: true, status: 204, async text() { return ""; } };
    if (options.method === "GET") return jsonResponse({ id: 7, name: "Empresa atual" });
    return jsonResponse({ id: 7, name: JSON.parse(options.body).name }, options.method === "POST" ? 201 : 200);
  };
  const api = createApiClient("http://127.0.0.1:8000/api/v1", fetchMock);
  const payload = { name: "Empresa teste", domain: null, website: null, industry: null, notes: null };

  assert.equal((await api.getCompany(7)).name, "Empresa atual");
  assert.equal((await api.createCompany(payload)).name, "Empresa teste");
  assert.equal((await api.updateCompany(7, payload)).name, "Empresa teste");
  assert.equal(await api.deleteCompany(7), null);
  assert.deepEqual(requests.map(({ options }) => options.method), ["GET", "POST", "PATCH", "DELETE"]);
  assert.deepEqual(requests.map(({ url }) => url.pathname), [
    "/api/v1/companies/7", "/api/v1/companies", "/api/v1/companies/7", "/api/v1/companies/7",
  ]);
  assert.equal(requests[1].options.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(requests[2].options.body), payload);
});

test("converts FastAPI error detail into a readable API error", async () => {
  const api = createApiClient("http://127.0.0.1:8000/api/v1", async () => jsonResponse({ detail: "Falha controlada" }, 503));
  await assert.rejects(api.getCompanies(), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 503);
    assert.equal(error.message, "Falha controlada");
    return true;
  });
});

test("reports a connection failure without exposing a low-level fetch error", async () => {
  const api = createApiClient("http://127.0.0.1:8000/api/v1", async () => { throw new TypeError("Failed to fetch"); });
  await assert.rejects(api.getContacts(), /FastAPI está em execução/);
});
