import sample from "./sample.json";
import { day, action } from "shared/input";
import type { Data } from "./read";
import type { z } from "zod";
const key = "eduspace-preview-v1";
export function preview(): Data {
  const saved = sessionStorage.getItem(key);
  if (saved) return JSON.parse(saved);
  const offset = Date.parse(day()) - Date.parse(sample.date);
  return JSON.parse(JSON.stringify(sample), (_, v) => {
    if (typeof v !== "string" || !/^\d{4}-\d\d(-\d\d(T.+)?)?$/.test(v))
      return v;
    if (v.length === 7) return day().slice(0, 7);
    return new Date(Date.parse(v) + offset).toISOString().slice(0, v.length);
  });
}
export function change(a: z.infer<typeof action>) {
  const d = preview(),
    id = crypto.randomUUID(),
    createdAt = new Date();
  switch (a.op) {
    case "mark":
      d.marks = d.marks.filter(
        (m) => m.meetingId !== a.meetingId || m.studentId !== a.studentId,
      );
      d.marks.push({ ...a, updatedAt: createdAt });
      break;
    case "move":
      d.leads.find((l) => l.id === a.id)!.stage = a.stage;
      break;
    case "lead":
      d.leads=[{...a,id,stage:0,createdAt},...d.leads];
      break;
    case "pay":
      d.payments=[{reference:null,...a,id,createdAt},...d.payments];
      break;
    case "notice":
      d.notices.unshift({ image: null, groupId: null, ...a, id, createdAt });
      break;
    case "course":
      d.courses.push({ ...a, id, modules: [] });
      break;
    case "meeting":
      d.meetings.push({ ...a, id });
      break;
    case "task":
      d.tasks.push({ ...a, id, submissions: [] });
      break;
    case "group":
      d.groups.push({
        ...a,
        id,
        teacher: { name: d.users.find((u) => u.id === a.teacherId)!.name },
      });
      break;
    case "person":
      d.users = d.users.filter((u) => u.id !== a.id);
      d.users.unshift({
        ...a,
        id: a.id || id,
        active: true,
        groupId: a.groupId || null,
        createdAt,
        language: "uz",
        linked: false,
      });
      break;
    case "archive":
      d.users = d.users.filter((u) => u.id !== a.id);
      break;
    case "certificate":
      d.certificates.push({ ...a, id });
      break;
    case "module":
      d.courses
        .find((c) => c.id === a.courseId)!
        .modules.push({ ...a, id, lessons: [], position: 0 });
      break;
    case "lesson":
      d.courses
        .flatMap((c) => c.modules)
        .find((m) => m.id === a.moduleId)!
        .lessons.push({ url: null, answer:null, ...a, id, position: 0 });
      break;
    default:
      return false;
  }
  sessionStorage.setItem(key, JSON.stringify(d));
  return true;
}
