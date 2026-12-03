import { defaultLocale } from "@/lib/i18n/config";

export function GET() {
  return new Response(null, { status: 307, headers: { Location: `/${defaultLocale}` } });
}
