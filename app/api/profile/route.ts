import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient();
    if (!supabase) {
      return NextResponse.json({ error: "Supabase server configuration is missing." }, { status: 500 });
    }

    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Please log in again." }, { status: 401 });
    }

    const token = authHeader.slice("Bearer ".length);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json({ error: "Please log in again." }, { status: 401 });
    }

    const body = await request.json();
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const course = typeof body.course === "string" ? body.course : "BSIT";
    const yearLevel = typeof body.yearLevel === "string" ? body.yearLevel : "1st Year";

    if (!fullName) return NextResponse.json({ error: "Full name is required." }, { status: 400 });
    if (!username) return NextResponse.json({ error: "Username is required." }, { status: 400 });

    const { data: saved, error: profileError } = await supabase
      .from("profiles")
      .upsert({
        id: user.id,
        full_name: fullName,
        username,
      }, { onConflict: "id" })
      .select("id,full_name,username")
      .maybeSingle();

    if (profileError) {
      return NextResponse.json({ error: `Profile save failed: ${profileError.message}` }, { status: 500 });
    }
    if (!saved) {
      return NextResponse.json({ error: "The profile row could not be saved or verified." }, { status: 500 });
    }

    const { error: optionalError } = await supabase
      .from("profiles")
      .update({ course, year_level: yearLevel })
      .eq("id", user.id);

    if (optionalError && !/course|year_level|column does not exist/i.test(optionalError.message)) {
      return NextResponse.json({ error: `Course/year save failed: ${optionalError.message}` }, { status: 500 });
    }

    const { error: metadataError } = await supabase.auth.admin.updateUserById(user.id, {
      user_metadata: {
        ...user.user_metadata,
        full_name: saved.full_name,
        username: saved.username,
        course,
        year_level: yearLevel,
      },
    });
    if (metadataError) {
      return NextResponse.json({ error: `Profile metadata save failed: ${metadataError.message}` }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      profile: {
        fullName: saved.full_name,
        username: saved.username,
        course,
        yearLevel,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save profile.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
