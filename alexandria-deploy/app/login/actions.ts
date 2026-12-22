"use server";
import { cookies } from "next/headers"; import { redirect } from "next/navigation";
import { devUsers } from "@/lib/db"; import { localAuthEnabled } from "@/lib/session";
export async function login(fd: FormData) {
  if (!localAuthEnabled()) throw new Error("local auth disabled");
  const id = String(fd.get("uid")); if (!(await devUsers()).some(u => u.id === id)) throw new Error("unknown user");
  (await cookies()).set("dev_uid", id, { httpOnly: true, sameSite: "lax", path: "/" }); redirect("/library");
}
export async function logout() { (await cookies()).delete("dev_uid"); redirect("/"); }
