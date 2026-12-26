import type { Entry } from "./almanac";
import { dhakaDate } from "./almanac";

// RFC 5545 text escaping and line folding, including Bangla club titles.
function text(s: string) {
  return s.replace(/([\\,;])/g, "\\$1").replace(/\r\n?|\n/g, "\\n");
}
function fold(line: string) {
  const encoder = new TextEncoder();
  let output = "", width = 0;
  for (const c of line) {
    const length = encoder.encode(c).length;
    if (width + length > 75) {
      output += "\r\n ";
      width = 1;
    }
    output += c;
    width += length;
  }
  return output;
}

export function calendarExport(rows: Entry[], now = new Date()) {
  const today = dhakaDate(now);
  const thisYear = +new Intl.DateTimeFormat("en-GB", {timeZone:"Asia/Dhaka",year:"numeric"}).format(now);
  const stamp = now.toISOString().slice(0,19).replace(/[-:]/g,"")+"Z";
  const lines = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Notre Dame Science Club//Science Calendar//EN"];
  const seen = new Set<string>();
  for (const row of rows) {
    let year = thisYear + Number(row.date < today);
    if (row.date === "02-29") {
      while (new Date(Date.UTC(year,1,29)).getUTCMonth() !== 1) year++;
    }
    const date = String(year) + row.date.replace("-","");
    const uid = row.date + "-" + encodeURIComponent(row.title) + "@ndscbd.net";
    if (seen.has(uid)) continue;
    seen.add(uid);
    const source = row.source.startsWith("/") ? "https://ndscbd.net"+row.source : row.source;
    const title = row.group === "People" ? row.title + " (born "+row.year+")" : row.title;
    lines.push("BEGIN:VEVENT","UID:"+uid,"DTSTAMP:"+stamp,"DTSTART;VALUE=DATE:"+date,
      "RRULE:FREQ=YEARLY","TRANSP:TRANSPARENT","SUMMARY:"+text(title),
      "DESCRIPTION:"+text(row.description+(source?"\n"+source:"")),"END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n")+"\r\n";
}

export function downloadDates(rows:Entry[]) {
  if (!rows.length) return;
  const blob = new Blob([calendarExport(rows)], {type:"text/calendar;charset=utf-8"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "NDSC-science-calendar.ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
