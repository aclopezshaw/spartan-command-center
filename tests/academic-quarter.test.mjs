import assert from "node:assert/strict";
import test from "node:test";
import { reconcileAcademicQuarter } from "../src/lib/academic-quarter.ts";
import { getOperationalDateKey } from "../src/lib/date.ts";

const end = "2026-12-15";
const nextDay = "2026-12-16";

function schedule() {
  return [
    { id: "q4", name: "Q4 Fall", status: "Planned", endDateKey: null },
    { id: "q2", name: "Q2 Spring", status: "Up Next", endDateKey: "2027-03-23" },
    { id: "q1", name: "Q1 Winter", status: "Active", endDateKey: end },
    { id: "q3", name: "Q3 Summer", status: "Planned", endDateKey: null },
  ];
}

test("rolls once after midnight Denver and chooses the next numbered quarter", async () => {
  const quarters = schedule();
  const writes = [];
  const setStatus = async (quarter, status) => {
    writes.push([quarter.id, status]);
    quarter.status = status;
  };
  const lastDay = getOperationalDateKey(new Date("2026-12-16T06:59:59Z"));
  const firstDay = getOperationalDateKey(new Date("2026-12-16T07:00:00Z"));
  assert.equal((await reconcileAcademicQuarter(quarters, lastDay, setStatus)).active.id, "q1");
  assert.deepEqual(writes, []);

  const result = await reconcileAcademicQuarter(quarters, firstDay, setStatus);
  assert.equal(result.active.id, "q2");
  assert.equal(result.upNext.id, "q3");
  assert.deepEqual(writes, [["q2", "Active"], ["q3", "Up Next"], ["q1", "Completed"]]);
  assert.deepEqual(await reconcileAcademicQuarter(quarters, firstDay, setStatus), result);
  assert.equal(writes.length, 3);
});

test("resumes after either intermediate Notion write", async () => {
  for (const failAfter of [1, 2]) {
    const quarters = schedule();
    let writes = 0;
    const setStatus = async (quarter, status) => {
      quarter.status = status;
      if (++writes === failAfter) throw new Error("Connection interrupted");
    };
    await assert.rejects(reconcileAcademicQuarter(quarters, nextDay, setStatus), /interrupted/);
    const result = await reconcileAcademicQuarter(quarters, nextDay, setStatus);
    assert.equal(result.active.id, "q2");
    assert.equal(result.upNext.id, "q3");
    assert.equal(quarters.find(({ id }) => id === "q1").status, "Completed");
    assert.equal(writes, 3);
  }
});

test("holds the current quarter if there is no configured successor", async () => {
  const quarters = schedule().filter(({ status }) => status !== "Up Next");
  const result = await reconcileAcademicQuarter(quarters, nextDay, () => assert.fail("Unexpected write"));
  assert.equal(result.active.id, "q1");
  assert.equal(result.upNext, null);
});
