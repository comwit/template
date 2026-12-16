import { trackUpdateSafety } from "./update-safety";

/** No notification or polling: activate and refresh at safe foreground boundaries. */
export function setupServiceWorkerUpdates(registration: ServiceWorkerRegistration) {
  let stopped = false;
  let checking = false;
  let applying = false;
  let reloaded = false;
  let refreshPending = false;
  let refreshing = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancelMessage: (() => void) | undefined;
  const tracked = new Map<ServiceWorker, () => void>();
  const abort = new AbortController();
  const available = () => !stopped && !reloaded && navigator.onLine !== false;
  const foreground = () => available() && document.visibilityState === "visible";
  const schedule = () => {
    if (!available() || timer !== undefined || (!registration.waiting && !refreshPending)) return;
    timer = setTimeout(() => { timer = undefined; void apply(); if (refreshPending) void refresh(); }, 250);
  };
  const channel = typeof BroadcastChannel === "undefined" ? undefined : new BroadcastChannel("comwit-update-safety");
  if (channel) channel.onmessage = schedule;
  const safety = trackUpdateSafety(() => {
    if (!registration.waiting && !refreshPending) return;
    channel?.postMessage("changed");
    schedule();
  });

  const refresh = async () => {
    if (!foreground() || !safety.safe() || refreshing || registration.waiting || registration.installing) return;
    refreshing = true;
    const request = new AbortController();
    const cancel = () => request.abort();
    abort.signal.addEventListener("abort", cancel, { once: true });
    const timeout = setTimeout(cancel, 5000);
    try {
      const response = await fetch("/version.json", { cache: "no-store", signal: request.signal });
      if (!response.ok) return;
      const { version } = await response.json();
      const current = process.env.NEXT_PUBLIC_COMWIT_APP_VERSION;
      if (!current || typeof version !== "string" || !version.trim()) return;
      refreshPending = version !== current;
      if (!refreshPending) return;
      if (!foreground() || !safety.safe() || registration.waiting || registration.installing) return;
      // A stale proxy/document must not cause a refresh loop across page loads.
      const key = "comwit-auto-update-version";
      if (window.sessionStorage.getItem(key) === version) return;
      window.sessionStorage.setItem(key, version);
      reloaded = true;
      window.location.reload();
    } catch {
      // Offline, invalid responses, unavailable storage: preserve the running page.
    } finally {
      refreshing = false;
      clearTimeout(timeout);
      abort.signal.removeEventListener("abort", cancel);
    }
  };

  const apply = async () => {
    const waiting = registration.waiting;
    if (!foreground() || applying || !safety.safe()) return;
    if (!waiting) return;
    applying = true;
    const channel = new MessageChannel();
    try {
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(() => resolve(), 5000);
        cancelMessage = () => {
          clearTimeout(timeout);
          channel.port1.close();
          channel.port2.close();
          resolve();
        };
        channel.port1.onmessage = () => resolve();
        waiting.postMessage({ type: "COMWIT_AUTO_UPDATE" }, [channel.port2]);
      });
    } catch {
      // Retry on the next foreground/online/safety event, never in a tight loop.
    } finally {
      cancelMessage?.();
      cancelMessage = undefined;
      applying = false;
    }
  };
  const message = (event: MessageEvent) => {
    if (event.data?.type === "COMWIT_CAN_UPDATE") event.ports[0]?.postMessage(available() && safety.safe());
  };
  const check = async () => {
    if (!foreground() || checking) return;
    checking = true;
    try {
      await registration.update();
      await apply();
      await refresh();
    } catch {
      // Keep current caches and content after failed installs or offline checks.
    } finally { checking = false; }
  };
  const changed = () => { refreshPending = true; void refresh(); };
  const trackInstalling = () => {
    const worker = registration.installing;
    if (!worker || tracked.has(worker)) return;
    const state = () => {
      if (worker.state !== "installed" && worker.state !== "redundant") return;
      worker.removeEventListener("statechange", state);
      tracked.delete(worker);
      void apply();
    };
    tracked.set(worker, state);
    worker.addEventListener("statechange", state);
    state();
  };
  // A previously activated worker may already control a stale tab on mount.
  navigator.serviceWorker.addEventListener("message", message);
  navigator.serviceWorker.addEventListener("controllerchange", changed);
  registration.addEventListener("updatefound", trackInstalling);
  window.addEventListener("focus", check);
  window.addEventListener("online", check);
  window.addEventListener("popstate", check);
  document.addEventListener("visibilitychange", check);
  trackInstalling();
  void apply();
  void refresh();
  return () => {
    stopped = true;
    abort.abort();
    clearTimeout(timer);
    cancelMessage?.();
    safety.stop();
    channel?.close();
    navigator.serviceWorker.removeEventListener("message", message);
    navigator.serviceWorker.removeEventListener("controllerchange", changed);
    registration.removeEventListener("updatefound", trackInstalling);
    window.removeEventListener("focus", check);
    window.removeEventListener("online", check);
    window.removeEventListener("popstate", check);
    document.removeEventListener("visibilitychange", check);
    for (const [worker, listener] of tracked) worker.removeEventListener("statechange", listener);
    tracked.clear();
  };
}
