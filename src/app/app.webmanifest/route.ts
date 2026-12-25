import { manifestResponse } from "@/lib/manifest";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  return manifestResponse(site.name, "/");
}
