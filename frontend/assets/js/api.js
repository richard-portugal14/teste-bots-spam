const PAGE_SIZE = 500;

export class ApiError extends Error {
  constructor(message, status = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Cria um cliente para a API atual, com paginação e fetch injetável para testes. */
export function createApiClient(baseUrl, fetchImpl = globalThis.fetch, timeoutMs = 12000) {
  const apiRoot = baseUrl.replace(/\/+$/, "");

  async function request(path, params = {}) {
    const url = new URL(`${apiRoot}${path}`);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      const rawBody = await response.text();
      let body = null;
      if (rawBody) {
        try { body = JSON.parse(rawBody); }
        catch { body = null; }
      }
      if (!response.ok) {
        const detail = body?.detail;
        const message = Array.isArray(detail)
          ? detail.map((item) => item.msg).filter(Boolean).join(" ")
          : typeof detail === "string" ? detail : `A API respondeu com erro (${response.status}).`;
        throw new ApiError(message, response.status);
      }
      return body;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (error?.name === "AbortError") {
        throw new ApiError("A API demorou para responder. Tente novamente.");
      }
      throw new ApiError("Não foi possível conectar à API local. Verifique se o FastAPI está em execução e tente novamente.");
    } finally {
      clearTimeout(timer);
    }
  }

  async function listAll(path, filters = {}) {
    const records = [];
    let offset = 0;
    while (true) {
      const page = await request(path, { ...filters, offset, limit: PAGE_SIZE });
      if (!Array.isArray(page)) throw new ApiError("A API retornou uma resposta em formato inesperado.");
      records.push(...page);
      if (page.length < PAGE_SIZE) return records;
      offset += PAGE_SIZE;
    }
  }

  return {
    getCompanies: () => listAll("/companies"),
    getContacts: (filters = {}) => listAll("/contacts", filters),
  };
}

const configuredBase = globalThis.document?.querySelector('meta[name="api-base-url"]')?.content;
const api = createApiClient(configuredBase || "http://127.0.0.1:8000/api/v1");

export const getCompanies = api.getCompanies;
export const getContacts = api.getContacts;
