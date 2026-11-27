import assert from "node:assert/strict";
import test from "node:test";

import { YingdaoApiClient } from "../src/yingdao-api.mjs";

function createClient(payload = { code: 200, data: [] }, architecture = { code: 200, success: true, data: false }) {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).includes("/api/console-service/feature-gray?")) {
      return Response.json(architecture);
    }
    if (String(url).endsWith("/api/noauth/requestCredential/get")) {
      return new Response(JSON.stringify({ data: { credential: "nonce" } }), {
        status: 200,
      });
    }
    return new Response(JSON.stringify(payload), { status: 200 });
  };
  return {
    calls,
    client: new YingdaoApiClient({ accessToken: "token", fetchImpl }),
  };
}

test("listExecutionRecords sends the expected POST body and credential", async () => {
  const { client, calls } = createClient();

  await client.listExecutionRecords({ statusList: ["failed"] });

  assert.equal(calls.length, 2);
  assert.match(calls[1].url, /\/api\/dispatch\/v3\/scene\/inst\/page$/);
  assert.equal(calls[1].options.method, "POST");
  assert.equal(calls[1].options.headers.authorization, "Bearer token");
  assert.equal(calls[1].options.headers["x-credential"], "nonce");
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    page: 1,
    size: 10,
    isLast: false,
    scheduleUuidList: [],
    statusList: ["failed"],
  });
});

const scheduleUuid = "12345678-1234-4234-8234-123456789abc";

test("schedule list reproduces captured pagination and task-name search", async () => {
  const { client, calls } = createClient();
  await client.listSchedulePlans();
  assert.equal(new URL(calls[1].url).pathname, "/api/dispatch/v2/schedule/list");
  assert.deepEqual(JSON.parse(calls[1].options.body), { page: 1, size: 10 });
  await client.listSchedulePlans({ page: 2, size: 20, key: " test " });
  assert.deepEqual(JSON.parse(calls[3].options.body), { page: 2, size: 20, key: "test" });
  await assert.rejects(() => client.listSchedulePlans({ size: 0 }), /size/);
  await assert.rejects(() => client.listSchedulePlans({ key: {} }), /key/);
  assert.equal(calls.length, 4);
});

test("manual start uses a query UUID, no JSON body, and a fresh credential", async () => {
  const { client, calls } = createClient({ code: 200, success: true, data: null });
  const signal = new AbortController().signal;
  const result = await client.startSchedulePlan({ scheduleUuid, signal });
  assert.equal(result.success, true);
  assert.equal(calls.length, 3);
  assert.equal(new URL(calls[0].url).searchParams.get("featureKey"), "dispatch_arch5");
  const start = calls[2];
  assert.equal(new URL(start.url).pathname, "/api/dispatch/v2/schedule/manual/start");
  assert.equal(new URL(start.url).searchParams.get("scheduleUuid"), scheduleUuid);
  assert.equal(start.options.method, "POST");
  assert.equal(start.options.body, undefined);
  assert.equal(start.options.headers["x-credential"], "nonce");
  assert.equal(start.options.signal, signal);
});

test("invalid schedule identifiers and unverified dispatch architectures never start a task", async () => {
  const { client, calls } = createClient();
  for (const value of [undefined, "", "not-a-uuid", `${scheduleUuid}&other=1`]) {
    await assert.rejects(() => client.startSchedulePlan({ scheduleUuid: value }), /scheduleUuid/);
  }
  assert.equal(calls.length, 0);
  for (const architecture of [
    { code: 200, data: true },
    { code: 200, data: null },
    { code: 403, success: false, data: false },
  ]) {
    const fixture = createClient(undefined, architecture);
    await assert.rejects(() => fixture.client.startSchedulePlan({ scheduleUuid }));
    assert.equal(fixture.calls.length, 1);
  }
});

test("schedule APIs reject business errors even with HTTP 200", async () => {
  for (const payload of [{ code: 403, success: false }, { code: 200, success: false }, {}]) {
    const { client } = createClient(payload);
    await assert.rejects(() => client.listSchedulePlans(), /rejected/);
    await assert.rejects(() => client.startSchedulePlan({ scheduleUuid }), /rejected/);
  }
});

test("a lost manual-start response is reported as uncertain and is never retried", async () => {
  let starts = 0;
  const client = new YingdaoApiClient({
    accessToken: "test-token",
    fetchImpl: async (url) => {
      if (String(url).includes("/feature-gray?")) return Response.json({ code: 200, data: false });
      if (String(url).endsWith("/requestCredential/get")) return Response.json({ data: { credential: "nonce" } });
      starts++;
      throw new TypeError("Connection lost");
    },
  });
  await assert.rejects(() => client.startSchedulePlan({ scheduleUuid }), (error) => {
    assert.equal(error.details.outcome, "unknown");
    assert.match(error.message, /Check execution records before retrying/);
    return true;
  });
  assert.equal(starts, 1);
});

test("getExceptionDetails sends a GET without requesting a credential", async () => {
  const { client, calls } = createClient();

  await client.getExceptionDetails({
    sceneInstUuid: "scene-id",
    robotClientUuid: "client-id",
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].options.method, "GET");
  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/api/dispatch/v2/scene/inst/job/list");
  assert.equal(url.searchParams.get("sceneInstUuid"), "scene-id");
  assert.equal(url.searchParams.get("robotClientUuid"), "client-id");
});

test("getAppStatistics validates dates and sends the expected body", async () => {
  const { client, calls } = createClient();

  await client.getAppStatistics({
    startStatisticDate: "2026-07-05",
    endStatisticDate: "2026-08-05",
  });

  assert.deepEqual(JSON.parse(calls[1].options.body), {
    page: 1,
    size: 100,
    startStatisticDate: "2026-07-05",
    endStatisticDate: "2026-08-05",
    sortBy: "3",
  });
  await assert.rejects(
    () =>
      client.getAppStatistics({
        startStatisticDate: "2026-08-06",
        endStatisticDate: "2026-08-05",
      }),
    /cannot be after/,
  );
});

test("runtime summary endpoints send the HAR-discovered request bodies", async () => {
  const { client, calls } = createClient({ data: { totalRunCount: 7, totalRunTime: "12.34" } });

  await client.getAppStatisticsTotal({
    startStatisticDate: "2026-07-30",
    endStatisticDate: "2026-08-05",
  });
  await client.getTenantDailyRuntime({ days: 7 });

  assert.equal(calls.length, 4);
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    page: 1,
    size: 100,
    startStatisticDate: "2026-07-30",
    endStatisticDate: "2026-08-05",
  });
  assert.deepEqual(JSON.parse(calls[3].options.body), { days: 7 });
});
