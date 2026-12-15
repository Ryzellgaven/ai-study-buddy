import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = createServerClient();
  const password = process.env.ADMIN_INITIAL_PASSWORD;
  const username = process.env.ADMIN_USERNAME || "BSITADMIN";
  if (!supabase || !password) return NextResponse.json({ error: "Supabase and ADMIN_INITIAL_PASSWORD are required." }, { status: 503 });
  if (request.headers.get("x-admin-seed-token") !== process.env.AUTH_SECRET) return NextResponse.json({ error: "Invalid seed token." }, { status: 401 });
  const email = `${username.toLowerCase()}@local.studybuddy`;
  const existing = await supabase.auth.admin.listUsers();
  if (existing.data.users?.some((u) => u.email === email)) return NextResponse.json({ status: "already_exists" });
  const created = await supabase.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { username, full_name: "System Administrator" } });
  if (created.error) return NextResponse.json({ error: created.error.message }, { status: 500 });
  await supabase.from("profiles").update({ role: "administrator", must_change_password: true }).eq("id", created.data.user.id);
  await supabase.from("user_roles").upsert({ user_id: created.data.user.id, role: "administrator" });
  return NextResponse.json({ status: "created", username });
}
