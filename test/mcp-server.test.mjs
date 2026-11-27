import assert from "node:assert/strict";
import test from "node:test";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";

import { createYingdaoMcpServer } from "../src/mcp-server.mjs";

async function connectedClient(apiClient) {
  const server = createYingdaoMcpServer({ clientFactory: () => apiClient });
  const client = new Client({ name: "test-client", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return { client, server };
}

test("actual stdio entry starts from a path containing non-ASCII characters", async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("../src/mcp-server.mjs", import.meta.url))],
  });
  const client = new Client({ name: "stdio-smoke", version: "1.0.0" });
  try {
    await client.connect(transport);
    const result = await client.callTool({ name: "get_console_catalog_summary", arguments: {} });
    assert.ok(result.structuredContent.operationCount >= 600);
    const tools = await client.listTools();
    assert.equal(tools.tools.length, 13);
  } finally {
    await transport.close();
  }
});

test("MCP server distinguishes queries and catalog tools from non-idempotent writes", async () => {
  const { client } = await connectedClient({});
  const response = await client.listTools();

  assert.deepEqual(
    response.tools.map((tool) => tool.name).sort(),
    [
      "analyze_recent_errors",
      "describe_console_operation",
      "execute_console_operation",
      "get_app_statistics",
      "get_console_catalog_summary",
      "get_daily_runtime",
      "get_exception_details",
      "get_runtime_total",
      "list_execution_records",
      "list_schedule_plans",
      "query_console_operation",
      "search_console_operations",
      "start_schedule_plan",
    ],
  );
  assert.ok(response.tools.filter((tool) => !["start_schedule_plan", "execute_console_operation"].includes(tool.name))
    .every((tool) => tool.annotations?.readOnlyHint === true));
  const start = response.tools.find((tool) => tool.name === "start_schedule_plan");
  assert.equal(start.annotations.readOnlyHint, false);
  assert.equal(start.annotations.idempotentHint, false);
  assert.equal(start.annotations.destructiveHint, true);
  const execute = response.tools.find((tool) => tool.name === "execute_console_operation");
  assert.equal(execute.annotations.readOnlyHint, false);
  assert.equal(execute.annotations.idempotentHint, false);
});

test("offline catalog MCP tools work without authentication or creating an API client", async () => {
  const { client } = await connectedClient({});
  const summary = await client.callTool({ name: "get_console_catalog_summary", arguments: {} });
  assert.ok(summary.structuredContent.operationCount > 400);
  const found = await client.callTool({ name: "search_console_operations", arguments: { keyword: "/schedule/manual/start" } });
  assert.ok(found.structuredContent.total > 0);
  const detail = await client.callTool({ name: "describe_console_operation", arguments: { operationId: found.structuredContent.data[0].id } });
  assert.equal(detail.structuredContent.method, "POST");
});

test("generic MCP calls preserve access mode and remove nested credential fields", async () => {
  const calls = [];
  const { client } = await connectedClient({
    async callConsoleOperation(input, options) {
      calls.push({ input, options });
      return { success: true, data: { value: "public", accessToken: "hidden", nested: { client_secret: "hidden", "Set-Cookie": "hidden" } } };
    },
  });
  for (const [name, access] of [["query_console_operation", "read"], ["execute_console_operation", "write"]]) {
    const response = await client.callTool({ name, arguments: { operationId: "example", query: { page: 1 } } });
    assert.equal(calls.at(-1).options.access, access);
    assert.equal(response.structuredContent.data.value, "public");
    assert.doesNotMatch(JSON.stringify(response), /hidden/);
  }
});

test("schedule MCP tools route queries and reject malformed UUIDs before calling start", async () => {
  const calls = [];
  const apiClient = {
    async listSchedulePlans(input) { calls.push(input); return { code: 200, data: [] }; },
    async startSchedulePlan(input) { calls.push(input); return { code: 200, success: true, data: null }; },
  };
  const { client } = await connectedClient(apiClient);
  await client.callTool({ name: "list_schedule_plans", arguments: { key: "test" } });
  assert.equal(calls[0].page, 1);
  assert.equal(calls[0].key, "test");
  const invalid = await client.callTool({ name: "start_schedule_plan", arguments: { scheduleUuid: "bad" } });
  assert.equal(invalid.isError, true);
  assert.equal(calls.length, 1);
  const scheduleUuid = "12345678-1234-4234-8234-123456789abc";
  const started = await client.callTool({ name: "start_schedule_plan", arguments: { scheduleUuid } });
  assert.equal(started.structuredContent.success, true);
  assert.equal(calls[1].scheduleUuid, scheduleUuid);
});

test("MCP runtime tool calls the API client and returns structured content", async () => {
  const apiClient = {
    async getTenantDailyRuntime({ days }) {
      return { success: true, data: [{ statisticDate: 20260805, dayRunTime: "70.33" }], days };
    },
  };
  const { client } = await connectedClient(apiClient);

  const response = await client.callTool({ name: "get_daily_runtime", arguments: { days: 7 } });

  assert.equal(response.isError, undefined);
  assert.equal(response.structuredContent.days, 7);
  assert.equal(response.structuredContent.data[0].dayRunTime, "70.33");
});

test("MCP tools convert API failures into safe tool errors", async () => {
  const apiClient = {
    async getAppStatisticsTotal() {
      throw new Error("Login failed");
    },
  };
  const { client } = await connectedClient(apiClient);

  const response = await client.callTool({
    name: "get_runtime_total",
    arguments: { startStatisticDate: "2026-08-01", endStatisticDate: "2026-08-05" },
  });

  assert.equal(response.isError, true);
  assert.match(response.content[0].text, /Login failed/);
});
