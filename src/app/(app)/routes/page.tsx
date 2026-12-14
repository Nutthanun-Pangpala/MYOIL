import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Button, Card, Notice, Pill, linkButton } from "@/components/ui";
import { isRealDate } from "@/domain/bookcare-api";
import { addDays } from "@/domain/iso-date";
import { thaiLong } from "@/domain/thai-date";
import { canChangeStop } from "@/domain/route";
import { defaultRouteDay, needsTodayConfirm } from "@/domain/route-day";
import { bangkokNow } from "@/lib/bangkok-now";
import { canOpen } from "@/lib/nav";
import { canWriteFuel } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import { routeForDate } from "@/server/routes/route-service";
import { addStopAction, copyAction, moveAction, noteAction, removeAction } from "./actions";
import { DayInput } from "./day-input";

export const metadata = { title: "เส้นทางรถเติมน้ำมัน" };

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const time = (d: Date) => d.toLocaleTimeString("th-TH", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", hour12: false });

// วางเส้นทางรถเติมน้ำมัน (brief §8, R20–R23): the admin plans the day; the driver's phone (/driver) fills or skips each stop
export default async function RoutesPage({ searchParams }: { searchParams: SP }) {
  const session = await requireUser();
  if (!canOpen(session.role, "/routes")) redirect("/");
  const sp = await searchParams;
  const { today, hour } = bangkokNow();
  const tomorrow = addDays(today, 1);
  // from noon the page opens on tomorrow: the evening is when the admin plans the next day
  const date = isRealDate(one(sp.date)) ? one(sp.date) : defaultRouteDay(today, hour);
  const confirmToday = needsTodayConfirm(date, today, hour);
  const writer = canWriteFuel(session);
  const [route, projectList] = await Promise.all([
    routeForDate(date),
    db.select({ id: schema.projects.id, refCode: schema.projects.refCode, name: schema.projects.name }).from(schema.projects).where(eq(schema.projects.isActive, true)).orderBy(asc(schema.projects.refCode)),
  ]);
  const stops = route?.stops ?? [];
  const msg = one(sp.msg);
  const err = one(sp.err);
  const counts = { pending: stops.filter((s) => s.status === "pending").length, filled: stops.filter((s) => s.status === "filled").length, skipped: stops.filter((s) => s.status === "skipped").length };

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[34px] font-semibold leading-snug">เส้นทางรถเติมน้ำมัน</h1>
          <p className="text-muted">วางจุดเติมของแต่ละวันตามลำดับ พขร. เริ่มเติมได้เฉพาะจุดในเส้นทาง เลือกโครงการเองไม่ได้</p>
        </div>
        <form className="flex flex-wrap items-end gap-2" action="/routes">
          <Link href={`/routes?date=${addDays(date, -1)}`} className={linkButton()} aria-label="วันก่อนหน้า">
            ‹
          </Link>
          <label className="flex flex-col gap-1">
            <span className="text-[13px] text-muted">วันที่</span>
            <DayInput key={date} date={date} />
          </label>
          <Link href={`/routes?date=${addDays(date, 1)}`} className={linkButton()} aria-label="วันถัดไป">
            ›
          </Link>
          <Button type="submit">ดู</Button>
          {date !== today && (
            <Link href={`/routes?date=${today}`} className={linkButton()}>
              วันนี้
            </Link>
          )}
          {date !== tomorrow && (
            <Link href={`/routes?date=${tomorrow}`} className={linkButton()}>
              พรุ่งนี้
            </Link>
          )}
        </form>
      </header>

      {date !== today && (
        <Notice>
          <span data-testid="route-day-note">
            {date > today ? "กำลังวางเส้นทางล่วงหน้า" : "กำลังดูเส้นทางย้อนหลัง"} ของวันที่ <strong>{thaiLong(date)}</strong> (วันนี้คือ {thaiLong(today)})
          </span>
        </Notice>
      )}

      {confirmToday && (
        <p role="note" data-testid="route-today-warning" className="rounded-control border border-repair bg-repair-soft px-4 py-3 text-repair-ink">
          <strong>ตอนนี้เลยเที่ยงแล้ว และกำลังดูงานของวันนี้ ({thaiLong(today)})</strong> งานที่เพิ่มในหน้านี้จะขึ้นในมือถือ พขร. ของวันนี้เท่านั้น ถ้าจะสั่งงานของพรุ่งนี้{" "}
          <Link href={`/routes?date=${tomorrow}`} className="font-semibold underline">
            ไปวางเส้นทางของ {thaiLong(tomorrow)}
          </Link>
        </p>
      )}

      {msg && (
        <p role="status" className="rounded-control bg-working-soft px-4 py-2 font-semibold text-working">
          {msg}
        </p>
      )}
      {err && (
        <p role="alert" className="rounded-control bg-repair-soft px-4 py-2 font-semibold text-repair">
          {err}
        </p>
      )}

      <Card className="flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[22px] font-semibold">{thaiLong(date)}</h2>
          {stops.length > 0 && (
            <span className="text-muted" data-testid="route-counts">
              {stops.length} จุด · ยังไม่ไป {counts.pending} · เติมแล้ว {counts.filled} · ข้าม {counts.skipped}
            </span>
          )}
        </div>

        {stops.length === 0 ? (
          <div className="flex flex-col gap-3">
            <p className="text-muted">ยังไม่มีเส้นทางของวันนี้ มือถือของ พขร. จะขึ้นว่าให้ติดต่อแอดมิน และเริ่มเติมไม่ได้</p>
            {writer && (
              <form action={copyAction} className="flex flex-wrap items-center gap-3">
                <input type="hidden" name="date" value={date} />
                {confirmToday && (
                  <label className="flex items-center gap-2 text-[13px] text-repair-ink">
                    <input type="checkbox" name="confirmToday" value="1" required />
                    ยืนยันว่าเป็นงานของวันนี้ ({thaiLong(today)}) ไม่ใช่พรุ่งนี้
                  </label>
                )}
                <Button type="submit">คัดลอกจากวันก่อน</Button>
              </form>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="t w-full min-w-[760px]">
              <thead>
                <tr>
                  <th className="w-[56px]">ลำดับ</th>
                  <th>โครงการ</th>
                  <th>หมายเหตุถึง พขร.</th>
                  <th>สถานะ</th>
                  {writer && <th className="w-[200px]" />}
                </tr>
              </thead>
              <tbody>
                {stops.map((s, i) => {
                  const open = canChangeStop(s.status);
                  return (
                    <tr key={s.id} data-testid="route-stop">
                      <td className="font-display text-[18px] font-semibold">{s.position}</td>
                      <td>
                        <div className="font-display font-semibold">{s.projectRefCode}</div>
                        <div className="text-[13px] text-muted">{s.projectName}</div>
                        {s.projectDetail ? <div className="text-[13px] text-muted">ที่ตั้ง: {s.projectDetail}</div> : <div className="text-[13px] text-repair-ink">ยังไม่ใส่ที่ตั้งไซต์ (พขร. จะเห็นแค่ชื่อ)</div>}
                      </td>
                      <td>
                        {writer && open ? (
                          <form action={noteAction} className="flex gap-2">
                            <input type="hidden" name="date" value={date} />
                            <input type="hidden" name="stopId" value={s.id} />
                            <input name="note" defaultValue={s.note ?? ""} aria-label={`หมายเหตุจุดที่ ${s.position}`} className="min-h-10 w-full rounded-control border border-idle bg-card px-2" />
                            <Button type="submit" variant="ghost">
                              บันทึก
                            </Button>
                          </form>
                        ) : (
                          (s.note ?? "–")
                        )}
                      </td>
                      <td>
                        {s.status === "filled" ? (
                          <span className="flex flex-col gap-1">
                            <Pill tone="ok">เติมแล้ว</Pill>
                            {s.issueId && (
                              <Link href={`/issues/${s.issueId}`} className="text-[13px] font-semibold text-earth underline">
                                ใบ {s.issueNo ?? ""}
                              </Link>
                            )}
                          </span>
                        ) : s.status === "skipped" ? (
                          <span className="flex flex-col gap-1">
                            <Pill tone="wait">ข้าม</Pill>
                            <span className="text-[13px]">
                              {s.skipReason}
                              {s.skippedAt ? ` · ${time(s.skippedAt)}` : ""}
                              {s.skippedBy ? ` · ${s.skippedBy}` : ""}
                            </span>
                          </span>
                        ) : (
                          <Pill tone="bad">ยังไม่ไป</Pill>
                        )}
                      </td>
                      {writer && (
                        <td>
                          {open ? (
                            <div className="flex gap-1">
                              <form action={moveAction}>
                                <input type="hidden" name="date" value={date} />
                                <input type="hidden" name="stopId" value={s.id} />
                                <input type="hidden" name="dir" value="up" />
                                <Button type="submit" variant="ghost" disabled={i === 0} aria-label={`เลื่อนจุดที่ ${s.position} ขึ้น`}>
                                  ↑
                                </Button>
                              </form>
                              <form action={moveAction}>
                                <input type="hidden" name="date" value={date} />
                                <input type="hidden" name="stopId" value={s.id} />
                                <input type="hidden" name="dir" value="down" />
                                <Button type="submit" variant="ghost" disabled={i === stops.length - 1} aria-label={`เลื่อนจุดที่ ${s.position} ลง`}>
                                  ↓
                                </Button>
                              </form>
                              <form action={removeAction}>
                                <input type="hidden" name="date" value={date} />
                                <input type="hidden" name="stopId" value={s.id} />
                                <Button type="submit" variant="ghost" className="text-repair" aria-label={`ลบจุดที่ ${s.position}`}>
                                  ลบ
                                </Button>
                              </form>
                            </div>
                          ) : (
                            <span className="text-[13px] text-muted">เติมแล้ว แก้ไม่ได้</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {writer && projectList.length === 0 && (
          <p role="status" data-testid="no-projects" className="rounded-control border border-repair bg-card px-4 py-3">
            <strong className="text-repair">ยังไม่มีโครงการที่เปิดอยู่</strong> จึงเพิ่มจุดเติมไม่ได้{" "}
            {canOpen(session.role, "/settings") ? (
              <Link href="/settings/projects" className="font-semibold text-earth underline">
                ไปเพิ่มหรือเปิดโครงการที่ ตั้งค่า › โครงการ
              </Link>
            ) : (
              "ให้ผู้ดูแลระบบเพิ่มหรือเปิดโครงการที่ ตั้งค่า › โครงการ"
            )}
          </p>
        )}
        {writer && projectList.length > 0 && (
          <form action={addStopAction} className="flex flex-wrap items-end gap-3 border-t border-line pt-4" aria-label="เพิ่มจุดเติม">
            <input type="hidden" name="date" value={date} />
            <label className="flex min-w-[260px] flex-1 flex-col gap-1">
              <span className="text-[13px] text-muted">โครงการ</span>
              <select name="projectId" defaultValue="" className="min-h-11 rounded-control border border-idle bg-card px-3">
                <option value="" disabled>
                  เลือกโครงการ
                </option>
                {projectList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.refCode} · {p.name.replace(/^โครงการ\s*/, "").slice(0, 70)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex min-w-[220px] flex-1 flex-col gap-1">
              <span className="text-[13px] text-muted">หมายเหตุถึง พขร. (ไม่บังคับ)</span>
              <input name="note" className="min-h-11 rounded-control border border-idle bg-card px-3" />
            </label>
            {confirmToday && (
              <label className="flex min-h-11 items-center gap-2 text-[13px] text-repair-ink">
                <input type="checkbox" name="confirmToday" value="1" required />
                ยืนยันว่าเป็นงานของวันนี้ ไม่ใช่พรุ่งนี้
              </label>
            )}
            <Button type="submit" variant="primary">
              เพิ่มจุดเติม · {thaiLong(date)}
            </Button>
          </form>
        )}
      </Card>
      <p className="text-[13px] text-muted">สถานะมาจากมือถือของ พขร.: เติมแล้ว = มีใบจ่ายของจุดนั้น · ข้าม = พขร. กดข้ามพร้อมเหตุผล จุดที่เพิ่มระหว่างวันจะขึ้นที่มือถือเมื่อมีสัญญาณ</p>
    </>
  );
}
