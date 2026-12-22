import { withUser } from "./db.ts";
export async function setLessonDone(uid: string, lessonId: number, done: boolean) {
  if (!Number.isInteger(lessonId)) throw new Error("bad lesson");
  await withUser(uid, d => done ? d("insert into lesson_progress(reader_id, lesson_id) values (auth.uid(), $1) on conflict do nothing", [lessonId]) : d("delete from lesson_progress where lesson_id=$1", [lessonId]));
}
