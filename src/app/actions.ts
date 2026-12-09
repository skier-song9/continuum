"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const kinds = ["idea", "question", "hypothesis", "observation", "interpretation", "decision"] as const;
const statuses = ["active", "on_hold", "resolved", "archived"] as const;
const evidenceTypes = ["url", "document", "conversation", "observation", "other"] as const;
const evidenceRelationships = ["supports", "challenges", "context"] as const;
const connectionRelationships = ["supports", "challenges", "refines", "derives_from", "related_to", "duplicates"] as const;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

  if (!uuidPattern.test(id) || !title || title.length > 200) {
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

export async function addEvidence(formData: FormData) {
  const { supabase } = await requireUser();
  const thoughtId = String(formData.get("thought_id") ?? "");
  const description = String(formData.get("description") ?? "").trim();
  const sourceTitle = String(formData.get("source_title") ?? "").trim();
  const sourceUrl = String(formData.get("source_url") ?? "").trim();
  const sourceTypeValue = String(formData.get("source_type") ?? "other");
  const relationshipValue = String(formData.get("relationship") ?? "context");
  const interpretation = String(formData.get("interpretation") ?? "").trim();
  const sourceType = evidenceTypes.includes(sourceTypeValue as (typeof evidenceTypes)[number]) ? sourceTypeValue : "other";
  const relationship = evidenceRelationships.includes(relationshipValue as (typeof evidenceRelationships)[number]) ? relationshipValue : "context";

  if (!uuidPattern.test(thoughtId) || !description || description.length > 5000 ||
      sourceTitle.length > 300 || interpretation.length > 3000) {
    redirect(`/thoughts/${thoughtId}?error=invalid-evidence`);
  }
  if (sourceUrl) {
    try {
      const parsed = new URL(sourceUrl);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Unsupported URL scheme");
    } catch {
      redirect(`/thoughts/${thoughtId}?error=invalid-evidence-url`);
    }
  }

  const { error } = await supabase.rpc("add_evidence_to_thought", {
    p_thought_id: thoughtId,
    p_description: description,
    p_source_title: sourceTitle,
    p_source_url: sourceUrl,
    p_source_type: sourceType,
    p_relationship: relationship,
    p_interpretation: interpretation,
  });

  if (error) redirect(`/thoughts/${thoughtId}?error=evidence-save-failed`);
  revalidatePath(`/thoughts/${thoughtId}`);
  redirect(`/thoughts/${thoughtId}?evidence=added`);
}

export async function addThoughtConnection(formData: FormData) {
  const { supabase, user } = await requireUser();
  const thoughtId = String(formData.get("thought_id") ?? "");
  const targetThoughtId = String(formData.get("target_thought_id") ?? "");
  const relationshipValue = String(formData.get("relationship") ?? "related_to");
  const note = String(formData.get("note") ?? "").trim();
  const relationship = connectionRelationships.includes(relationshipValue as (typeof connectionRelationships)[number]) ? relationshipValue : "related_to";

  if (!uuidPattern.test(thoughtId) || !uuidPattern.test(targetThoughtId) ||
      thoughtId === targetThoughtId || note.length > 2000) {
    redirect(`/thoughts/${thoughtId}?error=invalid-connection`);
  }

  const { error } = await supabase.from("thought_connections").insert({
    user_id: user.id,
    source_thought_id: thoughtId,
    target_thought_id: targetThoughtId,
    relationship,
    note,
  });

  if (error) redirect(`/thoughts/${thoughtId}?error=connection-save-failed`);
  revalidatePath(`/thoughts/${thoughtId}`);
  revalidatePath(`/thoughts/${targetThoughtId}`);
  redirect(`/thoughts/${thoughtId}?connection=added`);
}
