type Quarter = {
  id: string;
  name: string;
  status: string;
  endDateKey: string | null;
};

type QuarterStatus = "Active" | "Up Next" | "Completed";

function quarterNumber(quarter: Quarter) {
  const match = /^Q([1-9]\d*)\b/i.exec(quarter.name.trim());
  return match ? Number(match[1]) : null;
}

export async function reconcileAcademicQuarter<T extends Quarter>(
  quarters: T[],
  todayDateKey: string,
  setStatus: (quarter: T, status: QuarterStatus) => Promise<void>
) {
  const active = quarters.filter((quarter) => quarter.status === "Active");
  const upcoming = quarters.filter((quarter) => quarter.status === "Up Next");
  if (active.length > 2 || upcoming.length > 1) {
    throw new Error("Conflicting academic quarter statuses");
  }

  const [current, otherActive] = [...active].sort(
    (left, right) => (quarterNumber(left) ?? 0) - (quarterNumber(right) ?? 0)
  );
  const [next] = upcoming;
  const successor = otherActive ?? next;
  if (!current?.endDateKey || todayDateKey <= current.endDateKey || !successor) {
    if (otherActive) throw new Error("Conflicting active academic quarters");
    return { active: current ?? null, upNext: next ?? null };
  }

  const currentNumber = quarterNumber(current);
  const successorNumber = quarterNumber(successor);
  if (currentNumber === null || successorNumber !== currentNumber + 1) {
    throw new Error("Academic rollover requires consecutive numbered quarters");
  }

  const following = quarters.filter(
    (quarter) => quarterNumber(quarter) === successorNumber + 1
  );
  const [followingQuarter] = following;
  if (
    following.length > 1 ||
    (followingQuarter && !["Planned", "Up Next"].includes(followingQuarter.status)) ||
    (otherActive && next && next.id !== followingQuarter?.id)
  ) {
    throw new Error("Conflicting following academic quarter");
  }

  // Keep the old Active tag until the successor and outlook are persisted.
  // If a write is interrupted, the two consecutive Active tags identify the same transition.
  if (!otherActive) await setStatus(successor, "Active");
  if (followingQuarter?.status === "Planned") {
    await setStatus(followingQuarter, "Up Next");
  }
  await setStatus(current, "Completed");

  return { active: successor, upNext: followingQuarter ?? null };
}
