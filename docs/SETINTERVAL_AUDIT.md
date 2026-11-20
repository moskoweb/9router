# setInterval audit (fase 2)

Full `grep -rn setInterval src/` inventory and the visibility-pause decision for each call site.

## Paused when `document.hidden` (fixed in this phase)

Network-polling intervals with no user-visible countdown — safe to skip while tab is backgrounded.

- `src/shared/components/RequestLogger.js` — 3s log poll.
- `src/app/(dashboard)/dashboard/providers/components/ModelAvailabilityBadge.js` — 30s model-availability poll.
- `src/app/(dashboard)/dashboard/providers/[id]/page.js` — 15s quota-window poll (guard lives inside `refresh()` itself, not wrapped around `setInterval`, so the literal `setInterval(refresh, 15000)` call site stays intact for `tests/unit/provider-account-strategy-ui.test.js`, which string-matches it and also `vm`-executes the effect body without a `document` global — hence the `typeof document !== "undefined"` guard).

## Already pausing (no change needed)

- `src/app/(dashboard)/dashboard/endpoint/EndpointPageClient.js` — both intervals already guard on `document.hidden` plus a `visibilitychange` listener.
- `src/app/(dashboard)/dashboard/usage/components/ProviderLimits/index.js` — auto-refresh + countdown intervals already clear/restart on `visibilitychange`.

## Left as-is — critical / low-value to pause (documented)

- `.../providers/[id]/CooldownTimer.js`, `.../ConnectionRow.js`, `.../providers/components/ConnectionsCard.js` (`CooldownTimer`/`ConnectionRow` cooldown ticks) — **visible countdown the user reads directly**; pausing would show a stale number on refocus. Comment added on `CooldownTimer.js`.
- `src/shared/components/Sidebar.js` — shutdown countdown after a manual update; user must see it tick to know when the server restarts.
- `src/app/login/page.js` — rate-limit retry countdown; user-visible, short-lived.
- `.../providers/components/WebLoginButton.js`, `src/shared/components/XiaomiMimoAuthModal.js` — polling an external OAuth popup the user may be actively filling in; the dashboard tab is legitimately `document.hidden` mid-flow, so pausing would break the login. Comments added at each call site.
- `src/app/landing/components/FlowAnimation.js`, `.../usage/components/ProviderTopology.js` (tick) — pure local state/animation, no network or DB cost; nothing to gain from pausing.
- `src/shared/services/accountQuotaWindows.js`, `quotaAutoPing.js`, `initializeApp.js`, `sse/services/backgroundTokenRefresh.js` — server-side background services (no `document`, run regardless of any browser tab). Token refresh in particular must keep running even with no dashboard open.
- `src/lib/oauth/services/*.js`, `src/lib/oauth/utils/server.js`, `src/lib/oauth/utils/banner.js` — CLI/Node-side OAuth flows (no browser `document`).
- `src/lib/db/adapters/{bun,better,node}SqliteAdapter.js` — server-side WAL checkpoint timers.
- `src/lib/tunnel/tailscale/tailscale.js` — server-side tunnel status poll.
- `src/app/api/usage/stream/route.js`, `src/app/api/translator/console-logs/stream/route.js` — server-side SSE keepalive pings, not browser code.
