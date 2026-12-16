/** Unknown/legacy clients are conservative: never interrupt unconfirmed work. */
function ready(client: Client) {
  return new Promise<boolean>((resolve) => {
    const channel = new MessageChannel();
    const finish = (safe: boolean) => {
      clearTimeout(timeout);
      channel.port1.close();
      channel.port2.close();
      resolve(safe);
    };
    const timeout = setTimeout(() => finish(false), 1500);
    channel.port1.onmessage = (event) => finish(event.data === true);
    try { client.postMessage({ type: "COMWIT_CAN_UPDATE" }, [channel.port2]); }
    catch { finish(false); }
  });
}

export async function activateUpdate(scope: ServiceWorkerGlobalScope, sourceId: string, automatic = false) {
  const windows = await scope.clients.matchAll({ type: "window", includeUncontrolled: true });
  const clients = windows.filter((client) => client.url.startsWith(scope.registration.scope));
  if (!clients.some(client => client.id === sourceId)) return "blocked";
  // Retain the old explicit button protocol for the first upgrade from legacy pages.
  if (!(clients.length === 1 && !automatic)) {
    const approvals = await Promise.all(clients.map(ready));
    if (!approvals.every(Boolean)) return "blocked";
    const current = await scope.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (current.some(client => client.url.startsWith(scope.registration.scope) && !clients.some(known => known.id === client.id))) return "blocked";
  }
  await scope.skipWaiting();
  return "activating";
}
