import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase/server";
import { ProfilePatchSchema } from "@/lib/schemas/prescription";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [{ data: profile }, { data: settings }] = await Promise.all([
    auth.supabase
      .from("profiles")
      .select("*")
      .eq("id", auth.user.id)
      .maybeSingle(),
    auth.supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", auth.user.id)
      .maybeSingle(),
  ]);

  let avatarSignedUrl: string | null = null;
  if (profile?.avatar_url && !profile.avatar_url.startsWith("http")) {
    const { data: signed } = await auth.supabase.storage
      .from("avatars")
      .createSignedUrl(profile.avatar_url, 3600);
    avatarSignedUrl = signed?.signedUrl ?? null;
  }

  return NextResponse.json({
    profile: profile
      ? { ...profile, avatar_signed_url: avatarSignedUrl }
      : {
          id: auth.user.id,
          full_name: auth.user.user_metadata?.full_name ?? "",
          email: auth.user.email ?? "",
          phone_number: null,
          avatar_url: null,
          avatar_signed_url: null,
          role: "user",
          created_at: auth.user.created_at,
          updated_at: auth.user.created_at,
        },
    settings: settings ?? {
      notification_preferences: { safety_alerts: true, email_summaries: false },
      privacy_preferences: {
        mask_patient_names: false,
        reduced_motion_3d: false,
      },
    },
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = ProfilePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const profilePatch: Record<string, unknown> = {};
  if (parsed.data.full_name !== undefined) {
    profilePatch.full_name = parsed.data.full_name;
  }
  if (parsed.data.phone_number !== undefined) {
    profilePatch.phone_number = parsed.data.phone_number;
  }
  if (parsed.data.avatar_url !== undefined) {
    profilePatch.avatar_url = parsed.data.avatar_url;
  }

  if (Object.keys(profilePatch).length > 0) {
    const { error: profErr } = await auth.supabase
      .from("profiles")
      .upsert(
        {
          id: auth.user.id,
          email: auth.user.email ?? "",
          ...profilePatch,
        },
        { onConflict: "id" }
      );

    if (profErr) {
      return NextResponse.json(
        { error: `Failed to update profile: ${profErr.message}` },
        { status: 500 }
      );
    }
  }

  if (
    parsed.data.notification_preferences !== undefined ||
    parsed.data.privacy_preferences !== undefined
  ) {
    const settingsPatch: Record<string, unknown> = { user_id: auth.user.id };
    if (parsed.data.notification_preferences !== undefined) {
      settingsPatch.notification_preferences =
        parsed.data.notification_preferences;
    }
    if (parsed.data.privacy_preferences !== undefined) {
      settingsPatch.privacy_preferences = parsed.data.privacy_preferences;
    }

    const { error: setErr } = await auth.supabase
      .from("user_settings")
      .upsert(settingsPatch, { onConflict: "user_id" });

    if (setErr) {
      return NextResponse.json(
        { error: `Failed to update settings: ${setErr.message}` },
        { status: 500 }
      );
    }
  }

  await auth.supabase.from("activity_logs").insert({
    user_id: auth.user.id,
    prescription_id: null,
    activity_type: "profile_updated",
    description: "Updated account profile or preferences",
  });

  return GET();
}

export async function DELETE() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SECRET_KEY is required on the server to delete an authentication account.",
      },
      { status: 503 }
    );
  }

  // Delete user's private storage files first
  const { data: rxFiles } = await auth.supabase.storage
    .from("prescription-images")
    .list(auth.user.id);
  if (rxFiles && rxFiles.length > 0) {
    await auth.supabase.storage
      .from("prescription-images")
      .remove(rxFiles.map((f) => `${auth.user.id}/${f.name}`));
  }

  const { data: avatarFiles } = await auth.supabase.storage
    .from("avatars")
    .list(auth.user.id);
  if (avatarFiles && avatarFiles.length > 0) {
    await auth.supabase.storage
      .from("avatars")
      .remove(avatarFiles.map((f) => `${auth.user.id}/${f.name}`));
  }

  const { error: delErr } = await adminClient.auth.admin.deleteUser(
    auth.user.id
  );

  if (delErr) {
    return NextResponse.json(
      { error: `Failed to delete user account: ${delErr.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
