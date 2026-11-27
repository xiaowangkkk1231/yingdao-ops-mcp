# 影刀后台接口目录

采集日期：2026-11-27。当前记录 79 个公开 JavaScript 资源、681 个请求定义、570 个方法/路径组合；678 个定义已接入统一调用器。相同接口因参数结构不同，可能对应多个 operationId。

这是当前账号后台所加载版本的前端契约目录，不代表影刀服务端的所有接口，也不代表每个请求已在生产环境实测。未调用业务写入接口，保留了此前暂不实跑的约束。

## 使用方式

1. 使用 `get_console_catalog_summary` 查看覆盖范围。
2. 使用 `search_console_operations` 按中文模块、函数名或 API 路径搜索。
3. 使用 `describe_console_operation` 查看 pathParams、query、body、固定值、来源表达式及单独的抓包证据。
4. 查询使用 `query_console_operation`；写入使用 `execute_console_operation`。CLI 对应 `console-summary`、`console-search`、`console-describe`、`console-query`、`console-execute`。

目录检索和详情无需认证。网络调用沿用项目的账号登录或环境变量认证；不要复制浏览器 Token 到源码或文档。

API 客户端示例（已构造并认证的 `client`）：

```js
await client.callConsoleOperation({ operationId: "post_dispatch_v2_schedule_list_c23a8c2179", body: { page: 1, size: 10 } }, { access: "read" });
```

接口详情中的 `expression` 是前端原始表达式，只供核对参数，不执行这些代码，也不是完整服务端 Schema。调用器固定方法和路径，编码动态路径参数，校验固定值；不允许通过 read 工具执行标记 write 的操作。无法确认副作用的接口保守放入 write。

`encoding: multipart` 的 body 形如 `{fields: {业务字段: "值"}, files: [{fieldName: "file", fileName: "sample.xlsx", contentType: "application/octet-stream", base64: "文件字节的Base64"}]}`。不读取任意本地路径。文件导入接口的字段名以详情和页面请求为准。带返回签名 URL 的文件传输是多步流程，目录中的获取上传地址不等于已上传文件。

Umi、Axios 和 OpenAPI 客户端的查询参数分别按其前端方式序列化。表单、JSON 和已识别的 multipart 均支持；二进制响应返回 Base64 和内容类型。分页接口只请求指定页，不自动遍历。

写操作不会自动重试。HTTP/网络失败可能发生在服务端已受理之后，应先回查资源或执行记录。调度 v2/v5 写操作会检查当前租户的 dispatch_arch5 是否匹配。接口封装授权不等于运行、删除、发通知或付费的业务授权。

## 模块覆盖

| 模块 | 请求定义数 |
|---|---:|
| API密钥与开放接口 | 19 |
| API连接器 | 59 |
| MCP管理 | 23 |
| 其他后台模块 | 49 |
| 工作队列 | 16 |
| 应用管理 | 35 |
| 数据统计 | 8 |
| 智能办公助理 | 27 |
| 知识库 | 9 |
| 认证与公共配置 | 5 |
| 调度与机器人 | 111 |
| 账号与组织 | 117 |
| 费用与积分 | 89 |
| 资产管理 | 8 |
| 通知与告警 | 13 |
| 高级任务计划 | 54 |
| 高级设置与公共配置 | 39 |

## 来源版本

- https://winrobot-pub-a-cos.yingdao.com/static/xybot-front-console/online/597/assets/index-C4QZkx_m.js
- https://winrobot-pub-a-cos.yingdao.com/static/xybot-front-micro-account/dev/254/assets/index-d55fepl8.js
- https://winrobot-pub-a-cos.yingdao.com/static/xybot-front-chatbot/dev/194/assets/index-B81xlV_E.js
- https://winrobot-pub-a-oss.yingdao.com/static/xybot-front-flow/dev/793/umi.js
- https://winrobot-pub-a-cos.yingdao.com/static/xybot-front-micro-ipaas/dev/393/assets/index-Nhd_lQnD.js
- https://winrobot-pub-a-oss.yingdao.com/static/xybot-front-micro-queue/dev/188/assets/index-BUFPp0fk.js

每个文件的 SHA-256、来源 URL 和请求字符偏移均保存在 `src/console-operations.json`。公开前端原文件仅放在工作目录的 `outputs/yingdao-console-20261127`，不随代码提交。重新提取方式：

```powershell
# 使用 scripts/capture-console-assets.ps1，按本节各入口下载到各自目录；主目录保存主控制台 manifest.json，独立模块保存到其子目录。
node scripts/extract-console-operations.mjs <资源根目录> src/console-operations.json
node scripts/render-console-catalog.mjs
npm test
```

## 验证证据

`src/console-observations.json` 单独记录真实列表查询、工作队列查询、菜单和调度架构请求，以及发送前拦截的启动请求；不保存账号、Token、Cookie 或业务记录。其余请求的依据是前端静态代码。上传控件使用前端 Upload 的默认 POST 与 FormData 行为；账号 Excel、调度 Excel 和应用导入依据其调用与 Content-Type 特殊处理封装。

## 需补充捕获的定义

| operationId | 路径 | 原因 |
|---|---|---|
| `get_tool_ipaas_auth_definition_list_b07cb617a4` | `/api/tool/ipaas/auth/definition/list` | custom-headers-require-review |
| `get_tool_ipaas_auth_getAuthRecordById_54307cfefc` | `/api/tool/ipaas/auth/getAuthRecordById` | custom-headers-require-review |
| `post__oauth_token_v2_fedfc1fea0` | `/oauth/token/v2` | custom-headers-require-review |

认证专用接口仍由 `YingdaoAuthClient` 处理，不能把前端公开的 Basic 字符串作为普通后台请求凭据保存。动态产品标识、特殊授权头等上下文没有确认时，统一调用器会拒绝发送。

## 全部请求定义

| operationId | 模块 | 方法 | 路径 | 入口 | 状态 |
|---|---|---|---|---|---|
| `delete_tool_queue_v1_console_queues_path1__9df49c8886` | 工作队列 | DELETE | `/api/tool/queue/v1/console/queues/{path1}` | write | 已封装，静态验证 |
| `delete_tool_queue_v1_console_queues_path1_queueitems_74bd78a5f1` | 工作队列 | DELETE | `/api/tool/queue/v1/console/queues/{path1}/queueitems` | write | 已封装，静态验证 |
| `delete_v1_notify_biz_inst_path1__bf16b7c031` | 通知与告警 | DELETE | `/api/v1/notify/biz/inst/{path1}` | write | 已封装，静态验证 |
| `delete_v2_sys_clientVersion_path1__678cd1363a` | 高级设置与公共配置 | DELETE | `/api/v2/sys/clientVersion/{path1}` | write | 已封装，静态验证 |
| `get__oauth_check_token_d470aab3cc` | 认证与公共配置 | GET | `/oauth/check_token` | read | 已封装，静态验证 |
| `get_app_mcp_grant_list_02a943cf8f` | MCP管理 | GET | `/api/app/mcp/grant/list` | read | 已封装，静态验证 |
| `get_app_mcp_tools_details_9f67f95050` | MCP管理 | GET | `/api/app/mcp/tools/details` | read | 已封装，静态验证 |
| `get_app_mcp_tools_pageList_9e06ba144d` | MCP管理 | GET | `/api/app/mcp/tools/pageList` | read | 已封装，静态验证 |
| `get_chatbot_agent_guide_5d4106bdac` | 智能办公助理 | GET | `/api/chatbot/agent/guide` | write | 已封装，静态验证 |
| `get_chatbot_manager_info_path1__ac07746ed0` | 智能办公助理 | GET | `/api/chatbot/manager/info/{path1}` | write | 已封装，静态验证 |
| `get_chatbot_manager_page_18588b7c31` | 智能办公助理 | GET | `/api/chatbot/manager/page` | read | 已封装，静态验证 |
| `get_chatbot_manager_page_24645a3a69` | 智能办公助理 | GET | `/api/chatbot/manager/page` | read | 已封装，静态验证 |
| `get_chatbot_manager_prompt_753644facd` | 智能办公助理 | GET | `/api/chatbot/manager/prompt` | write | 已封装，静态验证 |
| `get_chatbot_tool_queryToolCustomSetting_ab06a11fad` | 智能办公助理 | GET | `/api/chatbot/tool/queryToolCustomSetting` | write | 已封装，静态验证 |
| `get_chatbot_tool_queryTools_995a7baa45` | 智能办公助理 | GET | `/api/chatbot/tool/queryTools` | read | 已封装，静态验证 |
| `get_chatbot_tool_queryTools_cc0605c39c` | 智能办公助理 | GET | `/api/chatbot/tool/queryTools` | read | 已封装，静态验证 |
| `get_console_app_appDetail_2ef763b860` | 应用管理 | GET | `/api/console/app/appDetail` | write | 已封装，静态验证 |
| `get_console_app_appDetail_5a1f9b3816` | 应用管理 | GET | `/api/console/app/appDetail` | write | 已封装，静态验证 |
| `get_console_app_approval_appToApproveCount_bbf36a9528` | 应用管理 | GET | `/api/console/app/approval/appToApproveCount` | write | 已封装，静态验证 |
| `get_console_app_appSimpleList_3750cfc24c` | 应用管理 | GET | `/api/console/app/appSimpleList` | read | 已封装，静态验证 |
| `get_console_app_appSimpleList_51b3ab65bf` | 应用管理 | GET | `/api/console/app/appSimpleList` | read | 已封装，静态验证 |
| `get_console_app_appSimpleList_81b0d4ca2e` | 应用管理 | GET | `/api/console/app/appSimpleList` | read | 已封装，静态验证 |
| `get_console_app_batchUpdate_list_8410b4497d` | 应用管理 | GET | `/api/console/app/batchUpdate/list` | write | 已封装，静态验证 |
| `get_console_app_deploy_listGrayConfig_239b3c41c3` | 应用管理 | GET | `/api/console/app/deploy/listGrayConfig` | read | 已封装，静态验证 |
| `get_console_app_detail_e544d16b38` | 应用管理 | GET | `/api/console/app/detail` | read | 已封装，静态验证 |
| `get_console_app_summaryData_4e4c10aa89` | 应用管理 | GET | `/api/console/app/summaryData` | read | 已封装，静态验证 |
| `get_console_service_account_approval_list_c580413c86` | 账号与组织 | GET | `/api/console-service/account/approval/list` | read | 已封装，静态验证 |
| `get_console_service_account_approval_queryAutoAudit_9e6c5f411d` | 账号与组织 | GET | `/api/console-service/account/approval/queryAutoAudit` | read | 已封装，静态验证 |
| `get_console_service_account_quota_info_81341caa38` | 账号与组织 | GET | `/api/console-service/account/quota/info` | read | 已封装，静态验证 |
| `get_console_service_account_tenant_detail_5099ac8d1c` | 账号与组织 | GET | `/api/console-service/account/tenant/detail` | read | 已封装，静态验证 |
| `get_console_service_account_user_detail_441fadb504` | 账号与组织 | GET | `/api/console-service/account/user/detail` | read | 已封装，静态验证 |
| `get_console_service_account_user_import_status_df9d0835a2` | 账号与组织 | GET | `/api/console-service/account/user/import/status` | write | 已封装，静态验证 |
| `get_console_service_account_user_list_80d6462ce7` | 账号与组织 | GET | `/api/console-service/account/user/list` | read | 已封装，静态验证 |
| `get_console_service_account_user_needAssetTransfer_1e5a47f0ba` | 账号与组织 | GET | `/api/console-service/account/user/needAssetTransfer` | write | 已封装，静态验证 |
| `get_console_service_account_user_simple_list_020dcaa580` | 账号与组织 | GET | `/api/console-service/account/user/simple-list` | read | 已封装，静态验证 |
| `get_console_service_account_user_simple_list_24b07524f2` | 账号与组织 | GET | `/api/console-service/account/user/simple-list` | read | 已封装，静态验证 |
| `get_console_service_enterprise_profile_detail_4919e70c44` | 账号与组织 | GET | `/api/console-service/enterprise/profile/detail` | read | 已封装，静态验证 |
| `get_console_service_menu_576610bbea` | 其他后台模块 | GET | `/api/console-service/menu?type={path1}` | read | 已封装，静态验证 |
| `get_console_service_menu_8059108502` | 其他后台模块 | GET | `/api/console-service/menu` | read | 已封装，静态验证 |
| `get_console_service_noauth_account_invite_enterprise_833203a52a` | 账号与组织 | GET | `/api/console-service/noauth/account/invite/enterprise` | write | 已封装，静态验证 |
| `get_console_statistic_data_userDetail_40f79db2a7` | 数据统计 | GET | `/api/console/statistic/data/userDetail` | read | 已封装，静态验证 |
| `get_console_user_relation_listDeveloperByOwner_e72ce7724c` | 账号与组织 | GET | `/api/console/user/relation/listDeveloperByOwner` | read | 已封装，静态验证 |
| `get_console_user_relation_listRelationByUserName_d06b6cfabf` | 账号与组织 | GET | `/api/console/user/relation/listRelationByUserName` | read | 已封装，静态验证 |
| `get_console_version_queryLatestReleaseFlowParam_3506c27537` | 其他后台模块 | GET | `/api/console/version/queryLatestReleaseFlowParam` | write | 已封装，静态验证 |
| `get_console_version_queryLatestReleaseFlowParam_d6a78f0011` | 其他后台模块 | GET | `/api/console/version/queryLatestReleaseFlowParam` | write | 已封装，静态验证 |
| `get_console_version_queryLatestReleaseFlowParam_f7b2e5ed8e` | 其他后台模块 | GET | `/api/console/version/queryLatestReleaseFlowParam` | write | 已封装，静态验证 |
| `get_dispatch_ops_cloud_log_download_url_0c85aa3076` | 调度与机器人 | GET | `/api/dispatch/ops/cloud/log/download/url` | write | 已封装，静态验证 |
| `get_dispatch_ops_cloud_log_logTypeEnum_2dcdc54cc2` | 调度与机器人 | GET | `/api/dispatch/ops/cloud/log/logTypeEnum` | write | 已封装，静态验证 |
| `get_dispatch_ops_cloud_log_useCloudLogQuery_d7c70f7f26` | 调度与机器人 | GET | `/api/dispatch/ops/cloud/log/useCloudLogQuery` | write | 已封装，静态验证 |
| `get_dispatch_ops_cloud_screen_downloadUrl_323803c7f7` | 调度与机器人 | GET | `/api/dispatch/ops/cloud/screen/downloadUrl` | read | 已封装，静态验证 |
| `get_dispatch_v2_client_group_detail_81777f80c2` | 调度与机器人 | GET | `/api/dispatch/v2/client/group/detail` | read | 已封装，静态验证 |
| `get_dispatch_v2_client_group_detail_948762ed53` | 调度与机器人 | GET | `/api/dispatch/v2/client/group/detail` | read | 已封装，静态验证 |
| `get_dispatch_v2_client_group_detail_b64b02dd3f` | 调度与机器人 | GET | `/api/dispatch/v2/client/group/detail` | read | 已封装，静态验证 |
| `get_dispatch_v2_client_group_list_3c80235c61` | 调度与机器人 | GET | `/api/dispatch/v2/client/group/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_client_group_list_442e71e75c` | 调度与机器人 | GET | `/api/dispatch/v2/client/group/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_client_group_list_7aef31bfd4` | 调度与机器人 | GET | `/api/dispatch/v2/client/group/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_client_list_510ff469ee` | 调度与机器人 | GET | `/api/dispatch/v2/client/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_client_list_7d7c137c19` | 调度与机器人 | GET | `/api/dispatch/v2/client/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_client_list_bf83958c77` | 调度与机器人 | GET | `/api/dispatch/v2/client/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_client_queryNameList_47793fc524` | 调度与机器人 | GET | `/api/dispatch/v2/client/queryNameList` | read | 已封装，静态验证 |
| `get_dispatch_v2_client_queryNameList_7283fea436` | 调度与机器人 | GET | `/api/dispatch/v2/client/queryNameList` | read | 已封装，静态验证 |
| `get_dispatch_v2_client_statusCount_3483cc6a0d` | 调度与机器人 | GET | `/api/dispatch/v2/client/statusCount` | read | 已封装，静态验证 |
| `get_dispatch_v2_exportApply_queryDownloadUrl_4178fac3b6` | 调度与机器人 | GET | `/api/dispatch/v2/exportApply/queryDownloadUrl` | read | 已封装，静态验证 |
| `get_dispatch_v2_exportApply_queryDownloadUrl_a0fa356666` | 调度与机器人 | GET | `/api/dispatch/v2/exportApply/queryDownloadUrl` | read | 已封装，静态验证 |
| `get_dispatch_v2_monitor_queryDayData_391d370321` | 调度与机器人 | GET | `/api/dispatch/v2/monitor/queryDayData` | read | 已封装，静态验证 |
| `get_dispatch_v2_monitor_queryDayData_d83c7619fe` | 调度与机器人 | GET | `/api/dispatch/v2/monitor/queryDayData` | read | 已封装，静态验证 |
| `get_dispatch_v2_scene_inst_client_process_detail_55ce3be7dc` | 调度与机器人 | GET | `/api/dispatch/v2/scene/inst/client/process/detail` | read | 已封装，静态验证 |
| `get_dispatch_v2_scene_inst_client_process_detail_892e82b767` | 调度与机器人 | GET | `/api/dispatch/v2/scene/inst/client/process/detail` | read | 已封装，静态验证 |
| `get_dispatch_v2_scene_inst_job_detail_a0b12a5129` | 调度与机器人 | GET | `/api/dispatch/v2/scene/inst/job/detail` | read | 已封装，静态验证 |
| `get_dispatch_v2_scene_inst_job_list_34e2188ce3` | 调度与机器人 | GET | `/api/dispatch/v2/scene/inst/job/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_scene_inst_job_setting_query_d604023fa8` | 调度与机器人 | GET | `/api/dispatch/v2/scene/inst/job/setting/query` | write | 已封装，静态验证 |
| `get_dispatch_v2_scene_inst_list_7b894c6914` | 调度与机器人 | GET | `/api/dispatch/v2/scene/inst/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_scene_inst_list_7bc7fa606c` | 调度与机器人 | GET | `/api/dispatch/v2/scene/inst/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_sceneInst_api_job_list_55e46c3b8c` | 调度与机器人 | GET | `/api/dispatch/v2/sceneInst/api/job/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_sceneInst_api_job_list_cfccc8c507` | 调度与机器人 | GET | `/api/dispatch/v2/sceneInst/api/job/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_schedule_client_list_5783a9f622` | 调度与机器人 | GET | `/api/dispatch/v2/schedule/client/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_schedule_client_list_f92e44e087` | 调度与机器人 | GET | `/api/dispatch/v2/schedule/client/list` | read | 已封装，静态验证 |
| `get_dispatch_v2_schedule_detail_217711ddb4` | 调度与机器人 | GET | `/api/dispatch/v2/schedule/detail` | read | 已封装，静态验证 |
| `get_dispatch_v2_schedule_detail_61e7cdd6a1` | 调度与机器人 | GET | `/api/dispatch/v2/schedule/detail` | read | 已封装，静态验证 |
| `get_dispatch_v2_schedule_list_summary_63955621e4` | 调度与机器人 | GET | `/api/dispatch/v2/schedule/list/summary` | read | 已封装，静态验证 |
| `get_dispatch_v2_schedule_list_summary_763a7cfb12` | 调度与机器人 | GET | `/api/dispatch/v2/schedule/list/summary` | read | 已封装，静态验证 |
| `get_dispatch_v3_monitor_queryTopData_4e2f31b462` | 调度与机器人 | GET | `/api/dispatch/v3/monitor/queryTopData` | read | 已封装，静态验证 |
| `get_dispatch_v3_monitor_queryTopData_9fef1a86df` | 调度与机器人 | GET | `/api/dispatch/v3/monitor/queryTopData` | read | 已封装，静态验证 |
| `get_dispatch_v3_monitor_refreshMonitorDW_1f12943a64` | 调度与机器人 | GET | `/api/dispatch/v3/monitor/refreshMonitorDW` | write | 已封装，静态验证 |
| `get_dispatch_v3_scene_inst_error_top_ee24752386` | 调度与机器人 | GET | `/api/dispatch/v3/scene/inst/error/top` | write | 已封装，静态验证 |
| `get_dispatch_v3_scene_inst_merged_list_f696fbb06d` | 调度与机器人 | GET | `/api/dispatch/v3/scene/inst/merged/list` | read | 已封装，静态验证 |
| `get_dispatch_v3_scene_inst_merged_list_f8c3e2ed72` | 调度与机器人 | GET | `/api/dispatch/v3/scene/inst/merged/list` | read | 已封装，静态验证 |
| `get_dispatch_v3_scene_inst_process_client_list_547ab1c78d` | 调度与机器人 | GET | `/api/dispatch/v3/scene/inst/process/client/list` | read | 已封装，静态验证 |
| `get_dispatch_v3_scene_inst_process_detail_63681e022d` | 调度与机器人 | GET | `/api/dispatch/v3/scene/inst/process/detail` | read | 已封装，静态验证 |
| `get_dispatch_v5_inst_query_error_top_7f9ea5219b` | 调度与机器人 | GET | `/api/dispatch/v5/inst/query/error/top` | write | 已封装，静态验证 |
| `get_dispatch_v5_inst_query_process_client_list_36cae61f1b` | 调度与机器人 | GET | `/api/dispatch/v5/inst/query/process/client/list` | read | 已封装，静态验证 |
| `get_dispatch_v5_inst_query_process_detail_33d3e7146c` | 调度与机器人 | GET | `/api/dispatch/v5/inst/query/process/detail` | read | 已封装，静态验证 |
| `get_dispatch_v5_job_query_instance_robot_page_272bbe34d5` | 调度与机器人 | GET | `/api/dispatch/v5/job/query/instance/robot/page` | read | 已封装，静态验证 |
| `get_dispatch_v5_job_query_setting_31041f8bc4` | 调度与机器人 | GET | `/api/dispatch/v5/job/query/setting` | write | 已封装，静态验证 |
| `get_dispatch_v5_monitor_refresh_4c5df90e06` | 调度与机器人 | GET | `/api/dispatch/v5/monitor/refresh` | write | 已封装，静态验证 |
| `get_dispatch_v5_monitor_top_2477062554` | 调度与机器人 | GET | `/api/dispatch/v5/monitor/top` | write | 已封装，静态验证 |
| `get_dispatch_v5_monitor_top_3fb8b94e57` | 调度与机器人 | GET | `/api/dispatch/v5/monitor/top` | write | 已封装，静态验证 |
| `get_dispatch_v5_monitor_total_595aeeabf8` | 调度与机器人 | GET | `/api/dispatch/v5/monitor/total` | write | 已封装，静态验证 |
| `get_dispatch_v5_ops_cloud_log_download_url_2196ca5e8d` | 调度与机器人 | GET | `/api/dispatch/v5/ops/cloud/log/download/url` | write | 已封装，静态验证 |
| `get_dispatch_v5_ops_cloud_log_useCloudLogQuery_52a6bb8977` | 调度与机器人 | GET | `/api/dispatch/v5/ops/cloud/log/useCloudLogQuery` | write | 已封装，静态验证 |
| `get_dispatch_v5_ops_cloud_screen_downloadUrl_3cf370d2d4` | 调度与机器人 | GET | `/api/dispatch/v5/ops/cloud/screen/downloadUrl` | read | 已封装，静态验证 |
| `get_flow_v1_connector_getDefinition_70e5a23b9a` | 高级任务计划 | GET | `/api/flow/v1/connector/getDefinition` | read | 已封装，静态验证 |
| `get_flow_v1_connector_getDefinition_bb16c26cac` | 高级任务计划 | GET | `/api/flow/v1/connector/getDefinition` | read | 已封装，静态验证 |
| `get_flow_v1_flows_getFlowRunDetail_54578cfc70` | 高级任务计划 | GET | `/api/flow/v1/flows/getFlowRunDetail?runId={path1}` | write | 已封装，静态验证 |
| `get_flow_v1_flows_names_3ed6966cb5` | 高级任务计划 | GET | `/api/flow/v1/flows/names` | write | 已封装，静态验证 |
| `get_flow_v1_rpaSpec_rpaAppParamQuery_ef0a700e3e` | 高级任务计划 | GET | `/api/flow/v1/rpaSpec/rpaAppParamQuery` | write | 已封装，静态验证 |
| `get_flow_v1_rpaSpec_rpaLogQuery_e5d438ae19` | 高级任务计划 | GET | `/api/flow/v1/rpaSpec/rpaLogQuery` | write | 已封装，静态验证 |
| `get_gpt_v1_knowledge_queryDocPage_0012ffd26d` | 知识库 | GET | `/api/gpt/v1/knowledge/queryDocPage` | read | 已封装，静态验证 |
| `get_gpt_v1_knowledge_queryKnowledge_660a6c785e` | 知识库 | GET | `/api/gpt/v1/knowledge/queryKnowledge` | read | 已封装，静态验证 |
| `get_noauth_flow_v1_forms_file_uploadUrl_dcebc3d892` | 高级任务计划 | GET | `/api/noauth/flow/v1/forms/file/uploadUrl` | write | 已封装，静态验证 |
| `get_noauth_mfa_bindMfa_17fefd7f5e` | 认证与公共配置 | GET | `/api/noauth/mfa/bindMfa` | write | 已封装，静态验证 |
| `get_noauth_mfa_genBindUrl_2c411c4047` | 认证与公共配置 | GET | `/api/noauth/mfa/genBindUrl` | write | 已封装，静态验证 |
| `get_noauth_requestCredential_get_cb509a1b5b` | 认证与公共配置 | GET | `/api/noauth/requestCredential/get` | read | 已封装，静态验证 |
| `get_noauth_v1_ep_config_queryOem_0bdfa654da` | 高级设置与公共配置 | GET | `/api/noauth/v1/ep/config/queryOem` | read | 已封装，静态验证 |
| `get_noauth_v1_sys_server_private_sv_4978601afa` | 高级设置与公共配置 | GET | `/api/noauth/v1/sys/server/private/sv` | write | 已封装，静态验证 |
| `get_noauth_v1_sys_spm_record_log_024560a91c` | 高级设置与公共配置 | GET | `/api/noauth/v1/sys/spm/record/log` | write | 已封装，静态验证 |
| `get_noauth_v1_sys_tag_list_0faeb84605` | 高级设置与公共配置 | GET | `/api/noauth/v1/sys/tag/list` | read | 已封装，静态验证 |
| `get_non_existent_endpoint_af5b9fdb25` | 其他后台模块 | GET | `/api/non-existent-endpoint` | write | 已封装，静态验证 |
| `get_openapi_v2_admin_thirdParty_callDetailList_00b3187780` | API密钥与开放接口 | GET | `/api/openapi/v2/admin/thirdParty/callDetailList` | write | 已封装，静态验证 |
| `get_openapi_v2_admin_thirdParty_codeList_88c52824cd` | API密钥与开放接口 | GET | `/api/openapi/v2/admin/thirdParty/codeList` | write | 已封装，静态验证 |
| `get_openapi_v2_admin_thirdParty_exportCallDetailList_e1e187e219` | API密钥与开放接口 | GET | `/api/openapi/v2/admin/thirdParty/exportCallDetailList` | write | 已封装，静态验证 |
| `get_openapi_v2_admin_thirdParty_interfaceCallDetailList_bc47c29810` | API密钥与开放接口 | GET | `/api/openapi/v2/admin/thirdParty/interfaceCallDetailList` | write | 已封装，静态验证 |
| `get_openapi_v2_admin_thirdParty_interfaceList_9f932b3fe2` | API密钥与开放接口 | GET | `/api/openapi/v2/admin/thirdParty/interfaceList` | write | 已封装，静态验证 |
| `get_openapi_v2_interfaceGroup_query_ec884efc82` | API密钥与开放接口 | GET | `/api/openapi/v2/interfaceGroup/query` | read | 已封装，静态验证 |
| `get_openapi_v2_interfaceGroup_queryByInterfaceGroupCode_a1f9ce48e4` | API密钥与开放接口 | GET | `/api/openapi/v2/interfaceGroup/queryByInterfaceGroupCode` | read | 已封装，静态验证 |
| `get_openapi_v2_thirdParty_callStatistics_302b6fe8c1` | API密钥与开放接口 | GET | `/api/openapi/v2/thirdParty/callStatistics` | write | 已封装，静态验证 |
| `get_rd_guacamole_create_tunnel_valid_b108f2d7de` | 其他后台模块 | GET | `/api/rd/guacamole/create/tunnel/valid` | write | 已封装，静态验证 |
| `get_rd_guacamole_create_tunnel_valid_cc475aec38` | 其他后台模块 | GET | `/api/rd/guacamole/create/tunnel/valid` | write | 已封装，静态验证 |
| `get_rd_guacamole_remote_desktop_support_14c0b4b771` | 其他后台模块 | GET | `/api/rd/guacamole/remote/desktop/support` | write | 已封装，静态验证 |
| `get_rd_guacamole_remote_desktop_support_32db94d236` | 其他后台模块 | GET | `/api/rd/guacamole/remote/desktop/support` | write | 已封装，静态验证 |
| `get_rd_guacamole_ws_domain_7f52548f2a` | 其他后台模块 | GET | `/api/rd/guacamole/ws/domain` | write | 已封装，静态验证 |
| `get_saas_boot_entitlement_client_license_page_bfbb83bcac` | 费用与积分 | GET | `/api/saas-boot/entitlement/client/license/page` | read | 已封装，静态验证 |
| `get_saas_boot_entitlement_manger_list_2d13e41277` | 费用与积分 | GET | `/api/saas-boot/entitlement/manger/list` | read | 已封装，静态验证 |
| `get_saas_boot_entitlement_manger_purchase_show_14cf8380e2` | 费用与积分 | GET | `/api/saas-boot/entitlement/manger/purchase/show` | write | 已封装，静态验证 |
| `get_saas_boot_entitlement_manger_source_95c60c8730` | 费用与积分 | GET | `/api/saas-boot/entitlement/manger/source` | read | 已封装，静态验证 |
| `get_saas_boot_v1_console_checkGray_7d83ae336d` | 其他后台模块 | GET | `/api/saas-boot/v1/console/checkGray` | read | 已封装，静态验证 |
| `get_saas_boot_v1_console_menu_55b9129975` | 其他后台模块 | GET | `/api/saas-boot/v1/console/menu` | read | 已封装，静态验证 |
| `get_saas_boot_v1_console_tenant_detail_db3c3b11a9` | 账号与组织 | GET | `/api/saas-boot/v1/console/tenant/detail` | read | 已封装，静态验证 |
| `get_saas_boot_v1_console_tenant_list_5e61e1c3e6` | 账号与组织 | GET | `/api/saas-boot/v1/console/tenant/list` | read | 已封装，静态验证 |
| `get_saas_boot_v1_console_tenant_myProduct_175306f267` | 账号与组织 | GET | `/api/saas-boot/v1/console/tenant/myProduct` | write | 已封装，静态验证 |
| `get_saas_boot_v1_console_tenant_quotaList_984a44f6c7` | 账号与组织 | GET | `/api/saas-boot/v1/console/tenant/quotaList` | write | 已封装，静态验证 |
| `get_saas_boot_v1_console_user_availableQuotaList_f2b2595fde` | 账号与组织 | GET | `/api/saas-boot/v1/console/user/availableQuotaList` | read | 已封装，静态验证 |
| `get_saas_boot_v1_console_user_detail_1ad7b3d45f` | 账号与组织 | GET | `/api/saas-boot/v1/console/user/detail` | read | 已封装，静态验证 |
| `get_saas_boot_v1_console_user_eAdminList_a96281f779` | 账号与组织 | GET | `/api/saas-boot/v1/console/user/eAdminList` | write | 已封装，静态验证 |
| `get_saas_boot_v1_console_user_eUserList_923f987371` | 账号与组织 | GET | `/api/saas-boot/v1/console/user/eUserList` | write | 已封装，静态验证 |
| `get_saas_boot_v1_console_user_quotaAnalysis_c257dae6df` | 账号与组织 | GET | `/api/saas-boot/v1/console/user/quotaAnalysis` | read | 已封装，静态验证 |
| `get_tool_ipaas_auth_definition_list_b07cb617a4` | API连接器 | GET | `/api/tool/ipaas/auth/definition/list` | read | 等待捕获 |
| `get_tool_ipaas_auth_getAuthRecordById_54307cfefc` | API连接器 | GET | `/api/tool/ipaas/auth/getAuthRecordById` | read | 等待捕获 |
| `get_tool_ipaas_auth_getAuthRecordById_6eeaeb4c36` | API连接器 | GET | `/api/tool/ipaas/auth/getAuthRecordById?authId={path1}` | read | 已封装，静态验证 |
| `get_tool_ipaas_connector_config_e1d9a51524` | API连接器 | GET | `/api/tool/ipaas/connector/config` | write | 已封装，静态验证 |
| `get_tool_ipaas_connector_manager_auth_models_584616a261` | API连接器 | GET | `/api/tool/ipaas/connector/manager/auth/models` | write | 已封装，静态验证 |
| `get_tool_ipaas_connector_manager_info_af2ca3ad18` | API连接器 | GET | `/api/tool/ipaas/connector/manager/info` | read | 已封装，静态验证 |
| `get_tool_ipaas_connector_manager_page_0e77683fcb` | API连接器 | GET | `/api/tool/ipaas/connector/manager/page` | read | 已封装，静态验证 |
| `get_tool_ipaas_connector_manager_version_page_5f1ed315a1` | API连接器 | GET | `/api/tool/ipaas/connector/manager/version/page` | read | 已封装，静态验证 |
| `get_tool_ipaas_connector_systemIconList_e9d93305d3` | API连接器 | GET | `/api/tool/ipaas/connector/systemIconList` | write | 已封装，静态验证 |
| `get_tool_ipaas_richInfo_9048c64ecf` | API连接器 | GET | `/api/tool/ipaas/richInfo` | read | 已封装，静态验证 |
| `get_tool_queue_v1_console_queue_queueitems_import_3e43dd07b1` | 工作队列 | GET | `/api/tool/queue/v1/console/queue/queueitems/import` | write | 已封装，静态验证 |
| `get_tool_queue_v1_console_queues_8d103b0da3` | 工作队列 | GET | `/api/tool/queue/v1/console/queues` | read | 已封装，静态验证 |
| `get_tool_queue_v1_console_queues_path1__35bd224a63` | 工作队列 | GET | `/api/tool/queue/v1/console/queues/{path1}` | read | 已封装，静态验证 |
| `get_tool_queue_v1_console_queues_path1_export_d5e3dae197` | 工作队列 | GET | `/api/tool/queue/v1/console/queues/{path1}/export` | write | 已封装，静态验证 |
| `get_tool_queue_v1_console_queues_path1_queueitems_0136021516` | 工作队列 | GET | `/api/tool/queue/v1/console/queues/{path1}/queueitems` | read | 已封装，静态验证 |
| `get_tool_queue_v1_console_queues_path1_statistics_64a36d27ab` | 工作队列 | GET | `/api/tool/queue/v1/console/queues/{path1}/statistics` | read | 已封装，静态验证 |
| `get_tool_queue_v1_console_status_baf7e7a72a` | 工作队列 | GET | `/api/tool/queue/v1/console/status` | read | 已封装，静态验证 |
| `get_useracl_v1_config_detail_e0c09064d7` | 其他后台模块 | GET | `/api/useracl/v1/config/detail` | read | 已封装，静态验证 |
| `get_useracl_v1_config_list_03e6a2fa50` | 其他后台模块 | GET | `/api/useracl/v1/config/list` | read | 已封装，静态验证 |
| `get_v1_alarm_config_queryList_7e359b4ab3` | 通知与告警 | GET | `/api/v1/alarm/config/queryList` | read | 已封装，静态验证 |
| `get_v1_alarm_config_queryList_a08f059bcc` | 通知与告警 | GET | `/api/v1/alarm/config/queryList` | read | 已封装，静态验证 |
| `get_v1_asset_delete_5dfd0722f8` | 资产管理 | GET | `/api/v1/asset/delete` | write | 已封装，静态验证 |
| `get_v1_asset_page_b4bb913a0d` | 资产管理 | GET | `/api/v1/asset/page` | write | 已封装，静态验证 |
| `get_v1_assetTemplate_delete_6ad9f094df` | 其他后台模块 | GET | `/api/v1/assetTemplate/delete` | write | 已封装，静态验证 |
| `get_v1_assetTemplate_list_e84d847fdb` | 其他后台模块 | GET | `/api/v1/assetTemplate/list` | read | 已封装，静态验证 |
| `get_v1_enterprise_approval_queryApprovalList_3150992890` | 账号与组织 | GET | `/api/v1/enterprise/approval/queryApprovalList` | read | 已封装，静态验证 |
| `get_v1_enterprise_client_version_queryLatestVersion_48ef107268` | 账号与组织 | GET | `/api/v1/enterprise/client/version/queryLatestVersion` | read | 已封装，静态验证 |
| `get_v1_enterprise_client_version_queryRunVersion_82aaf672a4` | 账号与组织 | GET | `/api/v1/enterprise/client/version/queryRunVersion` | write | 已封装，静态验证 |
| `get_v1_enterprise_dashboard_enterprise_day_user_accumulate_5ee0b318ac` | 账号与组织 | GET | `/api/v1/enterprise/dashboard/enterprise/day/user/accumulate` | write | 已封装，静态验证 |
| `get_v1_enterprise_dashboard_enterprise_day_user_aggr_c0e64d40f5` | 账号与组织 | GET | `/api/v1/enterprise/dashboard/enterprise/day/user/aggr` | write | 已封装，静态验证 |
| `get_v1_enterprise_dashboard_enterprise_robot_accumulate_top_06348b66ad` | 账号与组织 | GET | `/api/v1/enterprise/dashboard/enterprise/robot/accumulate/top` | write | 已封装，静态验证 |
| `get_v1_enterprise_dashboard_enterprise_summary_data_2dca999410` | 账号与组织 | GET | `/api/v1/enterprise/dashboard/enterprise/summary/data` | write | 已封装，静态验证 |
| `get_v1_enterprise_invite_getInviteLink_120b51b150` | 账号与组织 | GET | `/api/v1/enterprise/invite/getInviteLink` | write | 已封装，静态验证 |
| `get_v1_enterprise_invite_getInviteLink_6d6099a416` | 账号与组织 | GET | `/api/v1/enterprise/invite/getInviteLink` | write | 已封装，静态验证 |
| `get_v1_enterprise_invite_resetInviteLink_76b166611b` | 账号与组织 | GET | `/api/v1/enterprise/invite/resetInviteLink` | write | 已封装，静态验证 |
| `get_v1_enterprise_invite_resetInviteLink_b907dbc383` | 账号与组织 | GET | `/api/v1/enterprise/invite/resetInviteLink` | write | 已封装，静态验证 |
| `get_v1_enterprise_order_queryOrderPayoff_8097d36ab8` | 账号与组织 | GET | `/api/v1/enterprise/order/queryOrderPayoff` | write | 已封装，静态验证 |
| `get_v1_enterprise_order_queryOrderPayoff_a7610e49f1` | 账号与组织 | GET | `/api/v1/enterprise/order/queryOrderPayoff` | write | 已封装，静态验证 |
| `get_v1_enterprise_package_version_queryUpdateMode_7028e4c6d3` | 费用与积分 | GET | `/api/v1/enterprise/package/version/queryUpdateMode` | write | 已封装，静态验证 |
| `get_v1_enterprise_package_version_queryVersion_a44d2c0760` | 费用与积分 | GET | `/api/v1/enterprise/package/version/queryVersion` | read | 已封装，静态验证 |
| `get_v1_enterprise_queryEnterprise_596723f77e` | 账号与组织 | GET | `/api/v1/enterprise/queryEnterprise` | read | 已封装，静态验证 |
| `get_v1_enterprise_queryEnterprise_statistics_0e54be4736` | 账号与组织 | GET | `/api/v1/enterprise/queryEnterprise/statistics` | read | 已封装，静态验证 |
| `get_v1_enterprise_trade_enquiry_2dd4db6cbf` | 费用与积分 | GET | `/api/v1/enterprise/trade/enquiry` | write | 已封装，静态验证 |
| `get_v1_enterprise_user_client_version_clientVersionList_382dbf67b6` | 账号与组织 | GET | `/api/v1/enterprise/user/client/version/clientVersionList` | write | 已封装，静态验证 |
| `get_v1_enterprise_user_client_version_page_091e50e447` | 账号与组织 | GET | `/api/v1/enterprise/user/client/version/page` | read | 已封装，静态验证 |
| `get_v1_enterpriseRobot_queryNameList_7d4326e4c8` | 其他后台模块 | GET | `/api/v1/enterpriseRobot/queryNameList` | read | 已封装，静态验证 |
| `get_v1_enterpriseRobot_queryNameList_9ca1d7ccda` | 其他后台模块 | GET | `/api/v1/enterpriseRobot/queryNameList` | read | 已封装，静态验证 |
| `get_v1_enterpriseRobot_robot_day_use_line_d340ec53ce` | 应用管理 | GET | `/api/v1/enterpriseRobot/robot/day/use/line` | write | 已封装，静态验证 |
| `get_v1_enterpriseRobot_robot_realtime_use_top_4d79029e3c` | 应用管理 | GET | `/api/v1/enterpriseRobot/robot/realtime/use/top` | write | 已封装，静态验证 |
| `get_v1_enterpriseUser_createOrQueryMigrateCode_beadcad995` | 账号与组织 | GET | `/api/v1/enterpriseUser/createOrQueryMigrateCode` | write | 已封装，静态验证 |
| `get_v1_enterpriseUser_needTranslateAssests_31e182454e` | 账号与组织 | GET | `/api/v1/enterpriseUser/needTranslateAssests` | write | 已封装，静态验证 |
| `get_v1_enterpriseUser_queryAvailableEnterpriseLicense_52d9934d27` | 账号与组织 | GET | `/api/v1/enterpriseUser/queryAvailableEnterpriseLicense` | read | 已封装，静态验证 |
| `get_v1_enterpriseUser_queryCreateUserStatus_4287d66cb3` | 账号与组织 | GET | `/api/v1/enterpriseUser/queryCreateUserStatus` | write | 已封装，静态验证 |
| `get_v1_enterpriseUser_resetUserMfa_103d2256e8` | 账号与组织 | GET | `/api/v1/enterpriseUser/resetUserMfa` | write | 已封装，静态验证 |
| `get_v1_enterpriseUser_tenant_user_list_0dc5878ff9` | 账号与组织 | GET | `/api/v1/enterpriseUser/tenant-user/list` | read | 已封装，静态验证 |
| `get_v1_enterpriseUser_user_detail_1a29173faf` | 账号与组织 | GET | `/api/v1/enterpriseUser/user/detail` | read | 已封装，静态验证 |
| `get_v1_enterpriseUser_user_list_6cbf5fc2fe` | 账号与组织 | GET | `/api/v1/enterpriseUser/user/list` | read | 已封装，静态验证 |
| `get_v1_enterpriseUser_user_list_ae84102258` | 账号与组织 | GET | `/api/v1/enterpriseUser/user/list` | read | 已封装，静态验证 |
| `get_v1_enterpriseUser_user_summary_data_debf7b53ea` | 账号与组织 | GET | `/api/v1/enterpriseUser/user/summary/data` | write | 已封装，静态验证 |
| `get_v1_ep_config_queryExternalOrgBindAppKeySecret_436e991211` | 高级设置与公共配置 | GET | `/api/v1/ep/config/queryExternalOrgBindAppKeySecret` | write | 已封装，静态验证 |
| `get_v1_ldap_query_a6879cd687` | 其他后台模块 | GET | `/api/v1/ldap/query` | read | 已封装，静态验证 |
| `get_v1_license_licenseGrantSummary_list_99b8f86e7d` | 费用与积分 | GET | `/api/v1/license/licenseGrantSummary/list` | read | 已封装，静态验证 |
| `get_v1_license_queryUnexpiredLicense_02df223bb7` | 费用与积分 | GET | `/api/v1/license/queryUnexpiredLicense` | read | 已封装，静态验证 |
| `get_v1_notify_biz_inst_list_1e406174fc` | 通知与告警 | GET | `/api/v1/notify/biz/inst/list` | read | 已封装，静态验证 |
| `get_v1_notify_biz_rule_list_3aa00e26c3` | 通知与告警 | GET | `/api/v1/notify/biz/rule/list` | read | 已封装，静态验证 |
| `get_v1_oapi_auth_list_703d4744b1` | API密钥与开放接口 | GET | `/api/v1/oapi/auth/list` | read | 已封装，静态验证 |
| `get_v1_oapi_auth_list_e4c7d85fe5` | API密钥与开放接口 | GET | `/api/v1/oapi/auth/list` | read | 已封装，静态验证 |
| `get_v1_oapi_auth_queryNameList_6097c67f7f` | API密钥与开放接口 | GET | `/api/v1/oapi/auth/queryNameList` | read | 已封装，静态验证 |
| `get_v1_oapi_auth_queryNameList_cbcd4c0733` | API密钥与开放接口 | GET | `/api/v1/oapi/auth/queryNameList` | read | 已封装，静态验证 |
| `get_v1_organization_bind_queryAppKeySecret_d15d659a0a` | 其他后台模块 | GET | `/api/v1/organization/bind/queryAppKeySecret` | write | 已封装，静态验证 |
| `get_v1_organization_platform_query_45f0051cc0` | 其他后台模块 | GET | `/api/v1/organization/platform/query` | read | 已封装，静态验证 |
| `get_v1_organization_query_f3a38ce441` | 其他后台模块 | GET | `/api/v1/organization/query` | read | 已封装，静态验证 |
| `get_v1_organization_tenant_list_16a1fa807d` | 账号与组织 | GET | `/api/v1/organization/tenant/list` | read | 已封装，静态验证 |
| `get_v1_privateCloudCustomerEnvironment_query_27343682f0` | 高级设置与公共配置 | GET | `/api/v1/privateCloudCustomerEnvironment/query` | read | 已封装，静态验证 |
| `get_v1_robot_version_approval_exportApproveList_4c0de1c0df` | 应用管理 | GET | `/api/v1/robot/version/approval/exportApproveList` | write | 已封装，静态验证 |
| `get_v1_robot_version_approval_list_1d6a85f914` | 应用管理 | GET | `/api/v1/robot/version/approval/list` | read | 已封装，静态验证 |
| `get_v1_sys_client_clientConfig_8e524030ab` | 高级设置与公共配置 | GET | `/api/v1/sys/client/clientConfig` | write | 已封装，静态验证 |
| `get_v1_sys_client_clientConfig_f53c8cac7d` | 高级设置与公共配置 | GET | `/api/v1/sys/client/clientConfig` | write | 已封装，静态验证 |
| `get_v1_sys_clientConfig_getPypiHostList_533dec6566` | 高级设置与公共配置 | GET | `/api/v1/sys/clientConfig/getPypiHostList` | read | 已封装，静态验证 |
| `get_v1_sys_company_third_list_aa865f7cb6` | 高级设置与公共配置 | GET | `/api/v1/sys/company/third/list` | read | 已封装，静态验证 |
| `get_v1_sys_console_operateAudit_findUserOperateEventTypes_4f302c224b` | 高级设置与公共配置 | GET | `/api/v1/sys/console/operateAudit/findUserOperateEventTypes` | read | 已封装，静态验证 |
| `get_v1_sys_console_operateAudit_findUserOperateModules_8564f02109` | 高级设置与公共配置 | GET | `/api/v1/sys/console/operateAudit/findUserOperateModules` | read | 已封装，静态验证 |
| `get_v1_sys_download_client_a13ac4bdfa` | 高级设置与公共配置 | GET | `/api/v1/sys/download/client` | write | 已封装，静态验证 |
| `get_v1_sys_exportApply_queryDownloadUrl_6653b16157` | 高级设置与公共配置 | GET | `/api/v1/sys/exportApply/queryDownloadUrl` | read | 已封装，静态验证 |
| `get_v1_sys_exportApply_queryDownloadUrl_fcab345f05` | 高级设置与公共配置 | GET | `/api/v1/sys/exportApply/queryDownloadUrl` | read | 已封装，静态验证 |
| `get_v1_sys_pypi_list_4c7a8279b7` | 高级设置与公共配置 | GET | `/api/v1/sys/pypi/list` | read | 已封装，静态验证 |
| `get_v1_sys_resource_struct_tree_975204d5af` | 高级设置与公共配置 | GET | `/api/v1/sys/resource/struct/tree` | read | 已封装，静态验证 |
| `get_v1_trade_goods_queryOnSale_7fc2f1542a` | 费用与积分 | GET | `/api/v1/trade/goods/queryOnSale` | read | 已封装，静态验证 |
| `get_v1_trade_invoice_detail_624408ffe1` | 费用与积分 | GET | `/api/v1/trade/invoice/detail` | read | 已封装，静态验证 |
| `get_v1_trade_order_detail_548dbf87fc` | 费用与积分 | GET | `/api/v1/trade/order/detail` | read | 已封装，静态验证 |
| `get_v1_trade_settlement_aggSettlementBySettlementGroup_2b795ad9bb` | 费用与积分 | GET | `/api/v1/trade/settlement/aggSettlementBySettlementGroup` | write | 已封装，静态验证 |
| `get_v1_trade_settlement_findChargeBySettlementGroup_479deb4487` | 费用与积分 | GET | `/api/v1/trade/settlement/findChargeBySettlementGroup` | read | 已封装，静态验证 |
| `get_v1_trade_wallet_balance_query_52043f9c29` | 费用与积分 | GET | `/api/v1/trade/wallet/balance/query` | read | 已封装，静态验证 |
| `get_v1_trade_wallet_fee_detail_7149a240cd` | 费用与积分 | GET | `/api/v1/trade/wallet/fee/detail` | read | 已封装，静态验证 |
| `get_v1_trade_wallet_tenant_queryByRole_f2d3a07597` | 费用与积分 | GET | `/api/v1/trade/wallet/tenant/queryByRole` | read | 已封装，静态验证 |
| `get_v1_trader_order_export_extraLicense_0bd411e213` | 费用与积分 | GET | `/api/v1/trader/order/export/extraLicense` | write | 已封装，静态验证 |
| `get_v1_trader_order_list_6f05d7c37d` | 费用与积分 | GET | `/api/v1/trader/order/list` | read | 已封装，静态验证 |
| `get_v1_trader_sale_queryOnSale_0effa22fee` | 费用与积分 | GET | `/api/v1/trader/sale/queryOnSale` | read | 已封装，静态验证 |
| `get_v1_trader_wallet_list_27880668a8` | 费用与积分 | GET | `/api/v1/trader/wallet/list` | read | 已封装，静态验证 |
| `get_v1_trader_wallet_list_b08b0432de` | 费用与积分 | GET | `/api/v1/trader/wallet/list` | read | 已封装，静态验证 |
| `get_v1_trader_wallet_query_45cc237517` | 费用与积分 | GET | `/api/v1/trader/wallet/query` | read | 已封装，静态验证 |
| `get_v1_trader_wallet_query_d7257cb449` | 费用与积分 | GET | `/api/v1/trader/wallet/query` | read | 已封装，静态验证 |
| `get_v1_trader_wallet_queryUserByWalletUuid_6ad6d9d724` | 费用与积分 | GET | `/api/v1/trader/wallet/queryUserByWalletUuid` | read | 已封装，静态验证 |
| `get_v1_trader_wallet_queryUserNotBindWallet_07b92fc6f0` | 费用与积分 | GET | `/api/v1/trader/wallet/queryUserNotBindWallet` | write | 已封装，静态验证 |
| `get_v1_trader_wallet_queryUserNotBindWallet_ea41d72fb4` | 费用与积分 | GET | `/api/v1/trader/wallet/queryUserNotBindWallet` | write | 已封装，静态验证 |
| `get_v1_trader_wallet_summary_33b704cc48` | 费用与积分 | GET | `/api/v1/trader/wallet/summary` | read | 已封装，静态验证 |
| `get_v1_user_info_rich_9725996d0d` | 账号与组织 | GET | `/api/v1/user/info/rich` | read | 已封装，静态验证 |
| `get_v1_user_license_grant_detail_920018aa93` | 费用与积分 | GET | `/api/v1/user/license/grant/detail` | read | 已封装，静态验证 |
| `get_v1_user_license_grant_list_65cfcb9cbd` | 费用与积分 | GET | `/api/v1/user/license/grant/list` | read | 已封装，静态验证 |
| `get_v1_user_login_getAccessTokenByJumpToken_90a60e05e0` | 账号与组织 | GET | `/api/v1/user/login/getAccessTokenByJumpToken?jumpToken={path1}` | read | 已封装，静态验证 |
| `get_v1_user_login_getAccessTokenByJumpToken_d811390f08` | 账号与组织 | GET | `/api/v1/user/login/getAccessTokenByJumpToken` | read | 已封装，静态验证 |
| `get_v1_user_tenant_queryConsoleConfig_e551a18bd8` | 账号与组织 | GET | `/api/v1/user/tenant/queryConsoleConfig` | read | 已封装，静态验证 |
| `get_v1_user_tenant_queryInvoiceConfig_b55d8a5110` | 账号与组织 | GET | `/api/v1/user/tenant/queryInvoiceConfig` | read | 已封装，静态验证 |
| `get_v2_asset_delete_36080cadf3` | 资产管理 | GET | `/api/v2/asset/delete` | write | 已封装，静态验证 |
| `get_v2_asset_info_4978e92e8b` | 资产管理 | GET | `/api/v2/asset/info` | write | 已封装，静态验证 |
| `get_v2_asset_page_46b3371ce1` | 资产管理 | GET | `/api/v2/asset/page` | write | 已封装，静态验证 |
| `get_v2_enterpriseUser_user_list_005c891a94` | 账号与组织 | GET | `/api/v2/enterpriseUser/user/list` | read | 已封装，静态验证 |
| `get_v2_sys_clientVersion_list_8d080d5d5c` | 高级设置与公共配置 | GET | `/api/v2/sys/clientVersion/list` | read | 已封装，静态验证 |
| `patch_tool_queue_v1_console_queueitems_path1__fbbefe2239` | 工作队列 | PATCH | `/api/tool/queue/v1/console/queueitems/{path1}` | write | 已封装，静态验证 |
| `post__gw_api_upload_file_5cd783e64e` | 其他后台模块 | POST | `/gw-api/upload/file` | write | 已封装，静态验证 |
| `post__oauth_token_v2_fedfc1fea0` | 认证与公共配置 | POST | `/oauth/token/v2` | write | 等待捕获 |
| `post_app_market_console_listOfficialMarket_bb2cf8dad0` | 应用管理 | POST | `/api/app/market/console/listOfficialMarket` | read | 已封装，静态验证 |
| `post_app_mcp_credential_changeStatus_0d7511cd2e` | MCP管理 | POST | `/api/app/mcp/credential/changeStatus` | write | 已封装，静态验证 |
| `post_app_mcp_credential_delete_9b30753989` | MCP管理 | POST | `/api/app/mcp/credential/delete` | write | 已封装，静态验证 |
| `post_app_mcp_credential_edit_b95a1cd746` | MCP管理 | POST | `/api/app/mcp/credential/edit` | write | 已封装，静态验证 |
| `post_app_mcp_credential_generate_0c40c942e3` | MCP管理 | POST | `/api/app/mcp/credential/generate` | write | 已封装，静态验证 |
| `post_app_mcp_credential_list_850fbf5538` | MCP管理 | POST | `/api/app/mcp/credential/list` | read | 已封装，静态验证 |
| `post_app_mcp_grant_remove_083e36ef45` | MCP管理 | POST | `/api/app/mcp/grant/remove` | write | 已封装，静态验证 |
| `post_app_mcp_grant_save_4749465d58` | MCP管理 | POST | `/api/app/mcp/grant/save` | write | 已封装，静态验证 |
| `post_app_mcp_grant_save_aae4f2fcd0` | MCP管理 | POST | `/api/app/mcp/grant/save` | write | 已封装，静态验证 |
| `post_app_mcp_info_add_f243868cc6` | MCP管理 | POST | `/api/app/mcp/info/add` | write | 已封装，静态验证 |
| `post_app_mcp_info_changeStatus_fcd8406f93` | MCP管理 | POST | `/api/app/mcp/info/changeStatus` | write | 已封装，静态验证 |
| `post_app_mcp_info_delete_8b120b98e3` | MCP管理 | POST | `/api/app/mcp/info/delete` | write | 已封装，静态验证 |
| `post_app_mcp_info_edit_05741e8086` | MCP管理 | POST | `/api/app/mcp/info/edit` | write | 已封装，静态验证 |
| `post_app_mcp_info_editRunNode_b75e6adc41` | MCP管理 | POST | `/api/app/mcp/info/editRunNode` | write | 已封装，静态验证 |
| `post_app_mcp_info_page_563846be0c` | MCP管理 | POST | `/api/app/mcp/info/page` | read | 已封装，静态验证 |
| `post_app_mcp_info_runNodeDetail_2832cc9f2b` | MCP管理 | POST | `/api/app/mcp/info/runNodeDetail` | write | 已封装，静态验证 |
| `post_app_mcp_tools_add_e5adbf1812` | MCP管理 | POST | `/api/app/mcp/tools/add` | write | 已封装，静态验证 |
| `post_app_mcp_tools_delete_e7357e8d0a` | MCP管理 | POST | `/api/app/mcp/tools/delete` | write | 已封装，静态验证 |
| `post_app_mcp_tools_edit_53751f2599` | MCP管理 | POST | `/api/app/mcp/tools/edit` | write | 已封装，静态验证 |
| `post_app_mcp_tools_mcpAppList_159b02b62e` | MCP管理 | POST | `/api/app/mcp/tools/mcpAppList` | write | 已封装，静态验证 |
| `post_app_mcp_tools_translate_92af952200` | MCP管理 | POST | `/api/app/mcp/tools/translate` | write | 已封装，静态验证 |
| `post_assistant_v1_sys_page_94455bccab` | 高级设置与公共配置 | POST | `/api/assistant/v1/sys/page` | read | 已封装，静态验证 |
| `post_chatbot_fileStorage_v2_uploadUrl_03cf06c821` | 智能办公助理 | POST | `/api/chatbot/fileStorage/v2/uploadUrl` | write | 已封装，静态验证 |
| `post_chatbot_manager_create_9cc2c0fced` | 智能办公助理 | POST | `/api/chatbot/manager/create` | write | 已封装，静态验证 |
| `post_chatbot_manager_delete_path1__be26004b7e` | 智能办公助理 | POST | `/api/chatbot/manager/delete/{path1}` | write | 已封装，静态验证 |
| `post_chatbot_manager_queryChatUsers_d806105017` | 智能办公助理 | POST | `/api/chatbot/manager/queryChatUsers` | read | 已封装，静态验证 |
| `post_chatbot_manager_runStatus_98cd71e71c` | 智能办公助理 | POST | `/api/chatbot/manager/runStatus` | write | 已封装，静态验证 |
| `post_chatbot_manager_runStatus_ed742cb322` | 智能办公助理 | POST | `/api/chatbot/manager/runStatus` | write | 已封装，静态验证 |
| `post_chatbot_manager_saveChatUsers_73975d0581` | 智能办公助理 | POST | `/api/chatbot/manager/saveChatUsers` | write | 已封装，静态验证 |
| `post_chatbot_manager_update_47b66db4c6` | 智能办公助理 | POST | `/api/chatbot/manager/update` | write | 已封装，静态验证 |
| `post_chatbot_tool_createTools_14d4a5821d` | 智能办公助理 | POST | `/api/chatbot/tool/createTools` | write | 已封装，静态验证 |
| `post_chatbot_tool_deleteTool_8d1c66b13f` | 智能办公助理 | POST | `/api/chatbot/tool/deleteTool` | write | 已封装，静态验证 |
| `post_chatbot_tool_saveToolCustomSetting_7515485f9f` | 智能办公助理 | POST | `/api/chatbot/tool/saveToolCustomSetting` | write | 已封装，静态验证 |
| `post_chatbot_v1_dialogue_client_batchDelete_4370dca211` | 智能办公助理 | POST | `/api/chatbot/v1/dialogue/client/batchDelete` | write | 已封装，静态验证 |
| `post_chatbot_v1_dialogue_client_delete_665f6af2a4` | 智能办公助理 | POST | `/api/chatbot/v1/dialogue/client/delete` | write | 已封装，静态验证 |
| `post_chatbot_v1_dialogue_client_theme_page_8930e99e5f` | 智能办公助理 | POST | `/api/chatbot/v1/dialogue/client/theme/page` | read | 已封装，静态验证 |
| `post_chatbot_v1_dialogue_client_theme_page_ceeb141877` | 智能办公助理 | POST | `/api/chatbot/v1/dialogue/client/theme/page` | read | 已封装，静态验证 |
| `post_chatbot_v1_dialogue_client_updateTheme_179f4cf5c3` | 智能办公助理 | POST | `/api/chatbot/v1/dialogue/client/updateTheme` | write | 已封装，静态验证 |
| `post_chatbot_v1_dialogue_console_page_34608386af` | 智能办公助理 | POST | `/api/chatbot/v1/dialogue/console/page` | read | 已封装，静态验证 |
| `post_chatbot_v1_dialogue_message_page_23f952e5d5` | 智能办公助理 | POST | `/api/chatbot/v1/dialogue/message/page` | read | 已封装，静态验证 |
| `post_chatbot_v1_dialogue_message_page_5f968285c2` | 智能办公助理 | POST | `/api/chatbot/v1/dialogue/message/page` | read | 已封装，静态验证 |
| `post_console_app_approval_appApproveList_e0c59b4643` | 应用管理 | POST | `/api/console/app/approval/appApproveList` | write | 已封装，静态验证 |
| `post_console_app_approval_auditAccept_15e6ae3980` | 应用管理 | POST | `/api/console/app/approval/auditAccept` | write | 已封装，静态验证 |
| `post_console_app_approval_publishAuditNix_965343ce19` | 应用管理 | POST | `/api/console/app/approval/publishAuditNix` | write | 已封装，静态验证 |
| `post_console_app_batchUpdate_saveTask_895ee11c27` | 应用管理 | POST | `/api/console/app/batchUpdate/saveTask` | write | 已封装，静态验证 |
| `post_console_app_batchUpdate_taskStatus_7108578e66` | 应用管理 | POST | `/api/console/app/batchUpdate/taskStatus` | write | 已封装，静态验证 |
| `post_console_app_console_delete_54a2e9eed2` | 应用管理 | POST | `/api/console/app/console/delete` | write | 已封装，静态验证 |
| `post_console_app_deploy_saveGrayConfig_4d76d714c5` | 应用管理 | POST | `/api/console/app/deploy/saveGrayConfig` | write | 已封装，静态验证 |
| `post_console_app_exportAppRunRecordData_ab9d39f74f` | 应用管理 | POST | `/api/console/app/exportAppRunRecordData` | write | 已封装，静态验证 |
| `post_console_app_importApp_621f456a89` | 应用管理 | POST | `/api/console/app/importApp` | write | 已封装，静态验证 |
| `post_console_app_list_81dacd1f25` | 应用管理 | POST | `/api/console/app/list` | read | 已封装，静态验证 |
| `post_console_app_list_d339e3e7f9` | 应用管理 | POST | `/api/console/app/list` | read | 已封装，静态验证 |
| `post_console_app_notifyServerRetry_9a4e57906a` | 应用管理 | POST | `/api/console/app/notifyServerRetry` | write | 已封装，静态验证 |
| `post_console_app_pageRunRecordData_5400617c8a` | 应用管理 | POST | `/api/console/app/pageRunRecordData` | write | 已封装，静态验证 |
| `post_console_app_queryAppRelationList_c56cc00b63` | 应用管理 | POST | `/api/console/app/queryAppRelationList` | read | 已封装，静态验证 |
| `post_console_app_queryAppUseRecordList_9390baa74c` | 应用管理 | POST | `/api/console/app/queryAppUseRecordList` | read | 已封装，静态验证 |
| `post_console_app_queryUserUseRecordList_e134046309` | 应用管理 | POST | `/api/console/app/queryUserUseRecordList` | read | 已封装，静态验证 |
| `post_console_service_account_approval_accept_9420c6f853` | 账号与组织 | POST | `/api/console-service/account/approval/accept` | write | 已封装，静态验证 |
| `post_console_service_account_approval_reject_0a11bdd1dd` | 账号与组织 | POST | `/api/console-service/account/approval/reject` | write | 已封装，静态验证 |
| `post_console_service_account_approval_wait_count_7cc6f22788` | 账号与组织 | POST | `/api/console-service/account/approval/wait-count` | write | 已封装，静态验证 |
| `post_console_service_account_approval_wait_count_b3f8067213` | 账号与组织 | POST | `/api/console-service/account/approval/wait-count` | write | 已封装，静态验证 |
| `post_console_service_account_user_add_352535bded` | 账号与组织 | POST | `/api/console-service/account/user/add` | write | 已封装，静态验证 |
| `post_console_service_account_user_delete_4347a74432` | 账号与组织 | POST | `/api/console-service/account/user/delete` | write | 已封装，静态验证 |
| `post_console_service_account_user_disable_7c355a9f6a` | 账号与组织 | POST | `/api/console-service/account/user/disable` | write | 已封装，静态验证 |
| `post_console_service_account_user_edit_4416052609` | 账号与组织 | POST | `/api/console-service/account/user/edit` | write | 已封装，静态验证 |
| `post_console_service_account_user_enable_3e986def9a` | 账号与组织 | POST | `/api/console-service/account/user/enable` | write | 已封装，静态验证 |
| `post_console_service_account_user_export_e2bbc72a2e` | 账号与组织 | POST | `/api/console-service/account/user/export` | write | 已封装，静态验证 |
| `post_console_service_account_user_import_efff3257dd` | 账号与组织 | POST | `/api/console-service/account/user/import` | write | 已封装，静态验证 |
| `post_console_service_account_user_resetPassword_e667462c25` | 账号与组织 | POST | `/api/console-service/account/user/resetPassword` | write | 已封装，静态验证 |
| `post_console_service_noauth_account_invite_basic_apply_cd08a5d9f0` | 账号与组织 | POST | `/api/console-service/noauth/account/invite/basic/apply` | write | 已封装，静态验证 |
| `post_console_service_noauth_account_invite_email_verifyCode_a0f3199175` | 账号与组织 | POST | `/api/console-service/noauth/account/invite/email/verifyCode` | write | 已封装，静态验证 |
| `post_console_service_noauth_account_invite_senior_apply_627b46ba4f` | 账号与组织 | POST | `/api/console-service/noauth/account/invite/senior/apply` | write | 已封装，静态验证 |
| `post_console_service_noauth_account_invite_sms_verifyCode_94a86bbefe` | 账号与组织 | POST | `/api/console-service/noauth/account/invite/sms/verifyCode` | write | 已封装，静态验证 |
| `post_console_statistic_data_app_days_download_274c093f34` | 数据统计 | POST | `/api/console/statistic/data/app/days/download` | read | 已封装，静态验证 |
| `post_console_statistic_data_app_Detail_e3835a8799` | 数据统计 | POST | `/api/console/statistic/data/app/Detail` | read | 已封装，静态验证 |
| `post_console_statistic_data_appList_6aae5ba813` | 数据统计 | POST | `/api/console/statistic/data/appList` | read | 已封装，静态验证 |
| `post_console_statistic_data_appListTotal_cfcc1743ce` | 数据统计 | POST | `/api/console/statistic/data/appListTotal` | read | 已封装，静态验证 |
| `post_console_statistic_data_tenant_days_d3250a1a02` | 数据统计 | POST | `/api/console/statistic/data/tenant/days` | read | 已封装，静态验证 |
| `post_console_statistic_data_tenant_total_869eb79a72` | 数据统计 | POST | `/api/console/statistic/data/tenant/total` | write | 已封装，静态验证 |
| `post_console_statistic_data_userList_e54641c2e3` | 数据统计 | POST | `/api/console/statistic/data/userList` | write | 已封装，静态验证 |
| `post_console_user_relation_addDeveloperRelation_a275e06238` | 账号与组织 | POST | `/api/console/user/relation/addDeveloperRelation` | write | 已封装，静态验证 |
| `post_console_user_relation_batchAddDeveloperRelation_0f4e9117b5` | 账号与组织 | POST | `/api/console/user/relation/batchAddDeveloperRelation` | write | 已封装，静态验证 |
| `post_console_user_relation_batchTranslateSpecifyAppOwner_6ef5f50211` | 账号与组织 | POST | `/api/console/user/relation/batchTranslateSpecifyAppOwner` | write | 已封装，静态验证 |
| `post_console_user_relation_delDeveloperRelation_04adc0f073` | 账号与组织 | POST | `/api/console/user/relation/delDeveloperRelation` | write | 已封装，静态验证 |
| `post_console_user_relation_translateSpecifyAppOwner_52f9d11abc` | 账号与组织 | POST | `/api/console/user/relation/translateSpecifyAppOwner` | write | 已封装，静态验证 |
| `post_dispatch_ops_cloud_log_get_reload_31e93c04b4` | 调度与机器人 | POST | `/api/dispatch/ops/cloud/log/get/reload` | write | 已封装，静态验证 |
| `post_dispatch_ops_cloud_log_get_reload_62ad594467` | 调度与机器人 | POST | `/api/dispatch/ops/cloud/log/get/reload` | write | 已封装，静态验证 |
| `post_dispatch_updateRemark_452cd3f0af` | 调度与机器人 | POST | `/api/dispatch/updateRemark` | write | 已封装，静态验证 |
| `post_dispatch_v2_client_batch_query_1da05fb82d` | 调度与机器人 | POST | `/api/dispatch/v2/client/batch/query` | read | 已封装，静态验证 |
| `post_dispatch_v2_client_batch_query_6eefdb3aee` | 调度与机器人 | POST | `/api/dispatch/v2/client/batch/query` | read | 已封装，静态验证 |
| `post_dispatch_v2_client_group_create_1340600c68` | 调度与机器人 | POST | `/api/dispatch/v2/client/group/create` | write | 已封装，静态验证 |
| `post_dispatch_v2_client_group_create_7a7e8f5059` | 调度与机器人 | POST | `/api/dispatch/v2/client/group/create` | write | 已封装，静态验证 |
| `post_dispatch_v2_client_group_delete_315a1a754a` | 调度与机器人 | POST | `/api/dispatch/v2/client/group/delete` | write | 已封装，静态验证 |
| `post_dispatch_v2_client_group_delete_9036145528` | 调度与机器人 | POST | `/api/dispatch/v2/client/group/delete` | write | 已封装，静态验证 |
| `post_dispatch_v2_client_group_update_5b879bd3ee` | 调度与机器人 | POST | `/api/dispatch/v2/client/group/update` | write | 已封装，静态验证 |
| `post_dispatch_v2_client_group_update_6af462d9c5` | 调度与机器人 | POST | `/api/dispatch/v2/client/group/update` | write | 已封装，静态验证 |
| `post_dispatch_v2_client_updateDescription_9654749f39` | 调度与机器人 | POST | `/api/dispatch/v2/client/updateDescription` | write | 已封装，静态验证 |
| `post_dispatch_v2_client_updateDescription_cbda30c712` | 调度与机器人 | POST | `/api/dispatch/v2/client/updateDescription` | write | 已封装，静态验证 |
| `post_dispatch_v2_scene_inst_job_batch_retry_fde3964583` | 调度与机器人 | POST | `/api/dispatch/v2/scene/inst/job/batch/retry` | write | 已封装，静态验证 |
| `post_dispatch_v2_scene_inst_job_batch_stop_18abf83601` | 调度与机器人 | POST | `/api/dispatch/v2/scene/inst/job/batch/stop` | write | 已封装，静态验证 |
| `post_dispatch_v2_scene_inst_job_client_stop_48fb659196` | 调度与机器人 | POST | `/api/dispatch/v2/scene/inst/job/client/stop` | write | 已封装，静态验证 |
| `post_dispatch_v2_scene_inst_job_error_retry_c85e2658b2` | 调度与机器人 | POST | `/api/dispatch/v2/scene/inst/job/error/retry` | write | 已封装，静态验证 |
| `post_dispatch_v2_scene_inst_job_export_66911c400f` | 调度与机器人 | POST | `/api/dispatch/v2/scene/inst/job/export` | write | 已封装，静态验证 |
| `post_dispatch_v2_scene_inst_job_routine_view_9ad50d6551` | 调度与机器人 | POST | `/api/dispatch/v2/scene/inst/job/routine/view` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_changeEnabledStatus_765dac0940` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/changeEnabledStatus` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_changeEnabledStatus_81385e3e0b` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/changeEnabledStatus` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_changeEnabledStatus_batch_929119f577` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/changeEnabledStatus/batch` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_changeEnabledStatus_batch_a4af604487` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/changeEnabledStatus/batch` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_create_multi_robot_schedule_0c7ea8a858` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/create/multi/robot/schedule` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_create_multi_robot_schedule_e681d579dd` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/create/multi/robot/schedule` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_cron_interface_preview_1a0baeff27` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/cron/interface/preview?size=5` | read | 已封装，静态验证 |
| `post_dispatch_v2_schedule_cron_interface_preview_4e0d87cb79` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/cron/interface/preview?size=5` | read | 已封装，静态验证 |
| `post_dispatch_v2_schedule_delete_37663ce8f2` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/delete` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_delete_b18e3d1593` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/delete` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_delete_batch_3e4c6404c2` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/delete/batch` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_delete_batch_6f7eb5895a` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/delete/batch` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_import_robot_excel_588a7c6f92` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/import/robot/excel` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_import_robot_excel_8719b39e6b` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/import/robot/excel` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_list_c23a8c2179` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/list` | read | 已封装，静态验证 |
| `post_dispatch_v2_schedule_list_d195e45277` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/list` | read | 已封装，静态验证 |
| `post_dispatch_v2_schedule_manual_start_f336ce4ee4` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/manual/start` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_update_multi_robot_schedule_1119ae5e52` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/update/multi/robot/schedule` | write | 已封装，静态验证 |
| `post_dispatch_v2_schedule_update_multi_robot_schedule_19b7e5c2b9` | 调度与机器人 | POST | `/api/dispatch/v2/schedule/update/multi/robot/schedule` | write | 已封装，静态验证 |
| `post_dispatch_v3_scene_inst_page_e6f496fa6d` | 调度与机器人 | POST | `/api/dispatch/v3/scene/inst/page` | read | 已封装，静态验证 |
| `post_dispatch_v3_scene_inst_stop_batch_efbc7dd82c` | 调度与机器人 | POST | `/api/dispatch/v3/scene/inst/stop/batch` | write | 已封装，静态验证 |
| `post_dispatch_v3_sceneInst_api_job_page_8f0500bce7` | 调度与机器人 | POST | `/api/dispatch/v3/sceneInst/api/job/page` | read | 已封装，静态验证 |
| `post_dispatch_v5_inst_action_stop_a124731fef` | 调度与机器人 | POST | `/api/dispatch/v5/inst/action/stop` | write | 已封装，静态验证 |
| `post_dispatch_v5_inst_action_updateRemark_f48f9a8874` | 调度与机器人 | POST | `/api/dispatch/v5/inst/action/updateRemark` | write | 已封装，静态验证 |
| `post_dispatch_v5_inst_query_page_d5f73e2aeb` | 调度与机器人 | POST | `/api/dispatch/v5/inst/query/page` | read | 已封装，静态验证 |
| `post_dispatch_v5_job_action_clientStop_2465c84628` | 调度与机器人 | POST | `/api/dispatch/v5/job/action/clientStop` | write | 已封装，静态验证 |
| `post_dispatch_v5_job_action_clientStopAll_43b9c9deba` | 调度与机器人 | POST | `/api/dispatch/v5/job/action/clientStopAll` | write | 已封装，静态验证 |
| `post_dispatch_v5_job_action_export_1fea5bf609` | 调度与机器人 | POST | `/api/dispatch/v5/job/action/export` | write | 已封装，静态验证 |
| `post_dispatch_v5_job_action_retry_132ade16ae` | 调度与机器人 | POST | `/api/dispatch/v5/job/action/retry` | write | 已封装，静态验证 |
| `post_dispatch_v5_job_action_retry_instance_8145ea84ac` | 调度与机器人 | POST | `/api/dispatch/v5/job/action/retry/instance` | write | 已封装，静态验证 |
| `post_dispatch_v5_job_action_retry_instance_robot_1e783c42ba` | 调度与机器人 | POST | `/api/dispatch/v5/job/action/retry/instance/robot` | write | 已封装，静态验证 |
| `post_dispatch_v5_job_action_stop_eb7cbbee96` | 调度与机器人 | POST | `/api/dispatch/v5/job/action/stop` | write | 已封装，静态验证 |
| `post_dispatch_v5_job_query_api_page_222ef6fd06` | 调度与机器人 | POST | `/api/dispatch/v5/job/query/api/page` | read | 已封装，静态验证 |
| `post_dispatch_v5_job_query_routine_page_bd5f3e8274` | 调度与机器人 | POST | `/api/dispatch/v5/job/query/routine/page` | read | 已封装，静态验证 |
| `post_dispatch_v5_ops_cloud_log_get_reload_6f6c2a6e6e` | 调度与机器人 | POST | `/api/dispatch/v5/ops/cloud/log/get/reload` | write | 已封装，静态验证 |
| `post_dispatch_v5_ops_cloud_log_get_reload_a66b473f15` | 调度与机器人 | POST | `/api/dispatch/v5/ops/cloud/log/get/reload` | write | 已封装，静态验证 |
| `post_dispatch_v5_schedule_manual_start_cb559a82ef` | 调度与机器人 | POST | `/api/dispatch/v5/schedule/manual/start` | write | 已封装，静态验证 |
| `post_flow_v1_cases_list_eb2732440d` | 高级任务计划 | POST | `/api/flow/v1/cases/list` | read | 已封装，静态验证 |
| `post_flow_v1_component_page_2e40a32c09` | 高级任务计划 | POST | `/api/flow/v1/component/page` | read | 已封装，静态验证 |
| `post_flow_v1_component_page_b254f4573d` | 高级任务计划 | POST | `/api/flow/v1/component/page` | read | 已封装，静态验证 |
| `post_flow_v1_connector_listConnector_208ac1102d` | 高级任务计划 | POST | `/api/flow/v1/connector/listConnector` | read | 已封装，静态验证 |
| `post_flow_v1_connector_listConnector_f4e53bee44` | 高级任务计划 | POST | `/api/flow/v1/connector/listConnector` | read | 已封装，静态验证 |
| `post_flow_v1_flows_add_be2afd7174` | 高级任务计划 | POST | `/api/flow/v1/flows/add` | write | 已封装，静态验证 |
| `post_flow_v1_flows_add_d20d367b32` | 高级任务计划 | POST | `/api/flow/v1/flows/add` | write | 已封装，静态验证 |
| `post_flow_v1_flows_copy_1e42a12902` | 高级任务计划 | POST | `/api/flow/v1/flows/copy` | write | 已封装，静态验证 |
| `post_flow_v1_flows_data_preview_d22e54238f` | 高级任务计划 | POST | `/api/flow/v1/flows/data/preview` | read | 已封装，静态验证 |
| `post_flow_v1_flows_data_preview_ffe0e7ab03` | 高级任务计划 | POST | `/api/flow/v1/flows/data/preview` | read | 已封装，静态验证 |
| `post_flow_v1_flows_data_subscribe_00526bce0f` | 高级任务计划 | POST | `/api/flow/v1/flows/data/subscribe` | write | 已封装，静态验证 |
| `post_flow_v1_flows_data_subscribe_54d1c1905c` | 高级任务计划 | POST | `/api/flow/v1/flows/data/subscribe` | write | 已封装，静态验证 |
| `post_flow_v1_flows_delete_994ccfb2bf` | 高级任务计划 | POST | `/api/flow/v1/flows/delete` | write | 已封装，静态验证 |
| `post_flow_v1_flows_disable_0fc141c132` | 高级任务计划 | POST | `/api/flow/v1/flows/disable` | write | 已封装，静态验证 |
| `post_flow_v1_flows_enable_0e471e11ea` | 高级任务计划 | POST | `/api/flow/v1/flows/enable` | write | 已封装，静态验证 |
| `post_flow_v1_flows_getFlowDetail_a883c7e512` | 高级任务计划 | POST | `/api/flow/v1/flows/getFlowDetail` | read | 已封装，静态验证 |
| `post_flow_v1_flows_getFlowDetail_db5cc7258b` | 高级任务计划 | POST | `/api/flow/v1/flows/getFlowDetail` | read | 已封装，静态验证 |
| `post_flow_v1_flows_getFlowDetailByRunId_1ac2034507` | 高级任务计划 | POST | `/api/flow/v1/flows/getFlowDetailByRunId` | write | 已封装，静态验证 |
| `post_flow_v1_flows_getFlowVersionInfo_b40810f4c3` | 高级任务计划 | POST | `/api/flow/v1/flows/getFlowVersionInfo` | read | 已封装，静态验证 |
| `post_flow_v1_flows_getWebhookUrl_40f2b29c1c` | 高级任务计划 | POST | `/api/flow/v1/flows/getWebhookUrl` | read | 已封装，静态验证 |
| `post_flow_v1_flows_interrupt_8895742bb5` | 高级任务计划 | POST | `/api/flow/v1/flows/interrupt` | write | 已封装，静态验证 |
| `post_flow_v1_flows_list_35a1294b25` | 高级任务计划 | POST | `/api/flow/v1/flows/list` | read | 已封装，静态验证 |
| `post_flow_v1_flows_manualRun_686de217ca` | 高级任务计划 | POST | `/api/flow/v1/flows/manualRun` | write | 已封装，静态验证 |
| `post_flow_v1_flows_nodeDebug_334a33b00e` | 高级任务计划 | POST | `/api/flow/v1/flows/nodeDebug` | write | 已封装，静态验证 |
| `post_flow_v1_flows_nodeDebug_async_33e01f47d4` | 高级任务计划 | POST | `/api/flow/v1/flows/nodeDebug/async` | write | 已封装，静态验证 |
| `post_flow_v1_flows_nodeDebug_async_7a60ceee9b` | 高级任务计划 | POST | `/api/flow/v1/flows/nodeDebug/async` | write | 已封装，静态验证 |
| `post_flow_v1_flows_nodeDebug_async_getResult_4d0b449d88` | 高级任务计划 | POST | `/api/flow/v1/flows/nodeDebug/async/getResult` | read | 已封装，静态验证 |
| `post_flow_v1_flows_nodeDebug_async_getResult_86261810ec` | 高级任务计划 | POST | `/api/flow/v1/flows/nodeDebug/async/getResult` | read | 已封装，静态验证 |
| `post_flow_v1_flows_nodeDebug_d00d32455c` | 高级任务计划 | POST | `/api/flow/v1/flows/nodeDebug` | write | 已封装，静态验证 |
| `post_flow_v1_flows_publish_f92c899d4a` | 高级任务计划 | POST | `/api/flow/v1/flows/publish` | write | 已封装，静态验证 |
| `post_flow_v1_flows_queryRunActionLog_a304d81c9b` | 高级任务计划 | POST | `/api/flow/v1/flows/queryRunActionLog` | write | 已封装，静态验证 |
| `post_flow_v1_flows_queryRunLog_6ee902f9f8` | 高级任务计划 | POST | `/api/flow/v1/flows/queryRunLog` | write | 已封装，静态验证 |
| `post_flow_v1_flows_retryFlow_5f9f75d448` | 高级任务计划 | POST | `/api/flow/v1/flows/retryFlow` | write | 已封装，静态验证 |
| `post_flow_v1_flows_retryNode_104c5b3a87` | 高级任务计划 | POST | `/api/flow/v1/flows/retryNode` | write | 已封装，静态验证 |
| `post_flow_v1_flows_save_a351f791bd` | 高级任务计划 | POST | `/api/flow/v1/flows/save` | write | 已封装，静态验证 |
| `post_flow_v1_flows_save_eab619b62d` | 高级任务计划 | POST | `/api/flow/v1/flows/save` | write | 已封装，静态验证 |
| `post_flow_v1_flows_updateName_3e5a4c5357` | 高级任务计划 | POST | `/api/flow/v1/flows/updateName` | write | 已封装，静态验证 |
| `post_flow_v1_flows_versionList_c4dda63b94` | 高级任务计划 | POST | `/api/flow/v1/flows/versionList` | write | 已封装，静态验证 |
| `post_flow_v1_rpaSpec_rpaLogQuery_c4c7727fdb` | 高级任务计划 | POST | `/api/flow/v1/rpaSpec/rpaLogQuery` | write | 已封装，静态验证 |
| `post_flow_v1_rpaSpec_rpaLogRequestId_d502b43f02` | 高级任务计划 | POST | `/api/flow/v1/rpaSpec/rpaLogRequestId` | write | 已封装，静态验证 |
| `post_flow_v1_template_referenceTemplate_93592a2b08` | 高级任务计划 | POST | `/api/flow/v1/template/referenceTemplate` | write | 已封装，静态验证 |
| `post_gpt_v1_knowledge_createKnowledge_e2cd054f49` | 知识库 | POST | `/api/gpt/v1/knowledge/createKnowledge` | write | 已封装，静态验证 |
| `post_gpt_v1_knowledge_deleteDoc_2930d99326` | 知识库 | POST | `/api/gpt/v1/knowledge/deleteDoc` | write | 已封装，静态验证 |
| `post_gpt_v1_knowledge_deleteKnowledge_04448e4293` | 知识库 | POST | `/api/gpt/v1/knowledge/deleteKnowledge` | write | 已封装，静态验证 |
| `post_gpt_v1_knowledge_editKnowledge_c65f845bbc` | 知识库 | POST | `/api/gpt/v1/knowledge/editKnowledge` | write | 已封装，静态验证 |
| `post_gpt_v1_knowledge_getUploadUrl_23b9944675` | 知识库 | POST | `/api/gpt/v1/knowledge/getUploadUrl` | write | 已封装，静态验证 |
| `post_gpt_v1_knowledge_parseFile_ec61fc403f` | 知识库 | POST | `/api/gpt/v1/knowledge/parseFile` | write | 已封装，静态验证 |
| `post_gpt_v1_knowledge_updateDocStatus_28e53dd113` | 知识库 | POST | `/api/gpt/v1/knowledge/updateDocStatus` | write | 已封装，静态验证 |
| `post_mixCloud_app_private_uploadAppsZip_e32934078b` | 应用管理 | POST | `/api/mixCloud/app/private/uploadAppsZip` | write | 已封装，静态验证 |
| `post_mixCloud_app_pubic_downloadAppsZip_2977a7db13` | 应用管理 | POST | `/api/mixCloud/app/pubic/downloadAppsZip` | read | 已封装，静态验证 |
| `post_mixCloud_app_pubic_listOfficialAppList_2ebed1d17d` | 应用管理 | POST | `/api/mixCloud/app/pubic/listOfficialAppList` | read | 已封装，静态验证 |
| `post_mixCloud_app_pubic_official_list_9aa1bc142e` | 应用管理 | POST | `/api/mixCloud/app/pubic/official/list` | read | 已封装，静态验证 |
| `post_noauth_flow_v1_forms_path1__3c42985c6e` | 高级任务计划 | POST | `/api/noauth/flow/v1/forms/{path1}` | write | 已封装，静态验证 |
| `post_noauth_flow_v1_forms_path1__f37830e52a` | 高级任务计划 | POST | `/api/noauth/flow/v1/forms/{path1}` | write | 已封装，静态验证 |
| `post_noauth_flow_v1_forms_path1_formUser_076d804f6b` | 高级任务计划 | POST | `/api/noauth/flow/v1/forms/{path1}/formUser` | write | 已封装，静态验证 |
| `post_noauth_flow_v1_forms_path1_formUser_bccf7315c6` | 高级任务计划 | POST | `/api/noauth/flow/v1/forms/{path1}/formUser` | write | 已封装，静态验证 |
| `post_noauth_flow_v1_forms_path1_getAuthConfig_1834f315dd` | 高级任务计划 | POST | `/api/noauth/flow/v1/forms/{path1}/getAuthConfig` | read | 已封装，静态验证 |
| `post_noauth_flow_v1_forms_path1_submit_0cffe5770b` | 高级任务计划 | POST | `/api/noauth/flow/v1/forms/{path1}/submit` | write | 已封装，静态验证 |
| `post_noauth_v1_ep_config_get_7bafaeaa4f` | 高级设置与公共配置 | POST | `/api/noauth/v1/ep/config/get` | read | 已封装，静态验证 |
| `post_noauth_v1_sys_media_upload_attachment_d1d5f26d2c` | 高级设置与公共配置 | POST | `/api/noauth/v1/sys/media/upload/attachment` | write | 已封装，静态验证 |
| `post_rpa_ai_v1_settlement_consumption_export_b6449add0a` | 其他后台模块 | POST | `/api/rpa-ai/v1/settlement/consumption/export` | write | 已封装，静态验证 |
| `post_rpa_ai_v1_settlement_consumption_page_b30fd0c442` | 其他后台模块 | POST | `/api/rpa-ai/v1/settlement/consumption/page` | read | 已封装，静态验证 |
| `post_rpa_user_v1_data_export_eda1fca860` | 账号与组织 | POST | `/api/rpa/user/v1/data/export` | write | 已封装，静态验证 |
| `post_rpa_user_v1_disable_b5d446626f` | 账号与组织 | POST | `/api/rpa/user/v1/disable` | write | 已封装，静态验证 |
| `post_saas_boot_entitlement_client_license_create_8314dddb91` | 费用与积分 | POST | `/api/saas-boot/entitlement/client/license/create?enterpriseUuid={path1}` | write | 已封装，静态验证 |
| `post_saas_boot_entitlement_client_license_update_887c7215d7` | 费用与积分 | POST | `/api/saas-boot/entitlement/client/license/update` | write | 已封装，静态验证 |
| `post_saas_boot_entitlement_manger_order_create_da0c037490` | 费用与积分 | POST | `/api/saas-boot/entitlement/manger/order/create` | write | 已封装，静态验证 |
| `post_saas_boot_entitlement_manger_price_calculate_b9279cd75b` | 费用与积分 | POST | `/api/saas-boot/entitlement/manger/price/calculate` | write | 已封装，静态验证 |
| `post_saas_boot_export_page_224fe4ce38` | 其他后台模块 | POST | `/api/saas-boot/export/page` | read | 已封装，静态验证 |
| `post_saas_boot_v1_console_organization_security_query_172dff088b` | 其他后台模块 | POST | `/api/saas-boot/v1/console/organization/security/query` | read | 已封装，静态验证 |
| `post_saas_boot_v1_console_organization_security_update_14f4caf3a2` | 其他后台模块 | POST | `/api/saas-boot/v1/console/organization/security/update` | write | 已封装，静态验证 |
| `post_saas_boot_v1_console_organization_security_update_67e1d6d40d` | 其他后台模块 | POST | `/api/saas-boot/v1/console/organization/security/update` | write | 已封装，静态验证 |
| `post_saas_boot_v1_console_organization_security_update_80da3c285a` | 其他后台模块 | POST | `/api/saas-boot/v1/console/organization/security/update` | write | 已封装，静态验证 |
| `post_saas_boot_v1_console_organization_security_update_c4f90aaf07` | 其他后台模块 | POST | `/api/saas-boot/v1/console/organization/security/update` | write | 已封装，静态验证 |
| `post_saas_boot_v1_console_organization_security_update_df8310643a` | 其他后台模块 | POST | `/api/saas-boot/v1/console/organization/security/update` | write | 已封装，静态验证 |
| `post_saas_boot_v1_console_tenant_add_1ce29d10df` | 账号与组织 | POST | `/api/saas-boot/v1/console/tenant/add` | write | 已封装，静态验证 |
| `post_saas_boot_v1_console_tenant_batchAllocateQuota_9e2bb3d5e8` | 账号与组织 | POST | `/api/saas-boot/v1/console/tenant/batchAllocateQuota` | write | 已封装，静态验证 |
| `post_saas_boot_v1_console_tenant_edit_1d88586fd4` | 账号与组织 | POST | `/api/saas-boot/v1/console/tenant/edit` | write | 已封装，静态验证 |
| `post_saas_boot_v1_console_user_add_2b6996cce6` | 账号与组织 | POST | `/api/saas-boot/v1/console/user/add` | write | 已封装，静态验证 |
| `post_saas_boot_v1_console_user_batchUpdateUserRole_9483dbc8d3` | 账号与组织 | POST | `/api/saas-boot/v1/console/user/batchUpdateUserRole` | write | 已封装，静态验证 |
| `post_saas_boot_v1_console_user_resetPassword_c613c5da99` | 账号与组织 | POST | `/api/saas-boot/v1/console/user/resetPassword` | write | 已封装，静态验证 |
| `post_tool_ipaas_action_execute_3c9d41a785` | API连接器 | POST | `/api/tool/ipaas/action/execute` | write | 已封装，静态验证 |
| `post_tool_ipaas_action_execute_4fb760c2f4` | API连接器 | POST | `/api/tool/ipaas/action/execute` | write | 已封装，静态验证 |
| `post_tool_ipaas_action_execute_a749f73a19` | API连接器 | POST | `/api/tool/ipaas/action/execute` | write | 已封装，静态验证 |
| `post_tool_ipaas_action_execute_f2553de4c0` | API连接器 | POST | `/api/tool/ipaas/action/execute` | write | 已封装，静态验证 |
| `post_tool_ipaas_auth_authManagerPage_b18737b4bc` | API连接器 | POST | `/api/tool/ipaas/auth/authManagerPage` | write | 已封装，静态验证 |
| `post_tool_ipaas_auth_buildUrl_8b3dbdf9ba` | API连接器 | POST | `/api/tool/ipaas/auth/buildUrl` | write | 已封装，静态验证 |
| `post_tool_ipaas_auth_buildUrl_ed7c644da7` | API连接器 | POST | `/api/tool/ipaas/auth/buildUrl` | write | 已封装，静态验证 |
| `post_tool_ipaas_auth_delete_3a73dbe1cf` | API连接器 | POST | `/api/tool/ipaas/auth/delete` | write | 已封装，静态验证 |
| `post_tool_ipaas_auth_execute_84020efff0` | API连接器 | POST | `/api/tool/ipaas/auth/execute` | write | 已封装，静态验证 |
| `post_tool_ipaas_auth_execute_9014e0a410` | API连接器 | POST | `/api/tool/ipaas/auth/execute` | write | 已封装，静态验证 |
| `post_tool_ipaas_auth_executeDebug_a834f41b94` | API连接器 | POST | `/api/tool/ipaas/auth/executeDebug` | write | 已封装，静态验证 |
| `post_tool_ipaas_auth_queryAuthedList_12da7a786b` | API连接器 | POST | `/api/tool/ipaas/auth/queryAuthedList` | read | 已封装，静态验证 |
| `post_tool_ipaas_auth_queryAuthedList_618d44e5f7` | API连接器 | POST | `/api/tool/ipaas/auth/queryAuthedList` | read | 已封装，静态验证 |
| `post_tool_ipaas_auth_queryAuthedList_89a70834a8` | API连接器 | POST | `/api/tool/ipaas/auth/queryAuthedList` | read | 已封装，静态验证 |
| `post_tool_ipaas_auth_queryAuthedList_f561917fab` | API连接器 | POST | `/api/tool/ipaas/auth/queryAuthedList` | read | 已封装，静态验证 |
| `post_tool_ipaas_auth_update_2988ee59ac` | API连接器 | POST | `/api/tool/ipaas/auth/update` | write | 已封装，静态验证 |
| `post_tool_ipaas_auth_update_authName_4875975ada` | API连接器 | POST | `/api/tool/ipaas/auth/update/authName` | write | 已封装，静态验证 |
| `post_tool_ipaas_auth_update_authName_d0adc86fc8` | API连接器 | POST | `/api/tool/ipaas/auth/update/authName` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_action_create_2c24bb3579` | API连接器 | POST | `/api/tool/ipaas/connector/manager/action/create` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_action_update_5c742a7bdb` | API连接器 | POST | `/api/tool/ipaas/connector/manager/action/update` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_auth_create_0071a1cb1c` | API连接器 | POST | `/api/tool/ipaas/connector/manager/auth/create` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_auth_create_8dcd3ce47c` | API连接器 | POST | `/api/tool/ipaas/connector/manager/auth/create` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_auth_delete_110bef2c3d` | API连接器 | POST | `/api/tool/ipaas/connector/manager/auth/delete` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_auth_delete_4b741b1519` | API连接器 | POST | `/api/tool/ipaas/connector/manager/auth/delete` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_auth_update_3e147d5855` | API连接器 | POST | `/api/tool/ipaas/connector/manager/auth/update` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_create_2c7b215045` | API连接器 | POST | `/api/tool/ipaas/connector/manager/create` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_delete_6e6bfb292c` | API连接器 | POST | `/api/tool/ipaas/connector/manager/delete` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_importFromOpenApi_781c30fab7` | API连接器 | POST | `/api/tool/ipaas/connector/manager/importFromOpenApi` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_path1_delete_245dd9f826` | API连接器 | POST | `/api/tool/ipaas/connector/manager/{path1}/delete` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_path1_generator_ad81290123` | API连接器 | POST | `/api/tool/ipaas/connector/manager/{path1}/generator` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_path1_group_delete_8b33a175e8` | API连接器 | POST | `/api/tool/ipaas/connector/manager/{path1}/group/delete` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_path1_group_move_9bd673ddd3` | API连接器 | POST | `/api/tool/ipaas/connector/manager/{path1}/group/move` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_path1_group_path2__2959abf351` | API连接器 | POST | `/api/tool/ipaas/connector/manager/{path1}/group/{path2}` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_trigger_create_9a040317cb` | API连接器 | POST | `/api/tool/ipaas/connector/manager/trigger/create` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_trigger_update_da5e2c8f41` | API连接器 | POST | `/api/tool/ipaas/connector/manager/trigger/update` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_update_70ea200f26` | API连接器 | POST | `/api/tool/ipaas/connector/manager/update` | write | 已封装，静态验证 |
| `post_tool_ipaas_connector_manager_version_publish_7cb09ed281` | API连接器 | POST | `/api/tool/ipaas/connector/manager/version/publish` | write | 已封装，静态验证 |
| `post_tool_ipaas_dynamicData_execute_113d5f2859` | API连接器 | POST | `/api/tool/ipaas/dynamicData/execute` | write | 已封装，静态验证 |
| `post_tool_ipaas_dynamicData_execute_16112b02e7` | API连接器 | POST | `/api/tool/ipaas/dynamicData/execute` | write | 已封装，静态验证 |
| `post_tool_ipaas_dynamicData_execute_824cb56f63` | API连接器 | POST | `/api/tool/ipaas/dynamicData/execute` | write | 已封装，静态验证 |
| `post_tool_ipaas_dynamicData_execute_d9d4b37d5c` | API连接器 | POST | `/api/tool/ipaas/dynamicData/execute` | write | 已封装，静态验证 |
| `post_tool_ipaas_dynamicData_execute_f01b0f8492` | API连接器 | POST | `/api/tool/ipaas/dynamicData/execute` | write | 已封装，静态验证 |
| `post_tool_ipaas_fileStorage_uploadUrl_09b911e265` | API连接器 | POST | `/api/tool/ipaas/fileStorage/uploadUrl` | write | 已封装，静态验证 |
| `post_tool_ipaas_fileStorage_uploadUrl_37c8e710d0` | API连接器 | POST | `/api/tool/ipaas/fileStorage/uploadUrl` | write | 已封装，静态验证 |
| `post_tool_ipaas_fileStorage_uploadUrl_3a4d3ac9c9` | API连接器 | POST | `/api/tool/ipaas/fileStorage/uploadUrl` | write | 已封装，静态验证 |
| `post_tool_ipaas_fileStorage_uploadUrl_7ddf8281f8` | API连接器 | POST | `/api/tool/ipaas/fileStorage/uploadUrl` | write | 已封装，静态验证 |
| `post_tool_ipaas_fileStorage_uploadUrl_8a21444b4d` | API连接器 | POST | `/api/tool/ipaas/fileStorage/uploadUrl` | write | 已封装，静态验证 |
| `post_tool_ipaas_testInfo_1ccdcc5689` | API连接器 | POST | `/api/tool/ipaas/testInfo` | write | 已封装，静态验证 |
| `post_tool_ipaas_webhook_callback_819495754589917184_6e521baf90` | API连接器 | POST | `/api/tool/ipaas/webhook/callback/819495754589917184` | write | 已封装，静态验证 |
| `post_tool_queue_v1_console_queues_47ba398497` | 工作队列 | POST | `/api/tool/queue/v1/console/queues` | write | 已封装，静态验证 |
| `post_tool_queue_v1_console_queues_path1_enqueue_da508f23aa` | 工作队列 | POST | `/api/tool/queue/v1/console/queues/{path1}/enqueue` | write | 已封装，静态验证 |
| `post_tool_queue_v1_console_queues_path1_import_1c087637bc` | 工作队列 | POST | `/api/tool/queue/v1/console/queues/{path1}/import` | write | 已封装，静态验证 |
| `post_tool_queue_v1_console_queues_queueitems_upload_1f94e35c9c` | 工作队列 | POST | `/api/tool/queue/v1/console/queues/queueitems/upload` | write | 已封装，静态验证 |
| `post_user_v3_user_getUserUuidByUserName_d72eb16c98` | 账号与组织 | POST | `/api/user/v3/user/getUserUuidByUserName` | read | 已封装，静态验证 |
| `post_useracl_v1_config_saveConfig_8f1f4b3123` | 其他后台模块 | POST | `/api/useracl/v1/config/saveConfig` | write | 已封装，静态验证 |
| `post_useracl_v2_platformUser_checkMfa_de48c1b7a4` | 其他后台模块 | POST | `/api/useracl/v2/platformUser/checkMfa` | read | 已封装，静态验证 |
| `post_v1_alarm_config_saveOrUpdate_0ebde4b48b` | 通知与告警 | POST | `/api/v1/alarm/config/saveOrUpdate` | write | 已封装，静态验证 |
| `post_v1_alarm_config_saveOrUpdate_7f75823c4d` | 通知与告警 | POST | `/api/v1/alarm/config/saveOrUpdate` | write | 已封装，静态验证 |
| `post_v1_alarm_config_testSendMessage_c19bab9c20` | 通知与告警 | POST | `/api/v1/alarm/config/testSendMessage` | write | 已封装，静态验证 |
| `post_v1_alarm_config_testSendMessage_ea41ff4053` | 通知与告警 | POST | `/api/v1/alarm/config/testSendMessage` | write | 已封装，静态验证 |
| `post_v1_asset_modify_49c25285a8` | 资产管理 | POST | `/api/v1/asset/modify` | write | 已封装，静态验证 |
| `post_v1_assetTemplate_create_bc9ccdbac9` | 其他后台模块 | POST | `/api/v1/assetTemplate/create` | write | 已封装，静态验证 |
| `post_v1_assetTemplate_modify_fdf459442c` | 其他后台模块 | POST | `/api/v1/assetTemplate/modify` | write | 已封装，静态验证 |
| `post_v1_enterprise_admin_update_appReleaseAuditSwitch_c9e827138a` | 账号与组织 | POST | `/api/v1/enterprise/admin/update/appReleaseAuditSwitch` | write | 已封装，静态验证 |
| `post_v1_enterprise_apply_applySeniorAccount_abcb9e5050` | 账号与组织 | POST | `/api/v1/enterprise/apply/applySeniorAccount` | write | 已封装，静态验证 |
| `post_v1_enterprise_approval_accept_e7fa6756c3` | 账号与组织 | POST | `/api/v1/enterprise/approval/accept` | write | 已封装，静态验证 |
| `post_v1_enterprise_approval_reject_4ed5bc4f26` | 账号与组织 | POST | `/api/v1/enterprise/approval/reject` | write | 已封装，静态验证 |
| `post_v1_enterprise_invite_inviteByMail_2cbd875227` | 账号与组织 | POST | `/api/v1/enterprise/invite/inviteByMail` | write | 已封装，静态验证 |
| `post_v1_enterprise_market_disableDefaultMarket_fca65aa735` | 账号与组织 | POST | `/api/v1/enterprise/market/disableDefaultMarket` | write | 已封装，静态验证 |
| `post_v1_enterprise_market_enableDefaultMarket_b78fef5277` | 账号与组织 | POST | `/api/v1/enterprise/market/enableDefaultMarket` | write | 已封装，静态验证 |
| `post_v1_enterprise_package_version_setupRunVersion_7bd8ed1003` | 费用与积分 | POST | `/api/v1/enterprise/package/version/setupRunVersion` | write | 已封装，静态验证 |
| `post_v1_enterprise_package_version_setupUserRunVersion_5083709d0e` | 费用与积分 | POST | `/api/v1/enterprise/package/version/setupUserRunVersion` | write | 已封装，静态验证 |
| `post_v1_enterprise_package_version_switchUpdateMode_2ca13681f7` | 费用与积分 | POST | `/api/v1/enterprise/package/version/switchUpdateMode` | write | 已封装，静态验证 |
| `post_v1_enterprise_robotVersionApproval_switch_setting_1078e9a1c9` | 账号与组织 | POST | `/api/v1/enterprise/robotVersionApproval/switch/setting` | write | 已封装，静态验证 |
| `post_v1_enterprise_sendVerifyCode_53036023f3` | 账号与组织 | POST | `/api/v1/enterprise/sendVerifyCode` | write | 已封装，静态验证 |
| `post_v1_enterprise_trade_buy_e5c3d67e65` | 费用与积分 | POST | `/api/v1/enterprise/trade/buy` | write | 已封装，静态验证 |
| `post_v1_enterprise_trade_delay_396fba82df` | 费用与积分 | POST | `/api/v1/enterprise/trade/delay` | write | 已封装，静态验证 |
| `post_v1_enterprise_trade_pay_821793a719` | 费用与积分 | POST | `/api/v1/enterprise/trade/pay` | write | 已封装，静态验证 |
| `post_v1_enterprise_update_051d648ade` | 账号与组织 | POST | `/api/v1/enterprise/update` | write | 已封装，静态验证 |
| `post_v1_enterpriseRobot_exportRobotDispatch_1a5faa5e50` | 其他后台模块 | POST | `/api/v1/enterpriseRobot/exportRobotDispatch` | write | 已封装，静态验证 |
| `post_v1_enterpriseRobot_exportRobotDispatch_369dcf928d` | 其他后台模块 | POST | `/api/v1/enterpriseRobot/exportRobotDispatch` | write | 已封装，静态验证 |
| `post_v1_enterpriseRobot_updateRobotInfo_82fff2822a` | 其他后台模块 | POST | `/api/v1/enterpriseRobot/updateRobotInfo?enterpriseUuid={path1}` | write | 已封装，静态验证 |
| `post_v1_enterpriseUser_batchUpdateUser_987dd11622` | 账号与组织 | POST | `/api/v1/enterpriseUser/batchUpdateUser` | write | 已封装，静态验证 |
| `post_v1_enterpriseUser_createEnterpriseUserByExcel_d6a7838891` | 账号与组织 | POST | `/api/v1/enterpriseUser/createEnterpriseUserByExcel` | write | 已封装，静态验证 |
| `post_v1_enterpriseUser_createUser_962cb31863` | 账号与组织 | POST | `/api/v1/enterpriseUser/createUser` | write | 已封装，静态验证 |
| `post_v1_enterpriseUser_deleteUser_d3bd1d45a0` | 账号与组织 | POST | `/api/v1/enterpriseUser/deleteUser` | write | 已封装，静态验证 |
| `post_v1_enterpriseUser_resetUserPassword_4663a5bed1` | 账号与组织 | POST | `/api/v1/enterpriseUser/resetUserPassword` | write | 已封装，静态验证 |
| `post_v1_enterpriseUser_updateExtraUserLicense_8e0f1b8497` | 账号与组织 | POST | `/api/v1/enterpriseUser/updateExtraUserLicense` | write | 已封装，静态验证 |
| `post_v1_enterpriseUser_updateUser_6209ec61dc` | 账号与组织 | POST | `/api/v1/enterpriseUser/updateUser` | write | 已封装，静态验证 |
| `post_v1_enterpriseUser_updateUser_v2_6b519a2df8` | 账号与组织 | POST | `/api/v1/enterpriseUser/updateUser/v2` | write | 已封装，静态验证 |
| `post_v1_ep_config_delete_e28e9697ec` | 高级设置与公共配置 | POST | `/api/v1/ep/config/delete` | write | 已封装，静态验证 |
| `post_v1_ep_config_list_060235418f` | 高级设置与公共配置 | POST | `/api/v1/ep/config/list` | read | 已封装，静态验证 |
| `post_v1_ep_config_save_e5208dfe29` | 高级设置与公共配置 | POST | `/api/v1/ep/config/save` | write | 已封装，静态验证 |
| `post_v1_ep_config_saveExternalOrgBindAppKeySecret_147bebdcad` | 高级设置与公共配置 | POST | `/api/v1/ep/config/saveExternalOrgBindAppKeySecret` | write | 已封装，静态验证 |
| `post_v1_ep_config_saveOem_550e1864a2` | 高级设置与公共配置 | POST | `/api/v1/ep/config/saveOem` | write | 已封装，静态验证 |
| `post_v1_ldap_syncLdapUser_61b4ba7826` | 其他后台模块 | POST | `/api/v1/ldap/syncLdapUser` | write | 已封装，静态验证 |
| `post_v1_ldap_update_77f9127911` | 其他后台模块 | POST | `/api/v1/ldap/update` | write | 已封装，静态验证 |
| `post_v1_license_licenseGrantSummary_distribution_tenant_319cf82484` | 费用与积分 | POST | `/api/v1/license/licenseGrantSummary/distribution/tenant` | write | 已封装，静态验证 |
| `post_v1_notify_biz_eventFlow_page_b0e68bcbb0` | 通知与告警 | POST | `/api/v1/notify/biz/eventFlow/page` | read | 已封装，静态验证 |
| `post_v1_notify_biz_eventFlow_retry_ace96139b0` | 通知与告警 | POST | `/api/v1/notify/biz/eventFlow/retry` | write | 已封装，静态验证 |
| `post_v1_notify_biz_inst_add_2580cfb6bd` | 通知与告警 | POST | `/api/v1/notify/biz/inst/add` | write | 已封装，静态验证 |
| `post_v1_notify_biz_inst_update_e5eebb83b2` | 通知与告警 | POST | `/api/v1/notify/biz/inst/update` | write | 已封装，静态验证 |
| `post_v1_oapi_auth_decrypt_c70e6c7110` | API密钥与开放接口 | POST | `/api/v1/oapi/auth/decrypt` | write | 已封装，静态验证 |
| `post_v1_oapi_auth_delete_84e090e7f2` | API密钥与开放接口 | POST | `/api/v1/oapi/auth/delete?uuid={path1}` | write | 已封装，静态验证 |
| `post_v1_oapi_auth_insert_0b3f956ea9` | API密钥与开放接口 | POST | `/api/v1/oapi/auth/insert` | write | 已封装，静态验证 |
| `post_v1_oapi_auth_insert_62b1de03da` | API密钥与开放接口 | POST | `/api/v1/oapi/auth/insert` | write | 已封装，静态验证 |
| `post_v1_oapi_auth_resetSecret_de98af6157` | API密钥与开放接口 | POST | `/api/v1/oapi/auth/resetSecret?uuid={path1}` | write | 已封装，静态验证 |
| `post_v1_oapi_auth_update_2e2247f3dc` | API密钥与开放接口 | POST | `/api/v1/oapi/auth/update` | write | 已封装，静态验证 |
| `post_v1_oapi_auth_update_3bc2ac7332` | API密钥与开放接口 | POST | `/api/v1/oapi/auth/update` | write | 已封装，静态验证 |
| `post_v1_organization_bind_resetAppSecret_303f53d37f` | 其他后台模块 | POST | `/api/v1/organization/bind/resetAppSecret` | write | 已封装，静态验证 |
| `post_v1_organization_platform_add_d94debda7b` | 其他后台模块 | POST | `/api/v1/organization/platform/add` | write | 已封装，静态验证 |
| `post_v1_organization_tenant_create_da76f9cb3d` | 账号与组织 | POST | `/api/v1/organization/tenant/create` | write | 已封装，静态验证 |
| `post_v1_organization_tenant_modify_e7b6b06e4d` | 账号与组织 | POST | `/api/v1/organization/tenant/modify` | write | 已封装，静态验证 |
| `post_v1_organization_update_b4766e04d1` | 其他后台模块 | POST | `/api/v1/organization/update` | write | 已封装，静态验证 |
| `post_v1_privateCloudDeployApply_create_453f7e6734` | 其他后台模块 | POST | `/api/v1/privateCloudDeployApply/create` | write | 已封装，静态验证 |
| `post_v1_privateCloudVersion_query_c3382b9917` | 其他后台模块 | POST | `/api/v1/privateCloudVersion/query` | read | 已封装，静态验证 |
| `post_v1_proxy_token_7ca6d984a8` | 其他后台模块 | POST | `/api/v1/proxy/token` | write | 已封装，静态验证 |
| `post_v1_stat_doStat_6274d0115a` | 其他后台模块 | POST | `/api/v1/stat/doStat` | write | 已封装，静态验证 |
| `post_v1_sys_cache_rebuild_index_21e59d7a8f` | 高级设置与公共配置 | POST | `/api/v1/sys/cache/rebuild/index` | write | 已封装，静态验证 |
| `post_v1_sys_clientConfig_modifyPypiHostList_8e7ea09a91` | 高级设置与公共配置 | POST | `/api/v1/sys/clientConfig/modifyPypiHostList` | write | 已封装，静态验证 |
| `post_v1_sys_clientVersion_upload_temp_ef3b4f11d2` | 高级设置与公共配置 | POST | `/api/v1/sys/clientVersion/upload/temp` | write | 已封装，静态验证 |
| `post_v1_sys_company_third_update_8f304f7918` | 高级设置与公共配置 | POST | `/api/v1/sys/company/third/update` | write | 已封装，静态验证 |
| `post_v1_sys_console_operateAudit_export_291ef7f07c` | 高级设置与公共配置 | POST | `/api/v1/sys/console/operateAudit/export` | write | 已封装，静态验证 |
| `post_v1_sys_console_operateAudit_page_4ae0373255` | 高级设置与公共配置 | POST | `/api/v1/sys/console/operateAudit/page` | read | 已封装，静态验证 |
| `post_v1_sys_console_operateAudit_tenantManagerPage_23666dacc0` | 高级设置与公共配置 | POST | `/api/v1/sys/console/operateAudit/tenantManagerPage` | write | 已封装，静态验证 |
| `post_v1_sys_media_upload_image_e51042875e` | 高级设置与公共配置 | POST | `/api/v1/sys/media/upload/image` | write | 已封装，静态验证 |
| `post_v1_sys_pypi_delete_637c8e0a2d` | 高级设置与公共配置 | POST | `/api/v1/sys/pypi/delete` | write | 已封装，静态验证 |
| `post_v1_sys_pypi_upload_c5e58f383e` | 高级设置与公共配置 | POST | `/api/v1/sys/pypi/upload` | write | 已封装，静态验证 |
| `post_v1_sys_resource_struct_set_80cdafe361` | 高级设置与公共配置 | POST | `/api/v1/sys/resource/struct/set` | write | 已封装，静态验证 |
| `post_v1_trade_invoice_apply_cfd68f75d6` | 费用与积分 | POST | `/api/v1/trade/invoice/apply` | write | 已封装，静态验证 |
| `post_v1_trade_invoice_config_query_d0cf12e9a9` | 费用与积分 | POST | `/api/v1/trade/invoice/config/query` | read | 已封装，静态验证 |
| `post_v1_trade_invoice_config_save_5e191fdfb9` | 费用与积分 | POST | `/api/v1/trade/invoice/config/save` | write | 已封装，静态验证 |
| `post_v1_trade_invoice_list_c4c71ca7e2` | 费用与积分 | POST | `/api/v1/trade/invoice/list` | read | 已封装，静态验证 |
| `post_v1_trade_invoice_order_page_a0fcb74f82` | 费用与积分 | POST | `/api/v1/trade/invoice/order/page` | read | 已封装，静态验证 |
| `post_v1_trade_invoice_reSendEmail_8bf10bd675` | 费用与积分 | POST | `/api/v1/trade/invoice/reSendEmail` | write | 已封装，静态验证 |
| `post_v1_trade_invoice_settlement_amount_9971570e9e` | 费用与积分 | POST | `/api/v1/trade/invoice/settlement/amount` | write | 已封装，静态验证 |
| `post_v1_trade_order_list_af362591fc` | 费用与积分 | POST | `/api/v1/trade/order/list` | read | 已封装，静态验证 |
| `post_v1_trade_pay_initiate_9b7115a267` | 费用与积分 | POST | `/api/v1/trade/pay/initiate` | write | 已封装，静态验证 |
| `post_v1_trade_pay_payment_methods_1242cab36f` | 费用与积分 | POST | `/api/v1/trade/pay/payment/methods` | write | 已封装，静态验证 |
| `post_v1_trade_pay_retry_ce21b1c9fa` | 费用与积分 | POST | `/api/v1/trade/pay/retry` | write | 已封装，静态验证 |
| `post_v1_trade_pay_retry_e92c043f13` | 费用与积分 | POST | `/api/v1/trade/pay/retry` | write | 已封装，静态验证 |
| `post_v1_trade_pay_sku_calculate_1d2970a6fb` | 费用与积分 | POST | `/api/v1/trade/pay/sku/calculate` | write | 已封装，静态验证 |
| `post_v1_trade_settlement_group_configs_2980c771bb` | 费用与积分 | POST | `/api/v1/trade/settlement/group/configs` | read | 已封装，静态验证 |
| `post_v1_trade_settlement_group_configs_31ff2b6242` | 费用与积分 | POST | `/api/v1/trade/settlement/group/configs` | read | 已封装，静态验证 |
| `post_v1_trade_settlement_usage_month_query_0a950e6a05` | 费用与积分 | POST | `/api/v1/trade/settlement/usage/month/query` | read | 已封装，静态验证 |
| `post_v1_trade_wallet_detail_9e39fb28bb` | 费用与积分 | POST | `/api/v1/trade/wallet/detail` | read | 已封装，静态验证 |
| `post_v1_trade_wallet_detail_fa1b5c487f` | 费用与积分 | POST | `/api/v1/trade/wallet/detail` | read | 已封装，静态验证 |
| `post_v1_trade_wallet_limit_config_members_8a893c0a08` | 费用与积分 | POST | `/api/v1/trade/wallet/limit/config/members` | write | 已封装，静态验证 |
| `post_v1_trade_wallet_limit_config_query_212b178238` | 费用与积分 | POST | `/api/v1/trade/wallet/limit/config/query` | read | 已封装，静态验证 |
| `post_v1_trade_wallet_limit_config_save_ec0d37d4a9` | 费用与积分 | POST | `/api/v1/trade/wallet/limit/config/save` | write | 已封装，静态验证 |
| `post_v1_trade_wallet_members_query_21e5fdb562` | 费用与积分 | POST | `/api/v1/trade/wallet/members/query` | read | 已封装，静态验证 |
| `post_v1_trade_wallet_metrics_ad091a4a17` | 费用与积分 | POST | `/api/v1/trade/wallet/metrics` | read | 已封装，静态验证 |
| `post_v1_trade_wallet_page_38a19bb78d` | 费用与积分 | POST | `/api/v1/trade/wallet/page` | read | 已封装，静态验证 |
| `post_v1_trade_wallet_page_41d848c7c6` | 费用与积分 | POST | `/api/v1/trade/wallet/page` | read | 已封装，静态验证 |
| `post_v1_trade_wallet_page_8a3919c77c` | 费用与积分 | POST | `/api/v1/trade/wallet/page` | read | 已封装，静态验证 |
| `post_v1_trade_wallet_page_f98873960a` | 费用与积分 | POST | `/api/v1/trade/wallet/page` | read | 已封装，静态验证 |
| `post_v1_trade_wallet_subWallet_create_8714197a86` | 费用与积分 | POST | `/api/v1/trade/wallet/subWallet/create` | write | 已封装，静态验证 |
| `post_v1_trade_wallet_subWallet_delete_e89fc48617` | 费用与积分 | POST | `/api/v1/trade/wallet/subWallet/delete` | write | 已封装，静态验证 |
| `post_v1_trade_wallet_subWallet_edit_5a8b1e07c5` | 费用与积分 | POST | `/api/v1/trade/wallet/subWallet/edit` | write | 已封装，静态验证 |
| `post_v1_trade_wallet_transfer_execute_7e84288260` | 费用与积分 | POST | `/api/v1/trade/wallet/transfer/execute` | write | 已封装，静态验证 |
| `post_v1_trade_wallet_transfer_records_page_42afdd5f5a` | 费用与积分 | POST | `/api/v1/trade/wallet/transfer/records/page` | write | 已封装，静态验证 |
| `post_v1_trader_order_applyInvoice_44d7c0253b` | 费用与积分 | POST | `/api/v1/trader/order/applyInvoice` | write | 已封装，静态验证 |
| `post_v1_trader_order_pay_f74d095481` | 费用与积分 | POST | `/api/v1/trader/order/pay` | write | 已封装，静态验证 |
| `post_v1_trader_userOrder_orderWithAlipay_7062b5cd67` | 费用与积分 | POST | `/api/v1/trader/userOrder/orderWithAlipay` | write | 已封装，静态验证 |
| `post_v1_trader_userOrder_orderWithChannel_b730799329` | 费用与积分 | POST | `/api/v1/trader/userOrder/orderWithChannel` | write | 已封装，静态验证 |
| `post_v1_trader_wallet_addUserToWallet_3a50aab4d5` | 费用与积分 | POST | `/api/v1/trader/wallet/addUserToWallet` | write | 已封装，静态验证 |
| `post_v1_trader_wallet_createWallet_5e0e06e677` | 费用与积分 | POST | `/api/v1/trader/wallet/createWallet` | write | 已封装，静态验证 |
| `post_v1_trader_wallet_detailList_df63176f67` | 费用与积分 | POST | `/api/v1/trader/wallet/detailList` | read | 已封装，静态验证 |
| `post_v1_trader_wallet_removeUserToWallet_0f814fc7d6` | 费用与积分 | POST | `/api/v1/trader/wallet/removeUserToWallet` | write | 已封装，静态验证 |
| `post_v1_trader_wallet_removeWallet_a8b34b85c8` | 费用与积分 | POST | `/api/v1/trader/wallet/removeWallet` | write | 已封装，静态验证 |
| `post_v1_trader_wallet_transfer_2e7dc76d75` | 费用与积分 | POST | `/api/v1/trader/wallet/transfer` | write | 已封装，静态验证 |
| `post_v1_user_feedback_create_ccd3c10617` | 账号与组织 | POST | `/api/v1/user/feedback/create` | write | 已封装，静态验证 |
| `post_v1_user_file_getUserFile_326ce0d4d8` | 账号与组织 | POST | `/api/v1/user/file/getUserFile` | read | 已封装，静态验证 |
| `post_v1_user_file_getUserFile_40d8c90335` | 账号与组织 | POST | `/api/v1/user/file/getUserFile` | read | 已封装，静态验证 |
| `post_v1_user_info_changePwd_a4c096659d` | 账号与组织 | POST | `/api/v1/user/info/changePwd` | write | 已封装，静态验证 |
| `post_v1_user_info_changeUserInfo_9f683fb408` | 账号与组织 | POST | `/api/v1/user/info/changeUserInfo` | write | 已封装，静态验证 |
| `post_v1_user_info_sendVerifyCode_719be7d910` | 账号与组织 | POST | `/api/v1/user/info/sendVerifyCode` | write | 已封装，静态验证 |
| `post_v1_user_license_grant_create_7ebb5168ea` | 费用与积分 | POST | `/api/v1/user/license/grant/create` | write | 已封装，静态验证 |
| `post_v1_user_license_grant_delete_867543c1ad` | 费用与积分 | POST | `/api/v1/user/license/grant/delete` | write | 已封装，静态验证 |
| `post_v1_user_license_grant_evaluate_46a85a48c3` | 费用与积分 | POST | `/api/v1/user/license/grant/evaluate` | write | 已封装，静态验证 |
| `post_v1_user_license_grant_import_0929e74d8b` | 费用与积分 | POST | `/api/v1/user/license/grant/import` | write | 已封装，静态验证 |
| `post_v1_user_logout_035085fa8e` | 账号与组织 | POST | `/api/v1/user/logout` | write | 已封装，静态验证 |
| `post_v1_user_tenant_updateInvoiceConfig_b64bd4657c` | 账号与组织 | POST | `/api/v1/user/tenant/updateInvoiceConfig?enterpriseUuid={path1}` | write | 已封装，静态验证 |
| `post_v1_user_token_createJumpToken_63e2134754` | 账号与组织 | POST | `/api/v1/user/token/createJumpToken` | write | 已封装，静态验证 |
| `post_v2_asset_create_a117a0ea9c` | 资产管理 | POST | `/api/v2/asset/create` | write | 已封装，静态验证 |
| `post_v2_asset_modify_202739b739` | 资产管理 | POST | `/api/v2/asset/modify` | write | 已封装，静态验证 |
| `post_v2_sys_clientVersion_create_d67d1ef01a` | 高级设置与公共配置 | POST | `/api/v2/sys/clientVersion/create` | write | 已封装，静态验证 |
| `post_v2_trader_wallet_detailList_ddf790f0b8` | 费用与积分 | POST | `/api/v2/trader/wallet/detailList` | read | 已封装，静态验证 |
| `post_wo_v1_order_submit_7dc7df91d4` | 费用与积分 | POST | `/api/wo/v1/order/submit` | write | 已封装，静态验证 |
| `put_console_service_account_approval_updateAutoAudit_105200933c` | 账号与组织 | PUT | `/api/console-service/account/approval/updateAutoAudit` | write | 已封装，静态验证 |
| `put_tool_queue_v1_console_queueitems_path1__1a8daecac4` | 工作队列 | PUT | `/api/tool/queue/v1/console/queueitems/{path1}` | write | 已封装，静态验证 |
| `put_tool_queue_v1_console_queues_path1__1aa514b862` | 工作队列 | PUT | `/api/tool/queue/v1/console/queues/{path1}` | write | 已封装，静态验证 |

## 尚未绑定为请求的 API 引用

还有 43 处 API 字符串引用未绑定为可重放请求。它们可能来自认证拦截器、可变服务域名、示例/诊断代码或组件内部的间接请求，不能据此猜测 HTTP 方法。

| 引用路径 | 文件 | 字符偏移 |
|---|---|---:|
| `/api/v1/sys/exportApply/queryDownloadUrl` | index-C4QZkx_m.js | 2654397 |
| `/api/dispatch/v2/exportApply/queryDownloadUrl` | index-C4QZkx_m.js | 2654440 |
| `/oauth/token` | index-C4QZkx_m.js | 2654740 |
| `/oauth/token/v2` | index-C4QZkx_m.js | 2654760 |
| `/api/noauth` | index-C4QZkx_m.js | 2654864 |
| `/api/dispatch/v2/schedule/import/robot/excel` | index-C4QZkx_m.js | 2655273 |
| `/oauth/token` | index-C4QZkx_m.js | 2655596 |
| `/oauth/token/v2` | index-C4QZkx_m.js | 2655616 |
| `/api/mixCloud/app/pubic/downloadAppsZip` | index-C4QZkx_m.js | 2655772 |
| `/api/console-service/menu` | index-C4QZkx_m.js | 2687948 |
| `/api/requestCredential/get` | index-C4QZkx_m.js | 3025179 |
| `/api/` | index-C4QZkx_m.js | 3152925 |
| `/api/console-service/feature-gray?featureKey=` | index-C4QZkx_m.js | 4378691 |
| `/oauth/token/v2` | index-C4QZkx_m.js | 6011381 |
| `/api/useracl/v2/platform/oauthUrl` | index-C4QZkx_m.js | 6011530 |
| `/api/useracl/v1/oauth/result` | index-C4QZkx_m.js | 6011723 |
| `/api/useracl/v2/oauth/sso/status/result` | index-C4QZkx_m.js | 6011858 |
| `/api/useracl/noauth/sso/platform/list` | index-C4QZkx_m.js | 6011999 |
| `/api/requestCredential/get` | account/index-d55fepl8.js | 2066876 |
| `/api/chatbot/manager/page` | chatbot/index-B81xlV_E.js | 13492997 |
| `/oauth/token/v2` | chatbot/index-B81xlV_E.js | 13925444 |
| `/api/useracl/v2/platform/oauthUrl` | chatbot/index-B81xlV_E.js | 13925609 |
| `/api/useracl/v1/oauth/result` | chatbot/index-B81xlV_E.js | 13925817 |
| `/api/useracl/v2/oauth/sso/status/result` | chatbot/index-B81xlV_E.js | 13925963 |
| `/api/useracl/noauth/sso/platform/list` | chatbot/index-B81xlV_E.js | 13926114 |
| `/api/requestCredential/get` | flow/umi.js | 574356 |
| `/oauth/token/v2` | flow/82.async.js | 481 |
| `/api/useracl/v2/platform/oauthUrl` | flow/82.async.js | 636 |
| `/api/useracl/v1/oauth/result` | flow/82.async.js | 835 |
| `/api/useracl/v2/oauth/sso/status/result` | flow/82.async.js | 976 |
| `/api/useracl/noauth/sso/platform/list` | flow/82.async.js | 1123 |
| `/api/tool/ipaas/fileStorage/uploadUrl` | ipaas/index-Nhd_lQnD.js | 13983889 |
| `/api/tool/ipaas/app/manager` | ipaas/index-Nhd_lQnD.js | 14004109 |
| `/api/tool/ipaas/connector/manager/action/generateToolName` | ipaas/index-Nhd_lQnD.js | 14667377 |
| `/api/tool/ipaas/connector/manager/generateToolName` | ipaas/index-Nhd_lQnD.js | 14675956 |
| `/api/tool/ipaas/connector/manager/action/generateToolName` | ipaas/index-Nhd_lQnD.js | 14743827 |
| `/api/tool/ipaas/connector/manager/generateToolName` | ipaas/index-Nhd_lQnD.js | 14837140 |
| `/oauth/token/v2` | ipaas/index-Nhd_lQnD.js | 15193133 |
| `/api/useracl/v2/platform/oauthUrl` | ipaas/index-Nhd_lQnD.js | 15193298 |
| `/api/useracl/v1/oauth/result` | ipaas/index-Nhd_lQnD.js | 15193506 |
| `/api/useracl/v2/oauth/sso/status/result` | ipaas/index-Nhd_lQnD.js | 15193652 |
| `/api/useracl/noauth/sso/platform/list` | ipaas/index-Nhd_lQnD.js | 15193803 |
| `/api/requestCredential/get` | queue/index-BUFPp0fk.js | 1869036 |
