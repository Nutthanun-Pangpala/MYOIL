/** the Bangkok day (`YYYY-MM-DD`) and hour (0–23) right now, whatever the server's time zone */
export function bangkokNow(now = new Date()): { today: string; hour: number } {
  const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const hour = Number(now.toLocaleString("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", hourCycle: "h23" }));
  return { today, hour };
}
