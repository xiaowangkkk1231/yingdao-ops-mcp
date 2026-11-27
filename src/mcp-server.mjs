#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { YingdaoApiClient } from "./yingdao-api.mjs";
import { analyzeRecentErrors } from "./yingdao-analysis.mjs";
import { consoleCatalogSummary, getConsoleOperation, searchConsoleOperations } from "./console-catalog.mjs";
import { scrubSecrets } from "./scrub-secrets.mjs";

const readOnlyAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Date in YYYY-MM-DD format");

function createEnvironmentClient() {
  return new YingdaoApiClient({
    username: process.env.YINGDAO_USERNAME,
    password: process.env.YINGDAO_PASSWORD,
    encryptedPassword: process.env.YINGDAO_ENCRYPTED_PASSWORD,
    basicAuth: process.env.YINGDAO_BASIC_AUTH,
    accessToken: process.env.YINGDAO_ACCESS_TOKEN,
  });
}

function result(value) {
  const structuredContent = scrubSecrets(value);
  return {
    content: [{ type: "text", text: JSON.stringify(structuredContent, null, 2) }],
    structuredContent,
  };
}

function errorResult(error) {
  const message = error instanceof Error ? error.message : "Unknown Yingdao API error";
  return {
    content: [{ type: "text", text: JSON.stringify({ error: message }) }],
    isError: true,
  };
}

function safeTool(clientFactory, handler) {
  return async (input, extra) => {
    try {
      return result(await handler(clientFactory(), input, extra.signal));
    } catch (error) {
      return errorResult(error);
    }
  };
}

function localTool(handler) {
  return async (input) => {
    try { return result(handler(input)); } catch (error) { return errorResult(error); }
  };
}

export function createYingdaoMcpServer({ clientFactory = createEnvironmentClient } = {}) {
  const server = new McpServer({ name: "yingdao-ops", version: "0.4.0" });

  server.registerTool("get_console_catalog_summary", {
    title: "查看影刀后台接口覆盖范围",
    description: "离线查看当前前端版本的接口、模块和验证范围，无需登录。静态提取不代表业务请求已实测。",
    inputSchema: {}, annotations: readOnlyAnnotations,
  }, localTool(consoleCatalogSummary));

  server.registerTool("search_console_operations", {
    title: "搜索影刀后台接口",
    description: "按路径、函数名、中文模块名搜索已提取的后台操作，返回 operationId、请求方式、读写属性和可调用状态。先搜索再查看详情；无需登录。",
    inputSchema: {
      keyword: z.string().max(500).default(""), module: z.string().optional(),
      access: z.enum(["read", "write"]).optional(), callable: z.boolean().optional(),
      page: z.number().int().min(1).default(1), size: z.number().int().min(1).max(100).default(20),
    }, annotations: readOnlyAnnotations,
  }, localTool(searchConsoleOperations));

  server.registerTool("describe_console_operation", {
    title: "查看影刀后台接口参数",
    description: "查看 operationId 对应的路径参数、query、body、固定值及原始前端请求表达式。参数表达式为提取依据，不是完整服务端 Schema；缺少的信息需继续捕获。",
    inputSchema: { operationId: z.string().min(1) }, annotations: readOnlyAnnotations,
  }, localTool(({ operationId }) => getConsoleOperation(operationId)));

  const consoleInputSchema = {
    operationId: z.string().min(1), pathParams: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
    query: z.record(z.string(), z.unknown()).optional(), body: z.unknown().optional(),
  };
  server.registerTool("query_console_operation", {
    title: "调用影刀后台查询接口",
    description: "调用目录中标记 read 且 callable 的接口。按详情填写 query/body/pathParams；POST 查询同样支持。固定方法及路径来自目录，不接受任意 URL。",
    inputSchema: consoleInputSchema, annotations: readOnlyAnnotations,
  }, safeTool(clientFactory, (client, input, signal) => client.callConsoleOperation(input, { access: "read", signal })));

  server.registerTool("execute_console_operation", {
    title: "执行影刀后台操作",
    description: "调用目录中标记 write 且 callable 的接口，可能运行机器人、修改或删除资源、重置凭据、发送通知或影响费用。仅按用户已明确授权的目标和操作调用，封装接口的请求本身不授权执行业务。先查看接口详情。不自动重试；不确定结果先回查资源状态。",
    inputSchema: consoleInputSchema,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
  }, safeTool(clientFactory, (client, input, signal) => client.callConsoleOperation(input, { access: "write", signal })));

  server.registerTool(
    "list_schedule_plans",
    {
      title: "查询影刀常规调度任务",
      description: "分页查询常规任务计划，key 按任务名称搜索。返回 uuid、名称、机器人、启用状态及执行时间；同名任务须核对 UUID。",
      inputSchema: {
        page: z.number().int().min(1).default(1),
        size: z.number().int().min(1).max(1000).default(10),
        key: z.string().optional(),
      },
      annotations: readOnlyAnnotations,
    },
    safeTool(clientFactory, (client, input, signal) => client.listSchedulePlans({ ...input, signal })),
  );

  server.registerTool(
    "start_schedule_plan",
    {
      title: "立即执行影刀调度任务",
      description: "按 list_schedule_plans 返回的 UUID 立即执行一次常规调度任务，会触发真实机器人及业务操作。仅在用户授权该目标任务后调用。返回成功仅表示提交，不表示执行完成。异常响应后先查执行记录，不可盲目重试。此工具不修改计划启用状态或定时规则。",
      inputSchema: { scheduleUuid: z.string().uuid() },
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    safeTool(clientFactory, (client, input, signal) => client.startSchedulePlan({ ...input, signal })),
  );

  server.registerTool(
    "list_execution_records",
    {
      title: "查询影刀执行记录",
      description: "分页查询影刀应用执行记录。异常状态使用 error。",
      inputSchema: {
        page: z.number().int().min(1).default(1),
        size: z.number().int().min(1).max(1000).default(10),
        isLast: z.boolean().default(false),
        scheduleUuidList: z.array(z.string()).default([]),
        statusList: z.array(z.string()).default([]),
      },
      annotations: readOnlyAnnotations,
    },
    safeTool(clientFactory, (client, input, signal) =>
      client.listExecutionRecords({ ...input, signal }),
    ),
  );

  server.registerTool(
    "get_exception_details",
    {
      title: "获取影刀异常详情",
      description: "根据执行实例和机器人 UUID 获取任务错误、起止时间和截图等详情。",
      inputSchema: {
        sceneInstUuid: z.string().min(1),
        robotClientUuid: z.string().min(1),
        page: z.number().int().min(1).default(1),
        size: z.number().int().min(1).max(100).default(10),
      },
      annotations: readOnlyAnnotations,
    },
    safeTool(clientFactory, (client, input, signal) =>
      client.getExceptionDetails({ ...input, signal }),
    ),
  );

  server.registerTool(
    "get_app_statistics",
    {
      title: "查询影刀应用统计",
      description: "按日期范围分页查询应用运行次数、运行时长、负责人和发布状态。",
      inputSchema: {
        page: z.number().int().min(1).default(1),
        size: z.number().int().min(1).max(1000).default(100),
        startStatisticDate: dateSchema,
        endStatisticDate: dateSchema,
        sortBy: z.string().default("3"),
      },
      annotations: readOnlyAnnotations,
    },
    safeTool(clientFactory, (client, input, signal) =>
      client.getAppStatistics({ ...input, signal }),
    ),
  );

  server.registerTool(
    "get_runtime_total",
    {
      title: "汇总影刀运行次数和时长",
      description: "获取指定日期范围的总运行次数和总运行时长。",
      inputSchema: {
        startStatisticDate: dateSchema,
        endStatisticDate: dateSchema,
      },
      annotations: readOnlyAnnotations,
    },
    safeTool(clientFactory, (client, input, signal) =>
      client.getAppStatisticsTotal({ ...input, signal }),
    ),
  );

  server.registerTool(
    "get_daily_runtime",
    {
      title: "查询影刀每日运行时长",
      description: "获取最近 N 天的每日运行时长和累计运行时长；响应通常包含一个基线点。",
      inputSchema: { days: z.number().int().min(1).max(31).default(7) },
      annotations: readOnlyAnnotations,
    },
    safeTool(clientFactory, (client, input, signal) =>
      client.getTenantDailyRuntime({ ...input, signal }),
    ),
  );

  server.registerTool(
    "analyze_recent_errors",
    {
      title: "分析影刀近期运行异常",
      description: "查询日期范围内的异常实例和详情，按错误原因、应用和机器人汇总。",
      inputSchema: {
        startDate: dateSchema,
        endDate: dateSchema,
        top: z.number().int().min(1).max(50).default(20),
      },
      annotations: readOnlyAnnotations,
    },
    safeTool(clientFactory, (client, input, signal) =>
      analyzeRecentErrors(client, { ...input, signal }),
    ),
  );

  return server;
}

async function main() {
  const server = createYingdaoMcpServer();
  await server.connect(new StdioServerTransport());
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : "MCP server failed");
    process.exit(1);
  });
}
