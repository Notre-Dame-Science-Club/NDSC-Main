import { supabaseAdmin } from "@/lib/supabase";
import { defaults, parseDesign, settingsKey } from "@/lib/observatory";
import NDSCBot from "@/components/NDSCBot";
import Experience from "./_components/home2/Experience";
import "./_components/home2/home2.css";
import "./_components/home2/observatory.css";

export const revalidate = 300;

export default async function HomePage() {
  let design = defaults;
  try {
    const {data} = await supabaseAdmin.from("homepage_settings").select("value").eq("key",settingsKey).maybeSingle();
    design = parseDesign(data?.value) ?? defaults;
  } catch {
    // An unavailable settings store should never block public content.
  }
  return <><Experience design={design}/><NDSCBot/></>;
}
