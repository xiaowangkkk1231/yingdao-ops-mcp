import fs from "node:fs";
import { YingdaoAuthError } from "./yingdao-auth.mjs";

const inventory = JSON.parse(fs.readFileSync(new URL("./console-operations.json", import.meta.url), "utf8"));
const observations = JSON.parse(fs.readFileSync(new URL("./console-observations.json", import.meta.url), "utf8"));

export function classifyOperation(operation) {
  const pathname = operation.path.split("?")[0];
  // Some console GET endpoints mutate state. Only positively identified queries
  // enter the read tool; every other operation uses the write tool.
  if (/(create|update|delete|remove|save|edit|add|reset|revoke|enable|disable|change|bind|unbind|invite|send|start|stop|run|execute|terminate|cancel|pay|purchase|submit|approve|reject|upload|import|generate|translate|transfer|release|publish|set(?:ting)?(?:\/|$)|clear|refresh|logout|switch|activate|deactivate|recharge|renew)/i.test(pathname)) {
    return "write";
  }
  const action = pathname.split("/").filter(Boolean).at(-1) ?? "";
  const parts = pathname.split("/");
  const resources = ["queues", "queueitems", "groups", "clients", "robots", "apps", "assets", "connections", "sessions", "tools", "flows", "users", "roles", "departments", "inst"];
  if (["GET", "HEAD"].includes(operation.method) && (resources.includes(action) ||
      (/^\{[\w]+\}$/.test(action) && resources.includes(parts.at(-2))))) return "read";
  return /^(get|query|list|page|find|search|check|count|detail|info|statistics|statistic|summary|preview|tree|exists|is[A-Z]|has[A-Z]|all|days|metrics|configs|source|balance|download|result|status|rich|menu|simple-list|appList|appSimpleList|availableQuotaList|quotaAnalysis|userDetail|appListTotal|runtime)/i.test(action)
    ? "read" : "write";
}

const operations = inventory.operations.map((operation) => ({ ...operation, access: classifyOperation(operation) }));
const byId = new Map(operations.map((operation) => [operation.id, operation]));

export function getConsoleOperation(operationId) {
  const operation = byId.get(operationId);
  if (!operation) throw new YingdaoAuthError("Unknown console operationId; search the catalog first");
  return { ...structuredClone(operation), observations: structuredClone(observations.filter((item) => item.method === operation.method && item.path === operation.path.split("?")[0])) };
}

export function searchConsoleOperations({ keyword = "", module, access, callable, page = 1, size = 20 } = {}) {
  if (typeof keyword !== "string" || keyword.length > 500) throw new YingdaoAuthError("keyword must be a string of at most 500 characters");
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(size) || size < 1 || size > 100) throw new YingdaoAuthError("Invalid catalog pagination");
  if (access !== undefined && !["read", "write"].includes(access)) throw new YingdaoAuthError("access must be read or write");
  if (callable !== undefined && typeof callable !== "boolean") throw new YingdaoAuthError("callable must be a boolean");
  const terms = keyword.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = operations.filter((op) => (!module || op.module === module) && (!access || op.access === access) &&
    (callable === undefined || op.callable === callable) && terms.every((term) => `${op.id} ${op.path} ${op.module} ${op.sourceName ?? ""}`.toLowerCase().includes(term)));
  return {
    total: matches.length, page, size,
    data: matches.slice((page - 1) * size, page * size).map(({ id, module, method, path, sourceName, access, callable, blockedReasons, verification }) =>
      ({ id, module, method, path, sourceName, access, callable, blockedReasons, verification })),
  };
}

export function consoleCatalogSummary() {
  return {
    schemaVersion: inventory.schemaVersion, entryUrl: inventory.entryUrl, capturedAt: inventory.capturedAt,
    assetCount: inventory.files.length, operationCount: operations.length,
    endpointCount: new Set(operations.map((op) => `${op.method} ${op.path}`)).size,
    entryUrls: inventory.entryUrls ?? [inventory.entryUrl],
    callableCount: operations.filter((op) => op.callable).length,
    readCount: operations.filter((op) => op.access === "read").length,
    writeCount: operations.filter((op) => op.access === "write").length,
    modules: [...new Set(operations.map((op) => op.module))].sort().map((module) => ({ module, count: operations.filter((op) => op.module === module).length })),
    unboundReferenceCount: inventory.unboundReferences.length,
    observationCount: observations.length,
    verification: "Source contracts only unless individually marked; live business operations have not been executed",
  };
}

function objectInput(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new YingdaoAuthError(`${label} must be an object`);
  return value;
}

function bindInput(contract, input, label) {
  if (!contract) {
    if (input !== undefined && !(label === "query" && Object.keys(objectInput(input, label)).length === 0)) throw new YingdaoAuthError(`${label} is not part of this captured request`);
    return undefined;
  }
  if (input === undefined && contract.optional) return undefined;
  if (contract.kind === "literal") {
    if (input !== undefined && JSON.stringify(input) !== JSON.stringify(contract.value)) throw new YingdaoAuthError(`${label} must match the captured literal`);
    return contract.value;
  }
  if (label === "query" || contract.kind === "object") {
    const supplied = input === undefined ? {} : objectInput(input, label);
    for (const [key, fixed] of Object.entries(contract.fixed)) {
      if (Object.hasOwn(supplied, key) && supplied[key] !== fixed) throw new YingdaoAuthError(`${label}.${key} is fixed by the console request`);
    }
    return { ...contract.fixed, ...supplied };
  }
  if (input === undefined) throw new YingdaoAuthError(`${label} is required by this console request`);
  return input;
}

export function prepareConsoleRequest({ operationId, pathParams = {}, query, body }, access) {
  const operation = getConsoleOperation(operationId);
  if (!operation.callable) throw new YingdaoAuthError(`Console operation requires further capture: ${operation.blockedReasons.join(", ")}`);
  if (operation.access !== access) throw new YingdaoAuthError(`Use the ${operation.access} console tool for this operation`);
  objectInput(pathParams, "pathParams");
  const names = operation.pathParameters.map((p) => p.name);
  if (Object.keys(pathParams).some((key) => !names.includes(key))) throw new YingdaoAuthError("Unknown path parameter");
  const requestPath = operation.path.replace(/\{([A-Za-z_]\w*)\}/g, (_, name) => {
    const value = pathParams[name];
    if (!["string", "number", "boolean"].includes(typeof value) || String(value).length === 0 || [".", ".."].includes(String(value))) {
      throw new YingdaoAuthError(`pathParams.${name} is required and must be a nonempty scalar`);
    }
    return encodeURIComponent(String(value));
  });
  const origin = operation.service === "gateway" ? "https://front-gw.yingdao.com" : "https://api.yingdao.com";
  const url = new URL(requestPath, origin);
  if (url.origin !== origin || !/^\/(api|oauth|gw-api)\//.test(url.pathname)) throw new YingdaoAuthError("Invalid captured API path");
  const boundQuery = bindInput(operation.query, query, "query");
  for (const key of Object.keys(boundQuery ?? {})) {
    if (url.searchParams.has(key) && String(boundQuery[key]) !== url.searchParams.get(key)) throw new YingdaoAuthError(`query.${key} is fixed by the captured URL`);
  }
  return { operation, path: requestPath, query: boundQuery, body: bindInput(operation.body, body, "body") };
}
