# 常规调度任务接口捕获记录

- 日期：2026-11-27（Asia/Shanghai）
- 来源：用户已登录的 `https://console.yingdao.com/task/routine-task-plans`
- 前端静态资源版本：`online/597`
- 不保存账号、Cookie、Token、X-Credential 或真实任务 UUID。

## 已验证的请求契约

### 列表与名称搜索

实际网络请求为 `POST https://api.yingdao.com/api/dispatch/v2/schedule/list`。

默认请求体：`{"page":1,"size":10}`。

任务名称搜索请求体：`{"page":1,"size":10,"key":"<任务名称>"}`。

两种请求均返回 HTTP 200，业务 `code: 200, success: true`，`data` 为数组，`page` 包含 `total`、`size`、`page`、`pages`、`offset`、`order`。任务包含 `uuid`、`name`、`type`、`enabled`、`robots`、`robotClientShowName`、`userGrantList`、`nextExecuteTime` 等字段。

### 调度架构

页面请求 `GET /api/console-service/feature-gray?featureKey=dispatch_arch5`，当前租户返回 `code: 200, success: true, data: false`。

前端 `manualStart` 根据该架构选择 legacy 或 arch5 分支。仅当前 legacy 分支已验证；客户端对非 false 或失败的架构结果拒绝启动，避免猜测新架构接口。

### 立即执行

安装临时 XMLHttpRequest/fetch 拦截器，在请求发送前阻断 `/schedule/manual/start`，再点击列表的“立即执行”。捕获到：

```text
POST https://api.yingdao.com/api/dispatch/v2/schedule/manual/start?scheduleUuid=<任务 UUID>
body: null
blocked before network send: true
```

前端源码也显示 `manualStart({scheduleUuid: record.uuid})`，legacy 分支使用 POST + params；页面通过 `response.code === 200` 显示提交提示。

捕获后已移除临时拦截器。没有发送启动请求，因此没有真实启动响应样本。客户端对响应业务码与 `success` 校验，HTTP 200 但业务失败会抛错；响应丢失会标记结果不确定，不自动重试。

## 验证范围

- 用户授权新建空测试任务，但页面校验要求至少一个应用及机器人，空任务无法保存；已关闭该表单，没有创建任务。
- 用户随后选择先完成封装与本地测试，暂不实跑。
- 列表与名称搜索：真实网络抓包验证。
- 立即执行：发送前拦截捕获，未提交到服务器。
- 本地自动测试：验证请求方式、UUID 查询参数、无请求体、临时凭据、架构保护、MCP 工具标记、业务失败和不重复提交。
