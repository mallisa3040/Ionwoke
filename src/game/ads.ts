/** AdMob / Play-store banner config.
 *
 * Play Store apps must use AdMob (not AdSense). This web build reserves a
 * native-height strip so the canvas is never covered. Swap TEST ids for
 * production units when packaging with TWA / Capacitor.
 *
 * Official Google test banner unit:
 *   ca-app-pub-3940256099942544/6300978111
 *
 * Optional env (set at build time, VITE_ prefix):
 *   VITE_ADSENSE_CLIENT  — web fallback publisher (AdSense)
 *   VITE_ADSENSE_SLOT    — web fallback slot
 *   VITE_ADMOB_BANNER_UNIT — native wrapper reads this from the DOM
 */
export const ADMOB_TEST_BANNER_UNIT = "ca-app-pub-3940256099942544/6300978111";
export const ADMOB_TEST_APP_ID = "ca-app-pub-3940256099942544~3347511713";

/** Standard banner content height in CSS pixels (anchored adaptive ~50dp). */
export const AD_BANNER_CONTENT_PX = 50;
/** Reserved strip including padding — game layout must keep this clear. */
export const AD_BANNER_STRIP_PX = 60;

export function adClient(): string | undefined {
  const v = import.meta.env.VITE_ADSENSE_CLIENT as string | undefined;
  return v && v.length > 8 ? v : undefined;
}

export function adSlot(): string {
  const v = import.meta.env.VITE_ADSENSE_SLOT as string | undefined;
  if (v && v.length > 2) return v;
  const native = import.meta.env.VITE_ADMOB_BANNER_UNIT as string | undefined;
  return native && native.length > 4 ? native : ADMOB_TEST_BANNER_UNIT;
}
