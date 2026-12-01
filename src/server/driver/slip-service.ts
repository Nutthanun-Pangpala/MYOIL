import { and, asc, desc, eq, isNotNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { countsSql } from "@/server/issues/billable";

const { fuelIssues, fuelIssueLines, machines, projects } = schema;

export type DriverSlip = {
  id: string;
  ref: string;
  no: string;
  code: string;
  /** the site's full name and where it is (OBS-23) */
  name: string;
  detail: string | null;
  date: string;
  timeIn: string | null;
  timeOut: string | null;
  signed: boolean;
  receiverName: string | null;
  unsignedReason: string | null;
  cancelled: boolean;
  lines: { id: string; machine: string; type: string | null; liters: number; /** เลขไมล์ / ชม.การทำงาน, when the driver typed it */ hourMeter: number | null }[];
};

/** a slip made on the phone, as the driver's own "ใบจ่ายของ …" page shows it (paper slips are the office's) */
export async function driverSlip(id: string): Promise<DriverSlip | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [h] = await db.select({ i: fuelIssues, code: projects.refCode, name: projects.name, detail: projects.siteDetail }).from(fuelIssues).innerJoin(projects, eq(projects.id, fuelIssues.projectId)).where(eq(fuelIssues.id, id)).limit(1);
  if (!h || h.i.source !== "mobile" || !h.i.externalRef) return null;
  const lines = await db
    .select({ id: fuelIssueLines.id, machine: machines.code, type: machines.type, liters: fuelIssueLines.liters, hourMeter: fuelIssueLines.hourMeter })
    .from(fuelIssueLines)
    .innerJoin(machines, eq(machines.id, fuelIssueLines.machineId))
    .where(eq(fuelIssueLines.issueId, id))
    .orderBy(asc(fuelIssueLines.position));
  return {
    id: h.i.id,
    ref: h.i.externalRef,
    no: `${h.i.bookNo}/${h.i.docNo}`,
    code: h.code,
    name: h.name,
    detail: h.detail,
    date: h.i.issueDate,
    timeIn: h.i.timeIn,
    timeOut: h.i.timeOut,
    signed: h.i.receivedSigned,
    receiverName: h.i.receiverName,
    unsignedReason: h.i.unsignedReason,
    cancelled: h.i.cancelledAt !== null,
    lines,
  };
}

/** machine id → the admin's type ("รถขุด", "รถ", …), for the little pictures of the driver's lists */
export async function machineTypes(): Promise<Map<string, string | null>> {
  const rows = await db.select({ id: machines.id, type: machines.type }).from(machines);
  return new Map(rows.map((r) => [r.id, r.type]));
}

/**
 * machine id → its latest hour-meter reading (เลขไมล์ / ชม.การทำงาน) and the slip's date, so the phone can say
 * "น้อยกว่าครั้งก่อน" while the driver types. Only slips that count (not cancelled, not dated ahead). Kept apart from
 * API 4's machine rows on purpose: that shape is a contract with BookCare.
 */
export async function lastHourMeters(): Promise<Map<string, { value: number; date: string }>> {
  const rows = await db
    .selectDistinctOn([fuelIssueLines.machineId], { machineId: fuelIssueLines.machineId, value: fuelIssueLines.hourMeter, date: fuelIssues.issueDate })
    .from(fuelIssueLines)
    .innerJoin(fuelIssues, eq(fuelIssues.id, fuelIssueLines.issueId))
    .where(and(countsSql, isNotNull(fuelIssueLines.hourMeter)))
    .orderBy(fuelIssueLines.machineId, desc(fuelIssues.issueDate), desc(fuelIssues.createdAt), desc(fuelIssueLines.position));
  return new Map(rows.filter((r) => r.value !== null).map((r) => [r.machineId, { value: r.value!, date: r.date }]));
}
