import { it, expect } from "vitest";
import { pickTools } from "@/lib/wispr/normalize";
it("picks Wispr's real tools", () => {
  const t = (name: string, required: string[] = [], props: string[] = required) => ({ name, inputSchema: { type: "object", properties: Object.fromEntries(props.map((p) => [p, { type: "string" }])), required } });
  const tools = [
    t("search_meetings", [], ["query", "limit"]), t("get_meeting", ["meeting_id"]), t("get_meeting_participants_enriched", ["meeting_id"]),
    t("list_upcoming_meetings"), t("list_meeting_series"), t("list_folders"), t("list_folder_meetings", ["folder_id"]),
    t("search_scratchpad_notes", [], ["query"]), t("get_calendar_event", ["event_id"]),
  ];
  const p = pickTools(tools as never);
  console.log(JSON.stringify(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, (v as { name: string }).name]))));
  expect(p.search?.name).toBe("search_meetings");
  expect(p.list?.name ?? "none").not.toMatch(/folder|upcoming/);
  expect(p.meeting?.name).toBe("get_meeting");
});
