# Yingdao Ops MCP

面向影刀（ShadowBot）控制台的 MCP Server 与 Codex Skill。项目封装登录认证、调度任务查询与立即执行、执行记录、任务详情、应用统计、运行时长和异常聚合能力，让智能体可以通过自然语言管理已授权任务并生成结构化汇报。

> 本项目使用影刀控制台的非公开接口，用于已获授权账号的内部运维与后台操作。接口路径和响应字段可能随平台升级发生变化。

## v0.4.0 覆盖范围

2026-11-27 对主控制台及高级任务、工作队列、账号、API 连接器、智能办公助理五个独立模块的公开脚本进行提取，结果如下：

| 项目 | 数量 / 状态 |
|---|---|
| 前端 JavaScript 资源 | 79 个，保留来源 URL 与 SHA-256 |
| 请求定义 | 681 个，覆盖 570 个方法与路径组合 |
| 已接入统一调用器 | 678 个定义 |
| 需补充特殊认证上下文 | 3 个定义，调用器会拒绝发送 |
| 尚未绑定为请求的 API 字符串引用 | 43 处，保留在目录中待核对 |
| MCP 工具 | 13 个，其中 2 个可执行写操作 |
| 验证 | 32 项离线测试通过，实际 stdio MCP 启动与离线查询通过 |

同一接口在不同页面的参数结构可能不同，因此请求定义数大于方法与路径组合数。3 个待确认定义包括两个 API 连接器的特殊授权请求，以及不通过统一调用器发送的 OAuth 登录请求；普通账号登录已由 `YingdaoAuthClient` 单独封装。

这是当前前端版本可发现的接口范围，不等同于影刀服务端全部 API。除单独标注的列表等查询外，请求依据为前端代码；启动任务仅做过发送前拦截捕获，没有对生产业务逐项实跑。

- [完整后台接口目录、参数说明与待确认项](docs/console-api-catalog.md)
- [常规调度任务抓包记录](docs/schedule-capture-20261127.md)

## 功能

- 自动登录并在进程内缓存 `access_token`
- 按名称查询常规调度任务，并按 UUID 立即执行一次
- 扫描主控制台与独立模块脚本，生成可搜索的后台接口目录，统一封装查询与写操作
- 查询应用执行记录和执行状态
- 获取任务开始时间、结束时间与异常说明
- 按日期统计应用运行次数和运行时长
- 查询租户总运行数据与每日运行趋势
- 按异常任务 `startTime` 聚合错误、应用和机器人排行
- 为每类高频错误生成对应的处理建议
- 提供 Markdown 和单文件 HTML 汇报模板
- 对 MCP 返回结果自动移除常见敏感字段

## 架构

```mermaid
flowchart LR
    U["用户自然语言请求"] --> S["只读运行分析 Skill"]
    U --> M["yingdao_ops MCP Server"]
    S --> M
    M --> A["影刀 API 客户端"]
    A --> Y["影刀控制台接口"]
    M --> R["结构化结果"]
    R --> S
    S --> T["Markdown / HTML 汇报"]
```

运行分析 Skill 负责日期解释、只读工具选择、数据汇总和报告格式；后台操作通过 MCP 工具或 CLI 调用。MCP Server 负责认证、接口请求、参数校验、读写入口区分和敏感信息清理。

## 环境要求

- Node.js 22 或更高版本
- npm
- 可访问 `https://api.yingdao.com`
- 已获授权的影刀账号
- 支持 MCP 的客户端（使用 MCP 时）

项目当前使用 Node.js 22 验证。

## 快速开始

### 1. 安装依赖

```powershell
git clone https://github.com/xiaowangkkk1231/yingdao-ops-mcp.git
cd yingdao-ops-mcp
npm ci
```

### 2. 配置认证信息

复制环境变量模板：

```powershell
Copy-Item .env.example .env
```

编辑 `.env`，选择明文密码或 RSA 加密密码方式。

```env
YINGDAO_USERNAME=your-account
YINGDAO_PASSWORD=your-password
YINGDAO_BASIC_AUTH=base64-client-credentials
```

也可使用已有 RSA 加密密码；它同样属于登录凭据，需要妥善保管：

```env
YINGDAO_USERNAME=your-account
YINGDAO_ENCRYPTED_PASSWORD=your-rsa-encrypted-password
YINGDAO_BASIC_AUTH=base64-client-credentials
```

也可以临时使用已有 Token：

```env
YINGDAO_ACCESS_TOKEN=your-access-token
```

`YINGDAO_BASIC_AUTH` 是影刀登录接口使用的客户端 Basic 凭据，不是账号密码的 Base64 编码。

### 3. 离线验证

```powershell
npm test
node src/ops-cli.mjs console-summary
node scripts/call-mcp.mjs get_console_catalog_summary
```

以上命令不需要账号或 `.env`，不会发起后台业务请求。最后一条会实际启动 MCP 子进程，验证握手及目录查询。

### 4. 在线验证

配置 `.env` 后，只验证登录且不打印 Token：

```powershell
node --env-file=.env src/auth-cli.mjs
```

验证 MCP 握手并查询一日运行数据：

```powershell
npm run verify-mcp
```

在线验证会访问你自己的账号数据，但不会启动机器人或修改后台资源。`npm run auth` 和其他未带 `--env-file` 的命令要求认证变量已注入进程环境。

## MCP 配置

MCP Server 入口为 `src/mcp-server.mjs`。Codex 配置示例：

```toml
[mcp_servers.yingdao_ops]
command = "node"
args = [
  "--env-file-if-exists=D:/path/to/yingdao-ops-mcp/.env",
  "D:/path/to/yingdao-ops-mcp/src/mcp-server.mjs"
]
cwd = "D:/path/to/yingdao-ops-mcp"
enabled = true
required = false
startup_timeout_sec = 20
tool_timeout_sec = 180
```

将示例中的路径替换为本机绝对路径。修改 `.env` 或 MCP 配置后，重启 MCP 客户端使配置生效。

## MCP 工具

`start_schedule_plan` 和 `execute_console_operation` 会执行真实操作，其余工具均为只读操作。附带的运行分析 Skill 仍专注只读分析。

| 工具 | 功能 | 主要参数 |
|---|---|---|
| `get_console_catalog_summary` | 离线查看接口覆盖范围 | 无 |
| `search_console_operations` | 搜索后台接口 | `keyword`、`module`、`access`、`callable`、分页 |
| `describe_console_operation` | 查看请求参数、来源和验证证据 | `operationId` |
| `query_console_operation` | 调用已封装的查询接口 | `operationId`、`pathParams`、`query`、`body` |
| `execute_console_operation` | 执行已授权的后台写操作 | `operationId`、`pathParams`、`query`、`body` |
| `list_schedule_plans` | 分页查询常规任务计划 | `page`、`size`、`key`（任务名称） |
| `start_schedule_plan` | 立即执行一次指定任务 | `scheduleUuid`（列表返回的 `uuid`） |
| `list_execution_records` | 分页查询执行记录 | `page`、`size`、`statusList` |
| `get_exception_details` | 查询执行实例下的任务详情 | `sceneInstUuid`、`robotClientUuid` |
| `get_app_statistics` | 查询应用运行次数、时长和负责人 | 日期范围、分页参数 |
| `get_runtime_total` | 汇总指定日期范围的运行次数和时长 | 开始日期、结束日期 |
| `get_daily_runtime` | 查询最近 N 天每日运行时长 | `days` |
| `analyze_recent_errors` | 聚合异常应用、机器人和错误原因 | `startDate`、`endDate`、`top` |

### 后台接口目录与统一调用

覆盖主控制台及高级任务、工作队列、账号、API 连接器、智能办公助理等独立模块。完整清单、来源版本、验证状态和未能绑定的引用见 [后台接口目录](docs/console-api-catalog.md)。

先在本地检索，无需账号或 `.env`：

```powershell
node src/ops-cli.mjs console-summary
node src/ops-cli.mjs console-search '{"keyword":"工作队列","size":20}'
node src/ops-cli.mjs console-describe '{"operationId":"<搜索返回的 id>"}'
```

网络调用使用同一 `operationId`。读取使用 `console-query`，修改使用 `console-execute`；MCP 分别使用 `query_console_operation` 与 `execute_console_operation`。根据详情填写 `pathParams`、`query`、`body`，不要把请求配置中的 `data` 再包一层传入 body。文件导入、表单编码和二进制返回格式见完整目录。

例如，搜索常规任务列表接口，查看参数后再调用：

```powershell
node src/ops-cli.mjs console-search '{"keyword":"/dispatch/v2/schedule/list","callable":true}'
# 用搜索返回的 id 替换下方占位符；此接口的分页条件放在 body 中。
node --env-file=.env src/ops-cli.mjs console-query '{"operationId":"<搜索返回的 id>","body":{"page":1,"size":10}}'
```

`query` 是 URL 查询参数，`body` 是请求体，`pathParams` 用来替换详情中列出的路径占位符。HTTP 方法固定在目录里，无需自行填写；部分查询使用 POST，部分 GET 接口也可能修改数据，不能仅凭请求方法决定调用入口。

目录说明的是当前前端版本中发现的契约，不是服务端全部 API，也不表示所有写操作都已实测。`callable: false` 的定义保留来源和原因，统一调用器会拒绝发送，需继续补充对应上下文。统一写工具不会自动重试；先查目标状态再处理不确定结果。

### 立即执行调度任务

先查询任务名称，再核对返回的 `uuid`、名称、包含应用及执行机器人。同名任务必须明确目标 UUID。仅在用户已授权目标任务后调用启动工具。

```powershell
node --env-file=.env scripts/call-mcp.mjs list_schedule_plans '{"key":"你的任务名称","page":1,"size":10}'
# 将占位符替换为上一步返回的真实 uuid 后，才执行以下命令：
node --env-file=.env scripts/call-mcp.mjs start_schedule_plan '{"scheduleUuid":"<列表返回的 uuid>"}'
```

直接调用 API 客户端或 CLI 也使用相同逻辑：

```js
const plans = await client.listSchedulePlans({ key: "你的任务名称" });
// 核对目标并获得授权后：
const submitted = await client.startSchedulePlan({ scheduleUuid: targetUuid });
```

CLI 子命令分别为 `schedule-plans` 和 `start-schedule`，例如 `node --env-file=.env src/ops-cli.mjs schedule-plans '{"key":"你的任务名称"}'`。

启动请求使用 URL 查询参数 `scheduleUuid`，不发送 JSON 请求体，并自动获取临时 `X-Credential`。`code: 200` 的提交响应不代表应用执行完成；随后使用 `list_execution_records`，传入 `scheduleUuidList: ["目标 UUID"]` 查询状态。网络错误、超时或取消可能发生在服务端已受理之后，必须先查记录再决定是否重试。工具不会自动重试启动请求。

当前封装验证的是 `dispatch_arch5=false` 的常规任务接口。启动前会检查调度架构，未验证的新架构会拒绝启动。该操作只立即执行一次，不修改启用开关或定时规则。抓包依据及实测范围见 [调度接口捕获记录](docs/schedule-capture-20261127.md)。

### 异常统计时间口径

`analyze_recent_errors` 最终以任务详情中的 `startTime` 判断任务是否属于统计周期，而不是以执行实例的 `createTime` 作为最终筛选条件。

- 日期范围包含开始日和结束日
- 时区使用 `Asia/Shanghai`
- “最近 7 天”表示今天和之前 6 个自然日
- 异常时长由任务 `startTime` 到 `endTime` 计算

执行实例 `createTime` 仅用于发现候选记录和控制分页范围。

## Skill

Skill 源码位于：

```text
skills/yingdao-operations-analysis/
```

显式调用示例：

```text
$yingdao-operations-analysis 汇总最近 10 天运行异常数据
```

也可以直接使用自然语言：

- 统计最近 7 天运行过的应用
- 汇总最近 10 天运行异常数据
- 哪个机器人异常最多
- 分析最近失败次数最多的错误原因
- 统计最近 30 天每天的运行时长

Skill 不保存账号、密码或 Token。认证信息始终由 MCP Server 从 `.env` 或进程环境变量读取。

## 使用案例

以下案例均为虚构数据，仅用于展示智能体的使用方式和返回格式。

### 案例 1：汇总最近运行异常

用户请求：

```text
汇总最近 10 天运行异常数据
```

智能体会调用 `analyze_recent_errors`，按异常任务 `startTime` 统计并返回：

```text
统计范围：2026-01-01 至 2026-01-10
异常任务：42 次
受影响应用：6 个
受影响机器人：3 个
错误类型：9 种
异常运行时长：12.6 小时

高频错误：
1. 页面元素未找到：15 次，建议更新定位器并增加备用定位规则
2. 浏览器窗口失联：9 次，建议执行前重新获取窗口和页面对象
3. 接口请求超时：6 次，建议增加分级超时和指数退避重试
```

### 案例 2：统计运行过的应用

用户请求：

```text
统计最近 7 天运行过的应用，按运行次数排序
```

智能体会调用 `get_app_statistics`，读取全部分页并过滤 `runCount > 0`：

| 排名 | 应用 | 负责人 | 运行次数 | 运行时长 |
|---:|---|---|---:|---:|
| 1 | 示例-订单同步 | 示例用户甲 | 60 | 420.00 |
| 2 | 示例-库存检查 | 示例用户乙 | 40 | 310.50 |
| 3 | 示例-报表生成 | 示例用户甲 | 20 | 130.00 |

> 运行时长接口未返回单位时，报告会保留 API 原始值，不擅自转换为小时或分钟。

### 案例 3：查看每日运行趋势

用户请求：

```text
统计最近 7 天每天的运行时长，并指出峰值日期
```

智能体会调用 `get_daily_runtime`，排除基线点后计算周期数据：

| 日期 | 当日运行时长 | 较前一日变化 |
|---|---:|---:|
| 2026-01-05 | 130.00 | +13.0% |
| 2026-01-06 | 155.00 | +19.2% |
| 2026-01-07 | 130.00 | -16.1% |

示例结论：1 月 6 日为周期峰值，最后一天较峰值回落 16.1%。

### 案例 4：排查单次执行失败

用户请求：

```text
查看执行记录 demo-inst-002 在 DEMO-BOT-B 上的异常详情
```

智能体会调用 `get_exception_details`：

| 任务 | 状态 | 开始时间 | 结束时间 | 错误说明 |
|---|---|---|---|---|
| demo-job-001 | 完成 | 09:10:01 | 09:10:06 | - |
| demo-job-002 | 异常 | 09:10:06 | 09:10:20 | 示例数据库连接超时 |

推荐处理：检查数据库网络可达性和连接池状态，为短暂连接失败增加有限次数重试。

### 案例 5：生成 HTML 汇报

用户请求：

```text
将最近 7 天异常数据整理成可以嵌入 HTML 编辑器的汇报
```

智能体查询数据后，可以按照 [`report-examples.html`](skills/yingdao-operations-analysis/references/report-examples.html) 的布局生成单文件 HTML。页面使用内嵌 CSS，不依赖外部脚本或样式资源。

## CLI 使用

不使用 MCP 时，可以直接调用 CLI。

以下联网命令使用项目根目录的 `.env`；目录搜索等离线命令无需加载环境文件。

查询异常执行记录：

```powershell
node --env-file=.env src/ops-cli.mjs execution-records '{"page":1,"size":10,"statusList":["error"]}'
```

查询任务详情：

```powershell
node --env-file=.env src/ops-cli.mjs exception-details '{"sceneInstUuid":"instance-id","robotClientUuid":"robot-id","page":1,"size":10}'
```

查询应用统计：

```powershell
node --env-file=.env src/ops-cli.mjs app-statistics '{"page":1,"size":100,"startStatisticDate":"2026-01-01","endStatisticDate":"2026-01-07","sortBy":"3"}'
```

查询运行汇总：

```powershell
node --env-file=.env src/ops-cli.mjs runtime-total '{"startStatisticDate":"2026-01-01","endStatisticDate":"2026-01-07"}'
```

查询每日运行时长：

```powershell
node --env-file=.env src/ops-cli.mjs daily-runtime '{"days":7}'
```

通过 MCP 调用完整异常聚合：

```powershell
$json = @{ startDate='2026-01-01'; endDate='2026-01-07'; top=20 } | ConvertTo-Json -Compress
$base64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($json))
node scripts/call-mcp.mjs analyze_recent_errors "base64:$base64"
```

## 汇报模板

Skill 内置六类报告模板：

- 执行记录汇报
- 执行任务详情汇报
- 应用运行统计汇报
- 运行总汇
- 每日运行趋势汇报
- 应用运行异常汇报

相关文件：

| 文件 | 用途 |
|---|---|
| [`report-templates.md`](skills/yingdao-operations-analysis/references/report-templates.md) | Markdown 模板及字段占位符 |
| [`report-examples.md`](skills/yingdao-operations-analysis/references/report-examples.md) | 完全虚构的 Markdown 示例 |
| [`report-examples.html`](skills/yingdao-operations-analysis/references/report-examples.html) | 可嵌入 HTML 编辑器的单文件示例 |

示例文件不包含真实应用、机器人、账号或运行数据。

## 项目结构

```text
yingdao-ops-mcp/
|-- src/
|   |-- yingdao-auth.mjs       # 登录、密码加密和 Token 管理
|   |-- yingdao-api.mjs        # 影刀 API 客户端
|   |-- yingdao-analysis.mjs   # 异常聚合分析
|   |-- console-catalog.mjs    # 目录检索、读写属性与参数绑定
|   |-- console-operations.json # 请求定义与公开脚本来源
|   |-- console-observations.json # 脱敏的单项抓包验证记录
|   |-- scrub-secrets.mjs      # MCP 与 CLI 敏感字段过滤
|   |-- mcp-server.mjs         # MCP Server 与工具注册
|   |-- auth-cli.mjs           # 登录验证 CLI
|   `-- ops-cli.mjs            # 目录检索与后台操作 CLI
|-- scripts/
|   |-- call-mcp.mjs           # 通用 MCP 工具调用
|   |-- verify-mcp.mjs         # MCP 握手与查询验证
|   |-- import-capture-env.mjs # 从登录请求生成本地环境变量
|   |-- capture-console-assets.ps1 # 获取公开前端脚本
|   |-- extract-console-operations.mjs # 离线 AST 提取
|   |-- render-console-catalog.mjs # 生成完整接口文档
|   `-- report-*.mjs           # 独立统计脚本
|-- docs/                     # 接口目录与抓包记录
|-- skills/
|   `-- yingdao-operations-analysis/
|       |-- SKILL.md
|       |-- agents/openai.yaml
|       `-- references/        # 报告模板和虚构示例
|-- test/                      # Node.js 自动化测试
|-- templates/                 # 项目级报告模板
|-- .env.example
|-- package.json
`-- README.md
```

## API 对应关系

| 能力 | 请求方式 | 路径 |
|---|---|---|
| 临时请求凭据 | GET | `/api/noauth/requestCredential/get` |
| 登录认证 | POST | `/oauth/token/v2` |
| 常规任务列表 | POST | `/api/dispatch/v2/schedule/list` |
| 调度架构检查 | GET | `/api/console-service/feature-gray?featureKey=dispatch_arch5` |
| 立即执行任务 | POST | `/api/dispatch/v2/schedule/manual/start?scheduleUuid=<uuid>` |
| 执行记录 | POST | `/api/dispatch/v3/scene/inst/page` |
| 任务详情 | GET | `/api/dispatch/v2/scene/inst/job/list` |
| 应用统计 | POST | `/api/console/statistic/data/appList` |
| 运行汇总 | POST | `/api/console/statistic/data/appListTotal` |
| 每日运行时长 | POST | `/api/console/statistic/data/tenant/days` |

POST 请求会自动获取临时 `X-Credential`。登录成功后，Token 仅在进程内缓存，不会由 MCP 工具返回。

## 测试

```powershell
npm test
```

测试覆盖：

- RSA 密码加密与登录响应解析
- Token 获取和包装响应兼容
- POST 请求临时凭据
- 常规任务查询、立即执行请求、架构检查、业务错误与不确定结果处理
- 前端 AST 提取、目录搜索与参数绑定、读写隔离、路径编码、特殊序列化与敏感字段过滤
- 执行记录和任务详情请求参数
- 应用统计与运行时长接口
- 按任务 `startTime` 的异常聚合
- MCP 工具注册、调用和错误处理
- 中文路径下实际启动 stdio MCP，并完成目录查询

## 安全

- `.env` 已加入 `.gitignore`
- 不要提交 HAR、Cookie、Token、账号或密码
- 不要在 Issue、日志或截图中公开认证请求头
- MCP 和 CLI 会递归过滤 Token、密码、认证头、Cookie、常见 Secret/API Key 等字段
- 前端提取产物会移除请求表达式中内嵌的认证字面值；公开脚本原文件不随项目提交
- 截图、云日志和录屏地址视为敏感运维数据，仅按需展示
- 建议使用最低权限的专用账号

上传 GitHub 前建议执行：

```powershell
git status --short
git ls-files .env
rg -n "Bearer |access_token|YINGDAO_PASSWORD=" --glob "!package-lock.json"
```

`git ls-files .env` 应无输出。敏感信息扫描出现结果时，应逐项确认并移除真实凭据。

## 已知限制

- 影刀控制台接口并非公开稳定 API，平台升级后可能需要调整字段或路径
- `runTime` 相关响应未提供明确单位，工具会保留 API 原始数值
- 每日运行时长接口通常返回一个基线点，周期合计必须排除该点
- 异常分析需要逐个请求任务详情，大范围查询可能耗时较长
- 详情请求失败时，报告会显示失败数量，结果可能存在少量遗漏
- 新安装或更新 MCP、Skill 后通常需要重启客户端
- 立即执行尚未对真实业务任务实跑；已完成发送前请求捕获及本地模拟测试
- 统一接口调用保留前端参数契约，不能代替服务端完整 Schema；未知必填字段和特殊认证上下文仍需继续捕获
- 当前固定目录对应上述采集版本；后台升级后需重新提取并核对 operationId、参数和读写属性

## License

发布前请根据实际使用场景补充合适的开源许可证，例如 MIT、Apache-2.0 或内部专用许可证。
