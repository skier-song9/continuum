"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const kinds = ["idea", "question", "hypothesis", "observation", "interpretation", "decision"] as const;
const statuses = ["active", "on_hold", "resolved", "archived"] as const;

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function createThought(formData: FormData) {
  const { supabase, user } = await requireUser();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const requestedKind = String(formData.get("kind") ?? "idea");
  const kind = kinds.includes(requestedKind as (typeof kinds)[number]) ? requestedKind : "idea";

  if (!title || title.length > 200) redirect("/thoughts/new?error=invalid-title");

  const { data, error } = await supabase
    .from("thoughts")
    .insert({ user_id: user.id, title, body, kind })
    .select("id")
    .single();

  if (error || !data) redirect("/thoughts/new?error=save-failed");
  revalidatePath("/thoughts");
  redirect(`/thoughts/${data.id}`);
}

export async function updateThought(formData: FormData) {
  const { supabase, user } = await requireUser();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const requestedStatus = String(formData.get("status") ?? "active");
  const status = statuses.includes(requestedStatus as (typeof statuses)[number]) ? requestedStatus : "active";

  if (!/^[0-9a-f-]{36}$/i.test(id) || !title || title.length > 200) {
    redirect("/thoughts?error=invalid-update");
  }

  const { error } = await supabase
    .from("thoughts")
    .update({
      title,
      body,
      status,
      archived_at: status === "archived" ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) redirect(`/thoughts/${id}?error=save-failed`);
  revalidatePath("/thoughts");
  revalidatePath(`/thoughts/${id}`);
  redirect(`/thoughts/${id}?saved=1`);
}
