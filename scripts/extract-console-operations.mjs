import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { parse } from "acorn";

const literal = (node) => {
  if (node?.type === "Literal") return node.value;
  if (node?.type === "UnaryExpression" && node.argument.type === "Literal") {
    if (node.operator === "!") return !node.argument.value;
    if (node.operator === "-") return -node.argument.value;
    if (node.operator === "+") return +node.argument.value;
  }
  return undefined;
};
const keyName = (node) => node?.key?.name ?? literal(node?.key);
const properties = (node) => new Map((node?.type === "ObjectExpression" ? node.properties : [])
  .filter((p) => p.type === "Property" && !p.computed).map((p) => [keyName(p), p.value]));
const apiPattern = /^(?:https:\/\/(?:api|front-gw)\.yingdao\.com)?\/(?:api|oauth|gw-api)\//;
const redactSource = (text) => text.replace(/((?:Authorization|authorization|access_token|accessToken|clientSecret|password)["']?\s*:\s*)["'][^"']*["']/g, '$1"<redacted>"');

function walk(node, ancestors, visit) {
  if (!node || typeof node !== "object") return;
  if (typeof node.type === "string") {
    visit(node, ancestors);
    ancestors = [...ancestors, node];
  }
  for (const [key, value] of Object.entries(node)) {
    if (["start", "end", "loc"].includes(key)) continue;
    if (Array.isArray(value)) value.forEach((child) => walk(child, ancestors, visit));
    else if (value && typeof value === "object") walk(value, ancestors, visit);
  }
}

function urlPattern(node, source) {
  const pathParameters = [];
  function part(value) {
    if (value?.type === "MemberExpression" && source.slice(value.start, value.end) === "window.YD.API_URL") return "";
    if (typeof literal(value) === "string") return literal(value);
    if (value?.type === "TemplateLiteral") {
      return value.quasis.map((q, i) => q.value.cooked + (i < value.expressions.length ? dynamic(value.expressions[i]) : "")).join("");
    }
    if (value?.type === "BinaryExpression" && value.operator === "+") return part(value.left) + part(value.right);
    if (value?.type === "CallExpression" && value.callee.type === "MemberExpression" && value.callee.property.name === "concat") {
      return part(value.callee.object) + value.arguments.map(part).join("");
    }
    return dynamic(value);
  }
  function dynamic(value) {
    const name = `path${pathParameters.length + 1}`;
    pathParameters.push({ name, expression: source.slice(value.start, value.end) });
    return `{${name}}`;
  }
  if (!node) return null;
  const template = part(node);
  for (const match of template.matchAll(/\{([A-Za-z_]\w*)\}/g)) {
    if (!pathParameters.some((p) => p.name === match[1])) pathParameters.push({ name: match[1], expression: `params.path.${match[1]}` });
  }
  return apiPattern.test(template) ? { template: template.replace(/^https:\/\/(?:api|front-gw)\.yingdao\.com/, ""), pathParameters } : null;
}

function urlAlternatives(node) {
  if (node?.type === "ConditionalExpression") return [...urlAlternatives(node.consequent), ...urlAlternatives(node.alternate)];
  if (node?.type === "BinaryExpression" && node.operator === "+") {
    return urlAlternatives(node.left).flatMap((left) => urlAlternatives(node.right).map((right) => ({ ...node, left, right })));
  }
  if (node?.type === "CallExpression" && node.callee.type === "MemberExpression" && node.callee.property.name === "concat") {
    let choices = urlAlternatives(node.callee.object).map((object) => ({ object, args: [] }));
    for (const arg of node.arguments) choices = choices.flatMap((choice) => urlAlternatives(arg).map((value) => ({ object: choice.object, args: [...choice.args, value] })));
    return choices.map(({ object, args }) => ({ ...node, callee: { ...node.callee, object }, arguments: args }));
  }
  return [node];
}

function contract(node, source) {
  if (!node) return null;
  if (node.contract) return node.contract;
  const fields = properties(node);
  const fixed = {};
  for (const [key, value] of fields) {
    if (literal(value) !== undefined) fixed[key] = literal(value);
  }
  return {
    expression: redactSource(source.slice(node.start, node.end)),
    kind: node.type === "ObjectExpression" ? "object" : node.type === "Literal" ? "literal" : "input",
    fields: [...fields.keys()],
    fixed,
    ...(node.type === "Literal" ? { value: node.value } : {}),
  };
}

export function operationModule(url) {
  if (/\/tool\/ipaas\//.test(url)) return "API连接器";
  if (/\/chatbot\//.test(url)) return "智能办公助理";
  if (/\/(?:tool\/)?flow\//.test(url)) return "高级任务计划";
  if (/\/(?:gpt|knowledge)\//.test(url)) return "知识库";
  if (/\/(?:oapi|openapi)\//.test(url)) return "API密钥与开放接口";
  if (/\/(?:notify|alarm)\//.test(url)) return "通知与告警";
  if (/\/(?:trade|trader|wallet|entitlement|license|package)\//.test(url)) return "费用与积分";
  if (/\/(?:enterpriseUser|enterprise|enterpriseRobot)\//.test(url) && !/enterpriseRobot/.test(url)) return "账号与组织";
  if (/\/(?:sys|ep|privateCloudCustomerEnvironment)\//.test(url)) return "高级设置与公共配置";
  if (/mcp/i.test(url)) return "MCP管理";
  if (/\/(?:workItem|workQueue|queue|workqueue|work-queue)(?:\/|$)/i.test(url)) return "工作队列";
  if (/\/(?:asset|credential|element|variable|assets|globalVariable|certificate)(?:\/|$)/i.test(url)) return "资产管理";
  if (/\/dispatch\//.test(url)) return "调度与机器人";
  if (/\/(?:statistic|statistics)\//.test(url)) return "数据统计";
  if (/\/(?:app|robot|application)(?:\/|$)/.test(url)) return "应用管理";
  if (/\/(?:account|user|role|department|tenant|permission)(?:\/|$)/.test(url)) return "账号与组织";
  if (/\/(?:oauth|noauth)\//.test(url)) return "认证与公共配置";
  if (/\/(?:order|pay|billing|invoice|fee|product|charge|point)(?:\/|$)/i.test(url)) return "费用与积分";
  return "其他后台模块";
}

export function extractOperations(source, sourceFile, sourceUrl) {
  const ast = parse(source, { ecmaVersion: "latest", sourceType: "module" });
  const operations = [];
  const references = [];
  const requestFunctions = new Set(["fetch"]);
  const scopes = new WeakMap();
  const scopeTypes = new Set(["Program", "FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);
  walk(ast, [], (node) => {
    if (node.type === "CallExpression" && node.callee.type === "Identifier" &&
        apiPattern.test(literal(node.arguments[0]) ?? "") && properties(node.arguments[1]).has("method")) {
      requestFunctions.add(node.callee.name);
    }
    if (node.type === "CallExpression" && node.callee.type === "Identifier") {
      const config = properties(node.arguments[0]);
      if (config.has("method") && apiPattern.test(literal(config.get("url")) ?? "")) requestFunctions.add(node.callee.name);
    }
  });
  walk(ast, [], (node, ancestors) => {
    if (node.type === "VariableDeclarator" && node.id.type === "Identifier") {
      const owner = [...ancestors].reverse().find((n) => scopeTypes.has(n.type));
      if (!scopes.has(owner)) scopes.set(owner, new Map());
      scopes.get(owner).set(node.id.name, node.init);
    }
  });
  const inspect = (node, ancestors, forcedUrl) => {
    if (node.type === "ObjectExpression") {
      const config = properties(node);
      const uploadAction = config.get("action");
      if (uploadAction && config.has("name") && urlPattern(uploadAction, source)) {
        const prop = (name, value) => ({ type: "Property", key: { name }, value });
        const options = { type: "ObjectExpression", properties: [
          prop("method", { type: "Literal", value: literal(config.get("method")) ?? "POST" }),
          prop("requestType", { type: "Literal", value: "multipart" }),
          prop("data", { type: "Identifier", start: node.start, end: node.start, contract: {
            kind: "input", expression: `Upload multipart file field: ${literal(config.get("name")) ?? "file"}; fields: ${config.get("data") ? source.slice(config.get("data").start, config.get("data").end) : "none"}`,
            fields: [], fixed: {},
          } }),
        ] };
        inspect({ type: "CallExpression", start: node.start, end: node.end,
          callee: { type: "Identifier", name: "__uploadComponent" }, arguments: [uploadAction, options] }, ancestors);
      }
      const method = literal(config.get("method"));
      let urlNode = config.get("url");
      if (typeof method === "string" && urlNode && ancestors.at(-1)?.type === "VariableDeclarator") {
        if (urlNode.type === "ArrowFunctionExpression") urlNode = urlNode.body;
        if (urlPattern(urlNode, source)) {
          const slot = (expression) => ({ type: "Identifier", start: node.start, end: node.start,
            contract: { expression, kind: "input", fields: [], fixed: {}, optional: true } });
          const prop = (name, value) => ({ type: "Property", key: { name }, value });
          const options = { type: "ObjectExpression", properties: [
            prop("method", config.get("method")), prop("params", slot("request options.params")),
            ...(!["GET", "HEAD"].includes(method.toUpperCase()) ? [prop("data", slot("request options.data"))] : []),
          ] };
          inspect({ type: "CallExpression", start: node.start, end: node.end,
            callee: { type: "Identifier", name: "__generatedRequestConfig" }, arguments: [urlNode, options],
          }, ancestors);
        }
      }
    }
    if (node.type === "Literal" && typeof node.value === "string" && apiPattern.test(node.value)) {
      references.push({ path: node.value, offset: node.start });
    }
    if (node.type !== "CallExpression") return;
    let urlNode = node.arguments[0];
    let configNode = node.arguments[1];
    let config = properties(configNode);
    let method = literal(config.get("method"));
    let queryNode = config.get("params"), bodyNode = config.get("data") ?? config.get("body");
    let style = "request";
    if (urlNode?.type === "ObjectExpression") {
      style = "axios-config";
      configNode = urlNode;
      config = properties(configNode);
      urlNode = config.get("url");
      method = literal(config.get("method"));
      queryNode = config.get("params"); bodyNode = config.get("data") ?? config.get("body");
    } else if (node.callee.type === "MemberExpression") {
      const member = node.callee.property.name ?? literal(node.callee.property);
      if (["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"].includes(member)) {
        style = "openapi-fetch"; method = member;
        queryNode = properties(config.get("params")).get("query");
        bodyNode = config.get("body");
      } else if (["get", "post", "put", "patch", "delete", "head"].includes(member)) {
        style = "axios-method"; method = member;
        const receiver = source.slice(node.callee.object.start, node.callee.object.end);
        if (sourceFile.startsWith("flow/") && receiver.endsWith(".ew")) {
          style = "umi-method"; configNode = node.arguments[1]; config = properties(configNode);
          bodyNode = config.get("data");
        } else if (["post", "put", "patch"].includes(member)) {
          bodyNode = node.arguments[1]; configNode = node.arguments[2]; config = properties(configNode);
        }
        queryNode = config.get("params");
      }
    }
    if (!method && !config.has("method") && requestFunctions.has(node.callee.name)) method = "GET";
    if (!method && !config.has("method") && ["ArrowFunctionExpression", "FunctionExpression"].includes(node.arguments[1]?.type)) {
      const callbackMethods = new Set();
      walk(node.arguments[1].body, [], (candidate) => {
        if (candidate.type === "CallExpression" && requestFunctions.has(candidate.callee.name)) {
          callbackMethods.add(literal(properties(candidate.arguments[1]).get("method")) ?? "GET");
        }
      });
      if (callbackMethods.size === 1) method = [...callbackMethods][0];
    }
    if (bodyNode?.type === "CallExpression" && bodyNode.callee.type === "MemberExpression" &&
        bodyNode.callee.object.name === "JSON" && bodyNode.callee.property.name === "stringify") bodyNode = bodyNode.arguments[0];
    if (urlNode?.type === "Identifier" && requestFunctions.has(node.callee.name)) {
      // Resolve a local URL alias, without evaluating code or following other scopes.
      for (const owner of [...ancestors].reverse().filter((n) => scopeTypes.has(n.type))) {
        const initializer = scopes.get(owner)?.get(urlNode.name);
        if (initializer) { urlNode = initializer; break; }
        if (owner.params?.some((p) => p.type === "Identifier" && p.name === urlNode.name)) break;
      }
    }
    if (forcedUrl) urlNode = forcedUrl;
    if (!forcedUrl) {
      const choices = urlAlternatives(urlNode);
      if (choices.length > 1) {
        for (const choice of choices) inspect(node, ancestors, choice);
        return;
      }
    }
    const url = urlPattern(urlNode, source);
    if (!url) return;
    // A URL passed to a logger/helper is an API reference, not a proven request.
    if (!method && !config.has("method") && !config.has("params") && !config.has("data")) return;
    method = typeof method === "string" ? method.toUpperCase() : null;
    const wrapper = [...ancestors].reverse().find((n) => n.type === "Property" || n.type === "VariableDeclarator" || n.type === "FunctionDeclaration");
    const sourceName = wrapper?.type === "Property" ? keyName(wrapper) : wrapper?.id?.name;
    const reasons = [];
    if (!method || !["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"].includes(method)) reasons.push("dynamic-or-unsupported-method");
    if (source.slice(bodyNode?.start ?? 0, bodyNode?.end ?? 0).includes("FormData")) reasons.push("multipart-body");
    const headers = config.get("headers");
    const staticHeaders = {};
    const safeHeaders = ["content-type", "xybot-product", "accept"];
    if (headers) {
      const headerEntries = [...properties(headers)];
      if (headers.type !== "ObjectExpression" || headers.properties.some((p) => p.type !== "Property") ||
          !headerEntries.every(([key, value]) => (safeHeaders.includes(key.toLowerCase()) && typeof literal(value) === "string") ||
            (key.toLowerCase() === "authorization" && /^['"]Bearer ['"](?:\s*\+|\.concat\()/.test(source.slice(value.start, value.end))))) {
        reasons.push("custom-headers-require-review");
      } else Object.assign(staticHeaders, Object.fromEntries(headerEntries.filter(([key]) => key.toLowerCase() !== "authorization").map(([key, value]) => [key.toLowerCase(), literal(value)])));
    }
    const responseType = literal(config.get("responseType")) ?? (url.template === "/api/mixCloud/app/pubic/downloadAppsZip" ? "blob" : "json");
    const encoding = ["/api/dispatch/v2/schedule/import/robot/excel", "/api/v1/enterpriseUser/createEnterpriseUserByExcel", "/api/mixCloud/app/private/uploadAppsZip", "/api/console/app/importApp"].includes(url.template)
      ? "multipart" : ["form", "multipart"].includes(literal(config.get("requestType"))) ? literal(config.get("requestType")) : "json";
    if (node.callee.name === "__uploadComponent") style = "upload-component";
    if (node.callee.name === "__generatedRequestConfig") style = "generated-config";
    if (!["json", "blob", "arraybuffer", "text"].includes(responseType)) reasons.push("unsupported-response-type");
    const query = contract(queryNode, source), body = contract(bodyNode, source);
    const signature = JSON.stringify({ method, path: url.template, query, body, responseType, encoding, staticHeaders });
    const hash = createHash("sha256").update(signature).digest("hex").slice(0, 10);
    const id = `${(method ?? "DYNAMIC").toLowerCase()}_${url.template.split("?")[0].replace(/^\/api\//, "").replace(/[^a-zA-Z0-9]+/g, "_").slice(0, 95)}_${hash}`;
    operations.push({
      id, module: operationModule(url.template), method, path: url.template,
      service: url.template.startsWith("/gw-api/") ? "gateway" : "api",
      pathParameters: url.pathParameters, query, body, responseType, encoding, style,
      sourceName: sourceName ?? null,
      source: { file: sourceFile, url: sourceUrl, offset: node.start, end: node.end },
      requestExpression: redactSource(source.slice(node.start, node.end)),
      staticHeaders,
      callable: reasons.length === 0, blockedReasons: reasons,
      verification: "frontend-source",
    });
  };
  walk(ast, [], inspect);
  return { operations, references };
}

export function buildCatalog(sourceDirectory) {
  const manifest = JSON.parse(fs.readFileSync(path.join(sourceDirectory, "manifest.json"), "utf8"));
  const allFiles = [...manifest.files];
  const entryUrls = [manifest.entryUrl];
  for (const directory of fs.readdirSync(sourceDirectory, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
    const nestedManifest = path.join(sourceDirectory, directory.name, "manifest.json");
    if (!fs.existsSync(nestedManifest)) continue;
    const nested = JSON.parse(fs.readFileSync(nestedManifest, "utf8"));
    entryUrls.push(nested.entryUrl);
    allFiles.push(...nested.files.map((file) => ({ ...file, file: `${directory.name}/${file.file}` })));
  }
  const byId = new Map();
  const unboundReferences = [];
  for (const file of allFiles) {
    const source = fs.readFileSync(path.join(sourceDirectory, file.file), "utf8");
    const digest = createHash("sha256").update(source).digest("hex");
    if (digest !== file.sha256) throw new Error(`Asset hash mismatch: ${file.file}`);
    const extracted = extractOperations(source, file.file, file.url);
    for (const operation of extracted.operations) {
      const previous = byId.get(operation.id);
      if (previous) previous.alsoSeenIn.push(operation.source);
      else byId.set(operation.id, { ...operation, alsoSeenIn: [] });
    }
    for (const ref of extracted.references) {
      if (!extracted.operations.some((op) => ref.offset >= op.source.offset && ref.offset < op.source.end)) {
        unboundReferences.push({ ...ref, file: file.file });
      }
    }
  }
  return { schemaVersion: 1, entryUrl: manifest.entryUrl, entryUrls, capturedAt: manifest.capturedAt,
    files: allFiles, operations: [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)), unboundReferences };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [sourceDirectory, outputFile] = process.argv.slice(2);
  if (!sourceDirectory || !outputFile) throw new Error("Usage: node scripts/extract-console-operations.mjs <asset-directory> <output.json>");
  const catalog = buildCatalog(sourceDirectory);
  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  fs.writeFileSync(outputFile, `${JSON.stringify(catalog, null, 2)}\n`);
  console.log(JSON.stringify({ files: catalog.files.length, operations: catalog.operations.length,
    callable: catalog.operations.filter((op) => op.callable).length, unboundReferences: catalog.unboundReferences.length }));
}
