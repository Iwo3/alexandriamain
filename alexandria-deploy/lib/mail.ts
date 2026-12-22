import fs from "node:fs/promises";
/** Local mode: "sends" mail by appending to a file. Production must replace this with a real provider; it refuses to run unconfigured. */
export async function sendMail(to: string, subject: string, text: string) {
  if (process.env.NODE_ENV === "production" && !process.env.SMTP_URL) throw new Error("Email is not configured.");
  await fs.appendFile(process.env.MAIL_OUTBOX ?? ".mail-outbox.log", `To: ${to}\nSubject: ${subject}\n\n${text}\n----\n`);
}
