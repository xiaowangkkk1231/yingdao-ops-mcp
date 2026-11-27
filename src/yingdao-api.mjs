import {
  YingdaoAuthClient,
  YingdaoAuthError,
  readYingdaoJson,
} from "./yingdao-auth.mjs";
import { prepareConsoleRequest } from "./console-catalog.mjs";

const DEFAULT_BASE_URL = "https://api.yingdao.com";

function requireString(value, name) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new YingdaoAuthError(`${name} is required`);
  }
  return value.trim();
}

function positiveInteger(value, name, maximum = 1000) {
  if (!Number.isInteger(value) || value < 1 || value > maximum) {
    throw new YingdaoAuthError(`${name} must be an integer from 1 to ${maximum}`);
  }
  return value;
}

function stringArray(value, name) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new YingdaoAuthError(`${name} must be an array of strings`);
  }
  return value;
}

function isoDate(value, name) {
  requireString(value, name);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) {
    throw new YingdaoAuthError(`${name} must use YYYY-MM-DD format`);
  }
  return value;
}

function scheduleResponse(payload, operation) {
  if (payload?.code !== 200 || payload?.success === false) {
    throw new YingdaoAuthError(`${operation} was rejected by Yingdao (code: ${payload?.code ?? "missing"})`, {
      code: payload?.code,
    });
  }
  return payload;
}

export class YingdaoApiClient {
  constructor({
    username,
    password,
    encryptedPassword,
    basicAuth,
    accessToken,
    baseUrl = DEFAULT_BASE_URL,
    gatewayBaseUrl = "https://front-gw.yingdao.com",
    fetchImpl = globalThis.fetch,
  } = {}) {
    if (typeof fetchImpl !== "function") {
      throw new YingdaoAuthError("A Fetch API implementation is required");
    }
    if (!accessToken && (!username || (!password && !encryptedPassword) || !basicAuth)) {
      throw new YingdaoAuthError(
        "Provide accessToken or username, password/encryptedPassword, and basicAuth",
      );
    }

    this.username = username;
    this.password = password;
    this.encryptedPassword = encryptedPassword;
    this.accessToken = accessToken;
    this.tokenExpiresAt = accessToken ? Number.POSITIVE_INFINITY : 0;
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.gatewayBaseUrl = gatewayBaseUrl.replace(/\/$/, "");
    this.fetch = fetchImpl;
    this.authClient = basicAuth
      ? new YingdaoAuthClient({ basicAuth, baseUrl: this.baseUrl, fetchImpl })
      : null;
  }

  commonHeaders() {
    return {
      accept: "application/json",
      "accept-language": "zh-CN",
      "content-type": "application/json",
      origin: "https://console.yingdao.com",
      referer: "https://console.yingdao.com/",
      timezone: encodeURIComponent("+08:00"),
      "x-from": "console",
    };
  }

  async ensureAccessToken({ signal } = {}) {
    if (this.accessToken && Date.now() < this.tokenExpiresAt) {
      return this.accessToken;
    }
    if (!this.authClient) {
      throw new YingdaoAuthError("The access token has expired and login credentials are unavailable");
    }

    const login = await this.authClient.login({
      username: this.username,
      password: this.password,
      encryptedPassword: this.encryptedPassword,
      signal,
    });
    this.accessToken = login.accessToken;
    const expiresIn = Number(login.expiresIn);
    this.tokenExpiresAt = Number.isFinite(expiresIn)
      ? Date.now() + Math.max(0, expiresIn - 60) * 1000
      : Number.POSITIVE_INFINITY;
    return this.accessToken;
  }

  async request(path, { method = "GET", query, body, signal, operation = "API request", querySerializer, responseType = "json", extraHeaders, encoding = "json", service = "api" } = {}) {
    const accessToken = await this.ensureAccessToken({ signal });
    const url = new URL(path, `${service === "gateway" ? this.gatewayBaseUrl : this.baseUrl}/`);
    if (querySerializer) {
      const serialized = querySerializer(query ?? {});
      if (serialized) url.search += `${url.search ? "&" : "?"}${serialized}`;
    } else for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }

    const headers = {
      ...this.commonHeaders(),
      ...extraHeaders,
      authorization: `Bearer ${accessToken}`,
    };
    if (encoding === "form") headers["content-type"] = "application/x-www-form-urlencoded;charset=UTF-8";
    if (encoding === "multipart") delete headers["content-type"];
    if (method !== "GET") {
      const credentialClient = this.authClient;
      if (credentialClient) {
        headers["x-credential"] = await credentialClient.getRequestCredential({ signal });
      } else {
        const credentialResponse = await this.fetch(
          `${this.baseUrl}/api/noauth/requestCredential/get`,
          { method: "GET", headers: this.commonHeaders(), signal },
        );
        const credentialPayload = await readYingdaoJson(
          credentialResponse,
          "Request credential",
        );
        headers["x-credential"] = credentialPayload?.data?.credential;
        if (!headers["x-credential"]) {
          throw new YingdaoAuthError("Request credential is missing from response");
        }
      }
    }

    const response = await this.fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : encoding === "multipart" ? (body instanceof FormData ? body : createConsoleMultipart(body)) : encoding === "form" ? serializeConsoleQuery(body) : JSON.stringify(body),
      signal,
    });
    if (responseType !== "json") {
      if (!response.ok) throw new YingdaoAuthError(`${operation} failed with HTTP ${response.status}`);
      if (responseType === "text") return { text: await response.text() };
      const bytes = Buffer.from(await response.arrayBuffer());
      return { encoding: "base64", contentType: response.headers.get("content-type"), size: bytes.length, data: bytes.toString("base64") };
    }
    return readYingdaoJson(response, operation);
  }

  async callConsoleOperation(input, { access = "read", signal } = {}) {
    if (!["read", "write"].includes(access)) throw new YingdaoAuthError("access must be read or write");
    const prepared = prepareConsoleRequest(input, access);
    const { operation, path, query, body } = prepared;
    const requestBody = operation.encoding === "multipart" && body !== undefined ? createConsoleMultipart(body) : body;
    if (access === "write" && /^\/api\/dispatch\/v(?:2|5)\//.test(path)) {
      const architecture = scheduleResponse(await this.request("/api/console-service/feature-gray", {
        query: { featureKey: "dispatch_arch5" }, signal, operation: "Check dispatch architecture",
      }), "Check dispatch architecture");
      const expected = path.startsWith("/api/dispatch/v5/");
      if (architecture.data !== expected) throw new YingdaoAuthError("Dispatch architecture does not match this console operation");
    }
    let payload;
    try {
      payload = await this.request(path, {
        method: operation.method, query, body: requestBody, signal,
        operation: operation.id,
        querySerializer: (values) => serializeConsoleQuery(values, operation.style),
        responseType: operation.responseType,
        extraHeaders: operation.staticHeaders,
        encoding: operation.encoding,
        service: operation.service,
      });
    } catch (error) {
      if (access === "read") throw error;
      throw new YingdaoAuthError("Console write did not return a reliable response. Check the target state before retrying; the operation may already have been applied", {
        outcome: "unknown", operationId: operation.id,
      });
    }
    if (payload?.success === false || (payload?.code !== undefined && !["200", "202", "20001", "20002"].includes(String(payload.code)))) {
      throw new YingdaoAuthError(`Console operation was rejected (code: ${payload?.code ?? "missing"})`, { code: payload?.code });
    }
    return payload;
  }

  async listSchedulePlans({ page = 1, size = 10, key, signal } = {}) {
    positiveInteger(page, "page");
    positiveInteger(size, "size");
    if (key !== undefined && typeof key !== "string") {
      throw new YingdaoAuthError("key must be a string");
    }
    const body = { page, size };
    if (key?.trim()) body.key = key.trim();
    return scheduleResponse(await this.request("/api/dispatch/v2/schedule/list", {
      method: "POST",
      body,
      signal,
      operation: "List schedule plans",
    }), "List schedule plans");
  }

  async startSchedulePlan({ scheduleUuid, signal } = {}) {
    const uuid = requireString(scheduleUuid, "scheduleUuid");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid)) {
      throw new YingdaoAuthError("scheduleUuid must be a UUID from listSchedulePlans");
    }
    // The console selects a different API for arch5 tenants. Never guess that route.
    const architecture = scheduleResponse(await this.request("/api/console-service/feature-gray", {
      query: { featureKey: "dispatch_arch5" },
      signal,
      operation: "Check dispatch architecture",
    }), "Check dispatch architecture");
    if (architecture.data !== false) {
      throw new YingdaoAuthError("This tenant's dispatch architecture is not supported for starting plans; capture its console request first");
    }
    let payload;
    try {
      // Deliberately send once: a retry could enqueue the same business job twice.
      payload = await this.request("/api/dispatch/v2/schedule/manual/start", {
        method: "POST",
        query: { scheduleUuid: uuid },
        signal,
        operation: "Start schedule plan",
      });
    } catch {
      throw new YingdaoAuthError("Start schedule plan did not return a reliable response. Check execution records before retrying; the task may already be queued", {
        outcome: "unknown",
        scheduleUuid: uuid,
      });
    }
    return scheduleResponse(payload, "Start schedule plan");
  }

  async listExecutionRecords({
    page = 1,
    size = 10,
    isLast = false,
    scheduleUuidList = [],
    statusList = [],
    signal,
  } = {}) {
    positiveInteger(page, "page");
    positiveInteger(size, "size");
    if (typeof isLast !== "boolean") {
      throw new YingdaoAuthError("isLast must be a boolean");
    }
    stringArray(scheduleUuidList, "scheduleUuidList");
    stringArray(statusList, "statusList");

    return this.request("/api/dispatch/v3/scene/inst/page", {
      method: "POST",
      body: { page, size, isLast, scheduleUuidList, statusList },
      signal,
      operation: "List execution records",
    });
  }

  async getExceptionDetails({
    sceneInstUuid,
    robotClientUuid,
    page = 1,
    size = 10,
    signal,
  } = {}) {
    requireString(sceneInstUuid, "sceneInstUuid");
    requireString(robotClientUuid, "robotClientUuid");
    positiveInteger(page, "page");
    positiveInteger(size, "size");

    return this.request("/api/dispatch/v2/scene/inst/job/list", {
      query: { sceneInstUuid, robotClientUuid, size, page },
      signal,
      operation: "Get exception details",
    });
  }

  async getAppStatistics({
    page = 1,
    size = 100,
    startStatisticDate,
    endStatisticDate,
    sortBy = "3",
    signal,
  } = {}) {
    positiveInteger(page, "page");
    positiveInteger(size, "size");
    isoDate(startStatisticDate, "startStatisticDate");
    isoDate(endStatisticDate, "endStatisticDate");
    if (startStatisticDate > endStatisticDate) {
      throw new YingdaoAuthError("startStatisticDate cannot be after endStatisticDate");
    }
    requireString(sortBy, "sortBy");

    return this.request("/api/console/statistic/data/appList", {
      method: "POST",
      body: { page, size, startStatisticDate, endStatisticDate, sortBy },
      signal,
      operation: "Get application statistics",
    });
  }

  async getAppStatisticsTotal({
    startStatisticDate,
    endStatisticDate,
    signal,
  } = {}) {
    isoDate(startStatisticDate, "startStatisticDate");
    isoDate(endStatisticDate, "endStatisticDate");
    if (startStatisticDate > endStatisticDate) {
      throw new YingdaoAuthError("startStatisticDate cannot be after endStatisticDate");
    }

    return this.request("/api/console/statistic/data/appListTotal", {
      method: "POST",
      body: {
        page: 1,
        size: 100,
        startStatisticDate,
        endStatisticDate,
      },
      signal,
      operation: "Get application statistics total",
    });
  }

  async getTenantDailyRuntime({ days = 7, signal } = {}) {
    positiveInteger(days, "days", 31);
    return this.request("/api/console/statistic/data/tenant/days", {
      method: "POST",
      body: { days },
      signal,
      operation: "Get tenant daily runtime",
    });
  }
}

export function serializeConsoleQuery(values, style = "request") {
  if (["axios-method", "axios-config", "generated-config"].includes(style)) {
    const parts = [];
    const add = (key, value) => {
      if (value === undefined || value === null) return;
      if (Array.isArray(value)) {
        value.forEach((item, index) => add(`${key}[${item && typeof item === "object" ? index : ""}]`, item));
      } else if (typeof value === "object") {
        for (const [nestedKey, item] of Object.entries(value)) add(`${key}[${nestedKey}]`, item);
      } else parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    };
    for (const [key, value] of Object.entries(values)) add(key, value);
    return parts.join("&");
  }
  const parts = [];
  const add = (key, value) => {
    if (value === undefined) return;
    const name = encodeURIComponent(key);
    if (value === null) { parts.push(style === "openapi-fetch" ? `${name}=` : name); return; }
    if (Array.isArray(value)) { value.forEach((item) => add(key, item)); return; }
    if (typeof value === "object" && style === "openapi-fetch") {
      for (const [nestedKey, item] of Object.entries(value)) add(nestedKey, item);
      return;
    }
    parts.push(`${name}=${encodeURIComponent(typeof value === "object" ? JSON.stringify(value) : String(value))}`);
  };
  for (const [key, value] of Object.entries(values)) add(key, value);
  return parts.join("&");
}

export function createConsoleMultipart(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new YingdaoAuthError("Multipart body must contain fields and files");
  const { fields = {}, files = [] } = body;
  if (!fields || typeof fields !== "object" || Array.isArray(fields) || !Array.isArray(files)) throw new YingdaoAuthError("Invalid multipart fields/files");
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== null) form.append(key, typeof value === "object" ? JSON.stringify(value) : String(value));
  }
  for (const file of files) {
    if (!file || typeof file.fieldName !== "string" || !file.fieldName || typeof file.fileName !== "string" || !file.fileName ||
        typeof file.base64 !== "string" || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(file.base64)) {
      throw new YingdaoAuthError("Multipart files require fieldName, fileName and valid base64");
    }
    form.append(file.fieldName, new Blob([Buffer.from(file.base64, "base64")], { type: file.contentType ?? "application/octet-stream" }), file.fileName);
  }
  return form;
}
