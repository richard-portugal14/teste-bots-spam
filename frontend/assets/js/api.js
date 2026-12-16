const PAGE_SIZE = 500;

export class ApiError extends Error {
  constructor(message, status = null, options = {}) {
    super(message, options);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Cria um cliente para a API atual, com paginação e fetch injetável para testes. */
export function createApiClient(baseUrl, fetchImpl = globalThis.fetch, timeoutMs = 12000) {
  const apiRoot = baseUrl.replace(/\/+$/, "");

  async function request(path, { params = {}, method = "GET", body } = {}) {
    const url = new URL(`${apiRoot}${path}`);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const headers = { Accept: "application/json" };
      const options = {
        method,
        headers,
        signal: controller.signal,
      };
      if (body !== undefined) {
        headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
      }
      const response = await fetchImpl(url, options);
      if (response.status === 204) return null;
      const rawBody = await response.text();
      let responseBody = null;
      if (rawBody) {
        try { responseBody = JSON.parse(rawBody); }
        catch { responseBody = null; }
      }
      if (!response.ok) {
        const detail = responseBody?.detail;
        const message = Array.isArray(detail)
          ? detail.map((item) => item.msg).filter(Boolean).join(" ")
          : typeof detail === "string" ? detail : `A API respondeu com erro (${response.status}).`;
        throw new ApiError(message, response.status);
      }
      return responseBody;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (error?.name === "AbortError") {
        throw new ApiError("A API demorou para responder. Tente novamente.");
      }
      throw new ApiError("Não foi possível conectar à API local. Verifique se o FastAPI está em execução e tente novamente.", null, { cause: error });
    } finally {
      clearTimeout(timer);
    }
  }

  async function listAll(path, filters = {}) {
    const records = [];
    let offset = 0;
    while (true) {
      const page = await request(path, { params: { ...filters, offset, limit: PAGE_SIZE } });
      if (!Array.isArray(page)) throw new ApiError("A API retornou uma resposta em formato inesperado.");
      records.push(...page);
      if (page.length < PAGE_SIZE) return records;
      offset += PAGE_SIZE;
    }
  }

  return {
    getCompanies: () => listAll("/companies"),
    getContacts: (filters = {}) => listAll("/contacts", filters),
    createContact: (data) => request("/contacts", { method: "POST", body: data }),
    getCompany: (companyId) => request(`/companies/${encodeURIComponent(companyId)}`),
    createCompany: (data) => request("/companies", { method: "POST", body: data }),
    updateCompany: (companyId, data) => request(`/companies/${encodeURIComponent(companyId)}`, { method: "PATCH", body: data }),
    deleteCompany: (companyId) => request(`/companies/${encodeURIComponent(companyId)}`, { method: "DELETE" }),
  };
}

const configuredBase = globalThis.document?.querySelector('meta[name="api-base-url"]')?.content;
const api = createApiClient(configuredBase || "http://127.0.0.1:8000/api/v1");

export const getCompanies = api.getCompanies;
export const getContacts = api.getContacts;
export const createContact = api.createContact;
export const getCompany = api.getCompany;
export const createCompany = api.createCompany;
export const updateCompany = api.updateCompany;
export const deleteCompany = api.deleteCompany;
