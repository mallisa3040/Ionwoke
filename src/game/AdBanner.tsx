import { adClient, adSlot, ADMOB_TEST_BANNER_UNIT } from "./ads";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdBanner() {
  const client = adClient();
  const slot = adSlot();

  return (
    <aside
      id="ad-banner-slot"
      data-ad-format="banner"
      data-admob-unit={slot}
      data-admob-test-unit={ADMOB_TEST_BANNER_UNIT}
      className="relative z-20 flex h-[var(--ad-banner-h)] shrink-0 items-center justify-center border-t border-border bg-ad pb-[env(safe-area-inset-bottom)]"
      aria-label="Advertisement"
    >
      {client ? <LiveSlot client={client} slot={slot} /> : <TestCreative unit={slot} />}
    </aside>
  );
}

function LiveSlot({ client, slot }: { client: string; slot: string }) {
  return (
    <ins
      className="adsbygoogle block h-[50px] w-full max-w-[320px]"
      style={{ display: "block" }}
      data-ad-client={client}
      data-ad-slot={slot}
      data-ad-format="horizontal"
      data-full-width-responsive="false"
    />
  );
}

function TestCreative({ unit }: { unit: string }) {
  return (
    <div className="flex h-[50px] w-full max-w-[728px] items-center gap-3 overflow-hidden bg-surface-2 px-3">
      <span className="shrink-0 rounded-sm bg-gold px-1.5 py-0.5 font-display text-[10px] font-bold tracking-wider text-bg">
        AD
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-xs font-semibold tracking-wide text-fg">AdMob test banner</p>
        <p className="truncate text-[10px] text-muted">{unit}</p>
      </div>
      <span className="hidden shrink-0 text-[10px] text-muted sm:block">Anchored · 50dp · canvas clear</span>
    </div>
  );
}
