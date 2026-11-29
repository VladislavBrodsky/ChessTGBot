import { apiFetch } from "./api";

interface TelemetryEvent {
  event_type: string;
  event_data?: any;
}

let eventBuffer: TelemetryEvent[] = [];
let flushTimeout: ReturnType<typeof setTimeout> | null = null;
let flushInFlight: Promise<void> | null = null;

const FLUSH_INTERVAL_MS = 10000; // Flush every 10 seconds
const MAX_BUFFER_SIZE = 10;
const MAX_PENDING_EVENTS = 100;

function scheduleFlush() {
  if (flushTimeout) return;
  flushTimeout = setTimeout(() => { void flushTelemetry(); }, FLUSH_INTERVAL_MS);
}

export const logTelemetryEvent = (eventType: string, eventData?: any) => {
  const event: TelemetryEvent = {
    event_type: eventType,
    event_data: eventData || {},
  };

  eventBuffer.push(event);
  if (eventBuffer.length > MAX_PENDING_EVENTS) eventBuffer.shift();

  // Deposit steps are sparse and often followed by leaving the Mini App.
  if (eventType.startsWith('deposit_') || eventBuffer.length >= MAX_BUFFER_SIZE) {
    void flushTelemetry();
    return;
  }

  scheduleFlush();
};

export const flushTelemetry = async () => {
  if (flushInFlight) return flushInFlight;
  if (flushTimeout) {
    clearTimeout(flushTimeout);
    flushTimeout = null;
  }

  if (eventBuffer.length === 0) {
    return;
  }

  const events = eventBuffer.splice(0, MAX_BUFFER_SIZE);
  flushInFlight = (async () => {
    try {
      const response = await apiFetch("/api/v1/telemetry/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events }),
        keepalive: true,
      });
      if (!response.ok) throw new Error(`Telemetry rejected: ${response.status}`);
    } catch (err) {
      // Preserve the batch for a later attempt. Telemetry must never block play.
      eventBuffer = [...events, ...eventBuffer].slice(-MAX_PENDING_EVENTS);
      console.error("Failed to flush telemetry logs to server:", err);
    } finally {
      flushInFlight = null;
      if (eventBuffer.length) scheduleFlush();
    }
  })();
  return flushInFlight;
};

// Send queued events when the Mini App is backgrounded or closed.
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => { void flushTelemetry(); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === 'hidden') void flushTelemetry();
  });
}
