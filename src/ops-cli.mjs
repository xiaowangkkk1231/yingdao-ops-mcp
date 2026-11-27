import { YingdaoApiClient } from "./yingdao-api.mjs";
import { consoleCatalogSummary, getConsoleOperation, searchConsoleOperations } from "./console-catalog.mjs";
import { scrubSecrets } from "./scrub-secrets.mjs";

function parseInput(value) {
  if (!value) return {};
  try {
    return JSON.parse(value);
  } catch {
    throw new Error("The command input must be valid JSON");
  }
}

const [command, inputText] = process.argv.slice(2);
const input = parseInput(inputText);
const localCommands = ["console-summary", "console-search", "console-describe"];
const client = localCommands.includes(command) ? null : new YingdaoApiClient({
  username: process.env.YINGDAO_USERNAME,
  password: process.env.YINGDAO_PASSWORD,
  encryptedPassword: process.env.YINGDAO_ENCRYPTED_PASSWORD,
  basicAuth: process.env.YINGDAO_BASIC_AUTH,
  accessToken: process.env.YINGDAO_ACCESS_TOKEN,
});

let result;
switch (command) {
  case "console-summary":
    result = consoleCatalogSummary();
    break;
  case "console-search":
    result = searchConsoleOperations(input);
    break;
  case "console-describe":
    result = getConsoleOperation(input.operationId);
    break;
  case "console-query":
    result = await client.callConsoleOperation(input, { access: "read" });
    break;
  case "console-execute":
    result = await client.callConsoleOperation(input, { access: "write" });
    break;
  case "schedule-plans":
    result = await client.listSchedulePlans(input);
    break;
  case "start-schedule":
    result = await client.startSchedulePlan(input);
    break;
  case "execution-records":
    result = await client.listExecutionRecords(input);
    break;
  case "exception-details":
    result = await client.getExceptionDetails(input);
    break;
  case "app-statistics":
    result = await client.getAppStatistics(input);
    break;
  case "runtime-total":
    result = await client.getAppStatisticsTotal(input);
    break;
  case "daily-runtime":
    result = await client.getTenantDailyRuntime(input);
    break;
  default:
    throw new Error(
      "Usage: node src/ops-cli.mjs <console-summary|console-search|console-describe|console-query|console-execute|schedule-plans|start-schedule|execution-records|exception-details|app-statistics|runtime-total|daily-runtime> '<json>'",
    );
}

process.stdout.write(`${JSON.stringify(scrubSecrets(result), null, 2)}\n`);
