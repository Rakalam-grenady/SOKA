import { createClient } from "@/lib/supabase/client";

function createFileId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  const values = new Uint32Array(4);
  globalThis.crypto?.getRandomValues(values);
  const randomPart = Array.from(values, (value) => value.toString(16).padStart(8, "0")).join("");

  return `${Date.now().toString(16)}-${randomPart || Math.random().toString(16).slice(2)}`;
}

export async function uploadPlayerPhoto(file: File, teamId: string) {
  const supabase = createClient();

  if (!file.type.startsWith("image/")) {
    return { success: false, error: "Le fichier doit etre une image" };
  }

  if (file.size > 5 * 1024 * 1024) {
    return { success: false, error: "L'image ne doit pas depasser 5MB" };
  }

  const extension = file.name.split(".").pop() || "jpg";
  const fileName = `${createFileId()}.${extension}`;
  const filePath = `players/${teamId}/${fileName}`;

  const { error } = await supabase.storage
    .from("player-photos")
    .upload(filePath, file, { upsert: false });

  if (error) {
    return { success: false, error: error.message };
  }

  const { data } = supabase.storage
    .from("player-photos")
    .getPublicUrl(filePath);

  return { success: true, data: { url: data.publicUrl, path: filePath } };
}
