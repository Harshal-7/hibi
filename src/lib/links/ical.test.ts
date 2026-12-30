import { describe, expect, it } from "vitest";

import { AHEAD, MOST, readCalendar } from "./ical";

const TODAY = "2027-01-20", ME = "asha@example.com"; // a Wednesday
const NEW_YORK = "BEGIN:VTIMEZONE\nTZID:America/New_York\nBEGIN:DAYLIGHT\nTZOFFSETFROM:-0500\nTZOFFSETTO:-0400\nTZNAME:EDT\nDTSTART:19700308T020000\nRRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU\nEND:DAYLIGHT\nBEGIN:STANDARD\nTZOFFSETFROM:-0400\nTZOFFSETTO:-0500\nTZNAME:EST\nDTSTART:19701101T020000\nRRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU\nEND:STANDARD\nEND:VTIMEZONE";
const INDIA = "BEGIN:VTIMEZONE\nTZID:Asia/Kolkata\nBEGIN:STANDARD\nTZOFFSETFROM:+0530\nTZOFFSETTO:+0530\nTZNAME:IST\nDTSTART:19700101T000000\nEND:STANDARD\nEND:VTIMEZONE";
const event = (...lines: string[]) => ["BEGIN:VEVENT", ...(lines.some((l) => l.startsWith("UID")) ? [] : ["UID:one"]), "SUMMARY:Thing", ...lines, "END:VEVENT"].join("\n");
const file = (...events: string[]) => `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Google Inc//Google Calendar 70.9054//EN\n${NEW_YORK}\n${INDIA}\n${events.join("\n")}\nEND:VCALENDAR\n`.replaceAll("\n", "\r\n");
/** "2027-01-20 900 30" for each, in order */
const read = (...events: string[]) => readCalendar(file(...events), TODAY, ME).map((x) => `${x.date} ${x.min} ${x.len}`).sort();

describe("one event", () => {
  it("in UTC is shown in India time", () => expect(read(event("DTSTART:20270120T093000Z", "DTEND:20270120T100000Z"))).toEqual(["2027-01-20 900 30"]));
  it("with its zone, or with none at all", () => {
    expect(read(event("DTSTART;TZID=Asia/Kolkata:20270120T150000", "DURATION:PT1H30M"))).toEqual(["2027-01-20 900 90"]);
    expect(read(event("DTSTART:20270120T150000", "DTEND:20270120T153000"))).toEqual(["2027-01-20 900 30"]);
  });
  it("after midnight belongs to the evening before, as your own events do", () => {
    expect(read(event("DTSTART;TZID=Asia/Kolkata:20270121T003000", "DTEND;TZID=Asia/Kolkata:20270121T013000"))).toEqual(["2027-01-20 30 60"]);
    expect(read(event("DTSTART;TZID=Asia/Kolkata:20270201T035900", "DTEND;TZID=Asia/Kolkata:20270201T043000"))).toEqual(["2027-01-31 239 31"]);
    expect(read(event("DTSTART;TZID=Asia/Kolkata:20270121T040000", "DTEND;TZID=Asia/Kolkata:20270121T043000"))).toEqual(["2027-01-21 240 30"]);
  });
  it("keeps its words, on one line", () => {
    const [x] = readCalendar(file("BEGIN:VEVENT\nUID:a\nDTSTART:20270120T093000Z\nDTEND:20270120T100000Z\nSUMMARY:Lunch\\, then a walk\nLOCATION:Corner House\\nFirst floor\nEND:VEVENT", "BEGIN:VEVENT\nUID:b\nDTSTART:20270121T093000Z\nEND:VEVENT"), TODAY);
    expect([x.title, x.place, x.id.length < 64]).toEqual(["Lunch, then a walk", "Corner House First floor", true]);
    expect(readCalendar(file("BEGIN:VEVENT\nUID:b\nDTSTART:20270121T093000Z\nEND:VEVENT"), TODAY)[0].title).toBe("Busy");
  });
  it("that lasts all day, also over several days, is there on each day", () => {
    expect(read(event("DTSTART;VALUE=DATE:20270126", "DTEND;VALUE=DATE:20270127"))).toEqual(["2027-01-26 null 1440"]);
    expect(read(event("DTSTART;VALUE=DATE:20270130", "DTEND;VALUE=DATE:20270202"))).toEqual(["2027-01-30 null 1440", "2027-01-31 null 1440", "2027-02-01 null 1440"]);
    expect(read(event("DTSTART;VALUE=DATE:20270126"))).toEqual(["2027-01-26 null 1440"]);
  });
  it("with times over several days begins at its time, and is there on the days after", () => expect(read(event("DTSTART;TZID=Asia/Kolkata:20270122T180000", "DTEND;TZID=Asia/Kolkata:20270124T120000"))).toEqual(["2027-01-22 1080 1440", "2027-01-23 null 1440", "2027-01-24 null 1440"]));
  it("is only read from 60 days back to 200 days ahead, and the part of a long one that lies there", () => {
    expect(read(event("DTSTART:20261120T093000Z", "DTEND:20261120T100000Z"), event("UID:two", "DTSTART:20270901T093000Z", "DTEND:20270901T100000Z"))).toEqual([]);
    const long = read(event("DTSTART;VALUE=DATE:20100101", "DTEND;VALUE=DATE:20400101"));
    expect([long.length, long[0], long.at(-1)]).toEqual([261, "2026-11-21 null 1440", "2027-08-08 null 1440"]);
  });
  it("that was cancelled, or that you declined, is left out", () => {
    const at = ["DTSTART:20270120T093000Z", "DTEND:20270120T100000Z"], guest = (who: string, how: string) => `ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=${how};CN=${who};X-NUM-GUESTS=0:mailto:${who}`;
    expect(read(event(...at, "STATUS:CANCELLED"))).toEqual([]);
    expect(read(event(...at, guest(ME, "DECLINED")))).toEqual([]);
    expect(read(event(...at, guest("ravi@example.com", "DECLINED"), guest("Asha@Example.com", "TENTATIVE")))).toHaveLength(1);
  });
});

describe("one that repeats", () => {
  const weekly = ["DTSTART;TZID=Asia/Kolkata:20270106T150000", "DTEND;TZID=Asia/Kolkata:20270106T153000", "RRULE:FREQ=WEEKLY;UNTIL=20270203T183000Z;BYDAY=WE"], all = ["2027-01-06", "2027-01-13", "2027-01-20", "2027-01-27", "2027-02-03"].map((d) => `${d} 900 30`);
  const once = (was: string, ...lines: string[]) => event(`RECURRENCE-ID${was}`, ...lines), without = (n: number) => all.filter((_, i) => i !== n);
  it("is there each week, until it ends", () => expect(read(event(...weekly))).toEqual(all));
  it("leaves out a deleted one", () => {
    expect(read(event(...weekly, "EXDATE;TZID=Asia/Kolkata:20270120T150000"))).toEqual(without(2));
    expect(read(event(...weekly, "EXDATE:20270113T093000Z", "EXDATE;TZID=Asia/Kolkata:20270112T150000,20270120T150000"))).toEqual(["2027-01-06 900 30", "2027-01-27 900 30", "2027-02-03 900 30"]);
    expect(read(event(...weekly, "EXDATE;VALUE=DATE:20270120"))).toEqual(without(2));
  });
  it("moves a single one, whatever zone it names the old time in", () => {
    const to = ["DTSTART;TZID=Asia/Kolkata:20270121T100000", "DTEND;TZID=Asia/Kolkata:20270121T110000"];
    for (const was of [";TZID=Asia/Kolkata:20270120T150000", ":20270120T093000Z", ";TZID=America/New_York:20270120T043000"]) expect(read(event(...weekly), once(was, ...to))).toEqual([...without(2), "2027-01-21 600 60"].sort());
    // The file may name it before its series.
    expect(read(once(":20270120T093000Z", ...to), event(...weekly))).toEqual([...without(2), "2027-01-21 600 60"].sort());
  });
  it("leaves out a single one that was cancelled or declined", () => {
    const at = ["DTSTART:20270120T093000Z", "DTEND:20270120T100000Z"];
    expect(read(event(...weekly), once(":20270120T093000Z", ...at, "STATUS:CANCELLED"))).toEqual(without(2));
    expect(read(event(...weekly), once(":20270120T093000Z", ...at, `ATTENDEE;PARTSTAT=DECLINED:mailto:${ME}`))).toEqual(without(2));
  });
  it("shows a single one that you were asked to without its series", () => expect(read(once(":20270120T093000Z", "DTSTART:20270120T093000Z", "DTEND:20270120T100000Z"))).toEqual(["2027-01-20 900 30"]));
  it("keeps the series apart from another one at the same time", () => expect(read(event(...weekly), event("UID:two", ...weekly, "EXDATE:20270120T093000Z"))).toHaveLength(9));
  it("follows the clocks in New York, which change on 14 March 2027", () => {
    const ny = ["DTSTART;TZID=America/New_York:20270308T090000", "DTEND;TZID=America/New_York:20270308T093000", "RRULE:FREQ=WEEKLY;COUNT=3"];
    expect(read(event(...ny))).toEqual(["2027-03-08 1170 30", "2027-03-15 1110 30", "2027-03-22 1110 30"]);
    expect(read(event("DTSTART:20270308T140000Z", "DTEND:20270308T143000Z", "RRULE:FREQ=WEEKLY;COUNT=2"))).toEqual(["2027-03-08 1170 30", "2027-03-15 1170 30"]);
  });
  it("keeps to the last day of a month, and to days", () => {
    expect(read(event("DTSTART;TZID=Asia/Kolkata:20261231T090000", "DTEND;TZID=Asia/Kolkata:20261231T093000", "RRULE:FREQ=MONTHLY;BYMONTHDAY=-1;COUNT=3"))).toEqual(["2026-12-31 540 30", "2027-01-31 540 30", "2027-02-28 540 30"]);
    expect(read(event("DTSTART;VALUE=DATE:20200126", "DTEND;VALUE=DATE:20200127", "RRULE:FREQ=YEARLY"))).toEqual(["2027-01-26 null 1440"]);
    expect(read(event("DTSTART;VALUE=DATE:20270104", "DTEND;VALUE=DATE:20270106", "RRULE:FREQ=WEEKLY;COUNT=2", "EXDATE;VALUE=DATE:20270111"))).toEqual(["2027-01-04 null 1440", "2027-01-05 null 1440"]);
  });
  it("has the same id each time it is read", () => {
    const ids = () => readCalendar(file(event(...weekly)), TODAY).map((x) => x.id);
    expect(ids()).toEqual(ids());
    expect(new Set(ids()).size).toBe(5);
  });
});

describe("a file", () => {
  it("that isn’t a calendar says so, without what is in it", () => {
    for (const text of ["", "<html>Sign in</html>", "BEGIN:VCARD\r\nFN:Asha\r\nEND:VCARD\r\n", "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\n"]) expect(() => readCalendar(text, TODAY)).toThrow("What Google sent isn’t a calendar.");
  });
  it("with one broken event keeps the others", () => expect(read(event("DTSTART:nonsense"), event("UID:x", "RRULE:FREQ=WEEKLY"), event("UID:y", "DTSTART:20270120T093000Z", "DTEND:20270120T100000Z"))).toEqual(["2027-01-20 900 30"]));
  it("that is huge is read in time, up to a limit, with the closest days first", () => {
    const many = Array.from({ length: 12_000 }, (_, i) => event(`UID:old${i}`, `DTSTART:2019${String((i % 12) + 1).padStart(2, "0")}10T093000Z`, "DURATION:PT1H", `DESCRIPTION:${"words ".repeat(40)}`));
    const daily = Array.from({ length: 12 }, (_, i) => event(`UID:daily${i}`, `DTSTART;TZID=America/New_York:20150101T${String(i + 6).padStart(2, "0")}0000`, "DURATION:PT30M", "RRULE:FREQ=DAILY"));
    const from = performance.now(), got = readCalendar(file(...many, ...daily), TODAY);
    expect(got).toHaveLength(MOST);
    expect(Math.max(...got.map((x) => Math.abs(Date.parse(x.date) - Date.parse(TODAY)) / 864e5))).toBeLessThan(AHEAD / 2);
    expect(performance.now() - from).toBeLessThan(8000);
  });
});
