import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { consoleCatalogSummary, getConsoleOperation, prepareConsoleRequest, searchConsoleOperations, classifyOperation } from "../src/console-catalog.mjs";
import { YingdaoApiClient, serializeConsoleQuery, createConsoleMultipart } from "../src/yingdao-api.mjs";
import { extractOperations } from "../scripts/extract-console-operations.mjs";

const catalog = JSON.parse(fs.readFileSync(new URL("../src/console-operations.json", import.meta.url), "utf8"));
function find(path, method) {
  const op = catalog.operations.find((op) => op.path === path && op.method === method && op.callable);
  assert.ok(op, `${method} ${path} must be represented`);
  return getConsoleOperation(op.id);
}

test("AST extraction preserves query versus JSON body across the two console clients", () => {
  const source = `const api={list(e){return req("/api/demo/list",{method:"post",data:e})},reset(e){return req("/api/demo/reset",{method:"post",params:e})}}; Ct.GET("/api/demo/info",{params:{query:{uuid:id}}}); Ct.POST("/api/demo/edit",{body:{name:n,enabled:true}});`;
  const { operations } = extractOperations(source, "fixture.js", "https://example.test/fixture.js");
  assert.equal(operations.length, 4);
  assert.equal(operations.find((op) => op.path === "/api/demo/list").body.kind, "input");
  assert.equal(operations.find((op) => op.path === "/api/demo/reset").body, null);
  assert.deepEqual(operations.find((op) => op.path === "/api/demo/info").query.fields, ["uuid"]);
  assert.deepEqual(operations.find((op) => op.path === "/api/demo/edit").body.fixed, { enabled: true });
});

test("AST extraction recognizes generated REST configs and default GET aliases", () => {
  const source = `const cfg={method:"Delete",url:({id:e})=>\`/api/demo/items/\${e}\`}; const q=e=>req("/api/demo/page",{method:"GET",params:e}); const fn=()=>{const u="/api/demo/info";return req(u)};`;
  const { operations } = extractOperations(source, "fixture.js", "https://example.test/fixture.js");
  assert.ok(operations.some((op) => op.path === "/api/demo/items/{path1}" && op.method === "DELETE"));
  assert.ok(operations.some((op) => op.path === "/api/demo/info" && op.method === "GET"));
});

test("Umi method helpers unwrap options.data instead of sending a nested data body", () => {
  const { operations } = extractOperations('client.ew.post("/api/demo/save",{data:{name:input},params:{id:uuid}})', "flow/test.js", "https://example.test/test.js");
  assert.equal(operations[0].style, "umi-method");
  assert.deepEqual(operations[0].body.fields, ["name"]);
  assert.deepEqual(operations[0].query.fields, ["id"]);
});

test("conditional URLs produce distinct contracts and embedded Basic headers are redacted", () => {
  const { operations } = extractOperations('request(flag?"/api/demo/edit":"/api/demo/add",{method:"POST",data:input}); request("/oauth/token/v2",{method:"POST",headers:{Authorization:"Basic test-secret"}})', "test.js", "https://example.test/test.js");
  assert.equal(operations.length, 3);
  assert.ok(operations.some((op) => op.path === "/api/demo/edit"));
  assert.ok(operations.some((op) => op.path === "/api/demo/add"));
  assert.doesNotMatch(JSON.stringify(operations), /test-secret/);
  assert.equal(operations.find((op) => op.path === "/oauth/token/v2").callable, false);
});

test("multipart encoding preserves file bytes and does not read local files", async () => {
  const form = createConsoleMultipart({ fields: { mode: "test" }, files: [
    { fieldName: "file", fileName: "sample.txt", contentType: "text/plain", base64: "aGVsbG8=" },
  ] });
  assert.equal(form.get("mode"), "test");
  assert.equal(await form.get("file").text(), "hello");
  assert.throws(() => createConsoleMultipart({ files: [{ fieldName: "file", fileName: "a", base64: "invalid!" }] }), /base64/);
});

test("catalog covers all captured assets and does not expose mutable internal entries", () => {
  const summary = consoleCatalogSummary();
  assert.ok(summary.assetCount >= 40);
  assert.ok(summary.operationCount >= 600);
  assert.equal(new Set(catalog.operations.map((op) => op.id)).size, catalog.operations.length);
  const first = getConsoleOperation(catalog.operations[0].id);
  first.method = "PATCH";
  assert.equal(getConsoleOperation(first.id).method, catalog.operations[0].method);
  assert.throws(() => getConsoleOperation("https://malicious.invalid/"), /Unknown/);
  assert.throws(() => searchConsoleOperations({ size: 101 }), /pagination/);
});

test("read classification excludes destructive GET endpoints", () => {
  for (const path of ["/api/user/resetPassword", "/api/enterprise/invite/resetInviteLink", "/api/app/delete", "/api/user/logout"]) {
    assert.equal(classifyOperation({ path, method: "GET" }), "write");
  }
  assert.equal(classifyOperation({ path: "/api/demo/list", method: "POST" }), "read");
  const write = find("/api/dispatch/v2/schedule/manual/start", "POST");
  assert.throws(() => prepareConsoleRequest({ operationId: write.id, query: {} }, "read"), /write/);
});

test("catalog requests encode path values, prevent fixed query overrides, and reject unbound channels", () => {
  const dynamic = catalog.operations.find((op) => op.callable && op.pathParameters.length && !op.body);
  assert.ok(dynamic);
  const mode = getConsoleOperation(dynamic.id).access;
  const params = Object.fromEntries(dynamic.pathParameters.map((p) => [p.name, "a/b?x=1#hash"]));
  const prepared = prepareConsoleRequest({ operationId: dynamic.id, pathParams: params }, mode);
  assert.ok(prepared.path.includes("a%2Fb%3Fx%3D1%23hash"));
  assert.throws(() => prepareConsoleRequest({ operationId: dynamic.id }, mode), /pathParams/);
  assert.throws(() => prepareConsoleRequest({ operationId: dynamic.id, pathParams: { ...params, extra: "bad" } }, mode), /Unknown path/);
  const list = find("/api/dispatch/v2/schedule/list", "POST");
  assert.throws(() => prepareConsoleRequest({ operationId: list.id, query: { unsafe: 1 }, body: {} }, list.access), /query is not part/);
});

test("query serializer matches captured Umi repeat-array/JSON-object behavior", () => {
  assert.equal(serializeConsoleQuery({ id: ["a", "b"], filter: { enabled: true }, nil: null, absent: undefined }),
    "id=a&id=b&filter=%7B%22enabled%22%3Atrue%7D&nil");
  assert.equal(serializeConsoleQuery({ filter: { enabled: true }, id: [1, 2] }, "openapi-fetch"), "enabled=true&id=1&id=2");
  assert.equal(serializeConsoleQuery({ filter: { enabled: true }, id: [1, 2], nil: null }, "generated-config"),
    "filter%5Benabled%5D=true&id%5B%5D=1&id%5B%5D=2");
});

test("generic list call reproduces captured body and performs no business write", async () => {
  const calls = [];
  const client = new YingdaoApiClient({ accessToken: "test-token", fetchImpl: async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith("/requestCredential/get")) return Response.json({ data: { credential: "nonce" } });
    return Response.json({ success: true, code: 200, data: [] });
  } });
  const op = find("/api/dispatch/v2/schedule/list", "POST");
  await client.callConsoleOperation({ operationId: op.id, body: { page: 1, size: 10, key: "test" } });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].options.method, "POST");
  assert.deepEqual(JSON.parse(calls[1].options.body), { page: 1, size: 10, key: "test" });
  const before = calls.length;
  await assert.rejects(() => client.callConsoleOperation({ operationId: "missing" }), /Unknown/);
  assert.equal(calls.length, before);
});

test("generic writes are single-shot, architecture checked, and business failures propagate", async () => {
  const start = find("/api/dispatch/v2/schedule/manual/start", "POST");
  let writes = 0;
  const client = new YingdaoApiClient({ accessToken: "test-token", fetchImpl: async (url) => {
    if (String(url).includes("/feature-gray?")) return Response.json({ code: 200, success: true, data: false });
    if (String(url).endsWith("/requestCredential/get")) return Response.json({ data: { credential: "nonce" } });
    writes++;
    throw new TypeError("lost response");
  } });
  await assert.rejects(() => client.callConsoleOperation({ operationId: start.id, query: { scheduleUuid: "test-id" } }, { access: "write" }),
    (error) => error.details.outcome === "unknown");
  assert.equal(writes, 1);
});
