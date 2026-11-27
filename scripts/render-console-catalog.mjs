import fs from "node:fs";
import { consoleCatalogSummary, getConsoleOperation } from "../src/console-catalog.mjs";

const catalog = JSON.parse(fs.readFileSync(new URL("../src/console-operations.json", import.meta.url), "utf8"));
const summary = consoleCatalogSummary();
const list = catalog.operations.find((op) => op.path === "/api/dispatch/v2/schedule/list" && op.method === "POST");
const rows = [
  "# 影刀后台接口目录", "",
  `采集日期：2026-11-27。当前记录 ${summary.assetCount} 个公开 JavaScript 资源、${summary.operationCount} 个请求定义、${summary.endpointCount} 个方法/路径组合；${summary.callableCount} 个定义已接入统一调用器。相同接口因参数结构不同，可能对应多个 operationId。`, "",
  "这是当前账号后台所加载版本的前端契约目录，不代表影刀服务端的所有接口，也不代表每个请求已在生产环境实测。未调用业务写入接口，保留了此前暂不实跑的约束。", "",
  "## 使用方式", "",
  "1. 使用 `get_console_catalog_summary` 查看覆盖范围。",
  "2. 使用 `search_console_operations` 按中文模块、函数名或 API 路径搜索。",
  "3. 使用 `describe_console_operation` 查看 pathParams、query、body、固定值、来源表达式及单独的抓包证据。",
  "4. 查询使用 `query_console_operation`；写入使用 `execute_console_operation`。CLI 对应 `console-summary`、`console-search`、`console-describe`、`console-query`、`console-execute`。", "",
  "目录检索和详情无需认证。网络调用沿用项目的账号登录或环境变量认证；不要复制浏览器 Token 到源码或文档。", "",
  "API 客户端示例（已构造并认证的 `client`）：", "", "```js",
  `await client.callConsoleOperation({ operationId: "${list.id}", body: { page: 1, size: 10 } }, { access: "read" });`, "```", "",
  "接口详情中的 `expression` 是前端原始表达式，只供核对参数，不执行这些代码，也不是完整服务端 Schema。调用器固定方法和路径，编码动态路径参数，校验固定值；不允许通过 read 工具执行标记 write 的操作。无法确认副作用的接口保守放入 write。", "",
  "`encoding: multipart` 的 body 形如 `{fields: {业务字段: \"值\"}, files: [{fieldName: \"file\", fileName: \"sample.xlsx\", contentType: \"application/octet-stream\", base64: \"文件字节的Base64\"}]}`。不读取任意本地路径。文件导入接口的字段名以详情和页面请求为准。带返回签名 URL 的文件传输是多步流程，目录中的获取上传地址不等于已上传文件。", "",
  "Umi、Axios 和 OpenAPI 客户端的查询参数分别按其前端方式序列化。表单、JSON 和已识别的 multipart 均支持；二进制响应返回 Base64 和内容类型。分页接口只请求指定页，不自动遍历。", "",
  "写操作不会自动重试。HTTP/网络失败可能发生在服务端已受理之后，应先回查资源或执行记录。调度 v2/v5 写操作会检查当前租户的 dispatch_arch5 是否匹配。接口封装授权不等于运行、删除、发通知或付费的业务授权。", "",
  "## 模块覆盖", "", "| 模块 | 请求定义数 |", "|---|---:|",
  ...summary.modules.map(({ module, count }) => `| ${module} | ${count} |`), "",
  "## 来源版本", "",
  ...summary.entryUrls.map((url) => `- ${url}`), "",
  "每个文件的 SHA-256、来源 URL 和请求字符偏移均保存在 `src/console-operations.json`。公开前端原文件仅放在工作目录的 `outputs/yingdao-console-20261127`，不随代码提交。重新提取方式：", "", "```powershell",
  "# 使用 scripts/capture-console-assets.ps1，按本节各入口下载到各自目录；主目录保存主控制台 manifest.json，独立模块保存到其子目录。",
  "node scripts/extract-console-operations.mjs <资源根目录> src/console-operations.json",
  "node scripts/render-console-catalog.mjs",
  "npm test", "```", "",
  "## 验证证据", "",
  "`src/console-observations.json` 单独记录真实列表查询、工作队列查询、菜单和调度架构请求，以及发送前拦截的启动请求；不保存账号、Token、Cookie 或业务记录。其余请求的依据是前端静态代码。上传控件使用前端 Upload 的默认 POST 与 FormData 行为；账号 Excel、调度 Excel 和应用导入依据其调用与 Content-Type 特殊处理封装。", "",
  "## 需补充捕获的定义", "", "| operationId | 路径 | 原因 |", "|---|---|---|",
  ...catalog.operations.filter((op) => !op.callable).map((op) => `| \`${op.id}\` | \`${op.path}\` | ${op.blockedReasons.join(", ")} |`), "",
  "认证专用接口仍由 `YingdaoAuthClient` 处理，不能把前端公开的 Basic 字符串作为普通后台请求凭据保存。动态产品标识、特殊授权头等上下文没有确认时，统一调用器会拒绝发送。", "",
  "## 全部请求定义", "", "| operationId | 模块 | 方法 | 路径 | 入口 | 状态 |", "|---|---|---|---|---|---|",
  ...catalog.operations.map((op) => `| \`${op.id}\` | ${op.module} | ${op.method ?? "待确认"} | \`${op.path.replaceAll("|", "\\|")}\` | ${getConsoleOperation(op.id).access} | ${op.callable ? "已封装，静态验证" : "等待捕获"} |`), "",
  "## 尚未绑定为请求的 API 引用", "",
  `还有 ${catalog.unboundReferences.length} 处 API 字符串引用未绑定为可重放请求。它们可能来自认证拦截器、可变服务域名、示例/诊断代码或组件内部的间接请求，不能据此猜测 HTTP 方法。`, "",
  "| 引用路径 | 文件 | 字符偏移 |", "|---|---|---:|",
  ...catalog.unboundReferences.map((ref) => `| \`${ref.path}\` | ${ref.file} | ${ref.offset} |`), "",
];
fs.writeFileSync(new URL("../docs/console-api-catalog.md", import.meta.url), `${rows.join("\n").trimEnd()}\n`);
console.log(JSON.stringify(summary, null, 2));
