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
