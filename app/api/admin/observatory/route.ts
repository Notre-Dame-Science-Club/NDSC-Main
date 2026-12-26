import { requireAdmin } from "@/lib/api/admin-auth";
import { apiError, apiOk } from "@/lib/api/response";
import { supabaseAdmin } from "@/lib/supabase";
import { settingsKey, defaults, parseDesign } from "@/lib/observatory";
import { revalidatePath } from "next/cache";

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const {data,error} = await supabaseAdmin.from("homepage_settings").select("value").eq("key",settingsKey).maybeSingle();
  if (error) return apiError(error,500);
  return apiOk(parseDesign(data?.value) ?? defaults);
}

export async function PUT(req: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const design = parseDesign(await req.text());
  if (!design) return apiError("Check the dates, media URLs, lengths and chapter order.",400);
  const { error } = await supabaseAdmin.from("homepage_settings").upsert({
    key:settingsKey, value:JSON.stringify(design), updated_at:new Date().toISOString()
  },{onConflict:"key"});
  if (error) return apiError(error,500);
  revalidatePath("/");
  return apiOk(design);
}
