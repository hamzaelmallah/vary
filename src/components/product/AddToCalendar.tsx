import { CalendarIcon } from "@/components/brand/Icons";
import { useTranslations } from "@/i18n";
import { absoluteUrl } from "@/lib/site";

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Save a drop's release time: Google Calendar link + an .ics file for Apple / Outlook. */
export function AddToCalendar({ title, start, path, details }: { title: string; start: string; path: string; details: string }) {
  const t = useTranslations("drops");
  const s = new Date(start);
  const e = new Date(s.getTime() + 60 * 60 * 1000);
  const url = absoluteUrl(path);
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${stamp(s)}/${stamp(e)}&details=${encodeURIComponent(`${details}\n${url}`)}&location=${encodeURIComponent(url)}`;

  function ics() {
    const esc = (v: string) => v.replace(/[,;\\]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
    const body = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//VAYRO//Drops//EN",
      "BEGIN:VEVENT",
      `UID:${stamp(s)}-${path.replace(/\W/g, "")}@vayro`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(s)}`,
      `DTEND:${stamp(e)}`,
      `SUMMARY:${esc(title)}`,
      `DESCRIPTION:${esc(`${details}\n${url}`)}`,
      `URL:${url}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT15M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(title)}`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
    a.download = "vayro-drop.ics";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="flex flex-wrap items-center gap-4 text-xs tracking-[0.2em] uppercase">
      <span className="flex items-center gap-2 text-mute"><CalendarIcon className="h-4 w-4" /> {t("addToCalendar")}</span>
      <a href={google} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-silver">Google</a>
      <button type="button" onClick={ics} className="underline underline-offset-4 hover:text-silver">{t("calendarFile")}</button>
    </div>
  );
}
