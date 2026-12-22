/** One database connection per process listens for chat events and hands them to every open stream. */
import { Client } from "pg";

export type ChatEvent = { chatId: number; owner: string; kind: "message" | "handoff" | "state" };

type State = {
  url: string;
  client: Client | null;
  handlers: Set<(event: ChatEvent) => void>;
  resyncs: Set<() => void>;
  /** True once the first LISTEN worked, so a later one means a gap in what we heard. */
  listened: boolean;
  online: Map<string, number>;
  ready: Promise<void>;
  retry: ReturnType<typeof setTimeout> | null;
  delay: number;
};

const globalForBus = globalThis as unknown as { chatBusState?: State };

function isEvent(value: unknown): value is ChatEvent {
  const event = value as ChatEvent;
  return typeof event?.chatId === "number" && typeof event.owner === "string" && typeof event.kind === "string";
}

function connect(state: State) {
  const client = new Client({ connectionString: state.url, connectionTimeoutMillis: 3000, keepAlive: true });
  state.client = client;
  let lost = false;
  const lose = () => {
    if (lost || state.client !== client) return;
    lost = true;
    state.client = null;
    client.end().catch(() => {});
    if (state.handlers.size === 0) return;
    // Streams are told to catch up once the listening is back.
    state.retry = setTimeout(() => {
      state.retry = null;
      if (state.handlers.size) connect(state);
    }, state.delay);
    state.delay = Math.min(state.delay * 2, 30_000);
  };
  client.on("error", (error) => {
    console.error("Chat listener lost", error);
    lose();
  });
  client.on("end", lose);
  client.on("notification", (message) => {
    try {
      const event: unknown = JSON.parse(message.payload ?? "");
      if (isEvent(event)) state.handlers.forEach((handler) => handler(event));
    } catch (error) {
      console.error("Bad chat event", error);
    }
  });
  state.ready = client
    .connect()
    .then(() => client.query("LISTEN chat"))
    .then(() => {
      state.delay = 1000;
      // Events fired while we were not listening are gone; open streams read what they missed.
      if (state.listened) state.resyncs.forEach((resync) => resync());
      state.listened = true;
    })
    .catch((error) => {
      console.error("Could not listen for chat events", error);
      lose();
    });
}

function stop(state: State) {
  state.listened = false;
  if (state.retry) clearTimeout(state.retry);
  state.retry = null;
  const client = state.client;
  state.client = null;
  client?.end().catch(() => {});
}

export function chatBus(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("Missing or invalid settings: DATABASE_URL");
  const existing = globalForBus.chatBusState;
  // `resyncs` is missing on a listener made by older code, which a dev server reload can leave behind.
  if (!existing || existing.url !== url || !existing.resyncs) {
    if (existing) stop(existing);
    globalForBus.chatBusState = { url, client: null, handlers: new Set(), resyncs: new Set(), listened: false, online: new Map(), ready: Promise.resolve(), retry: null, delay: 1000 };
  }
  const state = globalForBus.chatBusState as State;
  return {
    /** `onResync` runs after a lost connection is back: read again what you may have missed. */
    subscribe(handler: (event: ChatEvent) => void, onResync?: () => void): () => void {
      state.handlers.add(handler);
      if (onResync) state.resyncs.add(onResync);
      if (!state.client && !state.retry) connect(state);
      return () => {
        state.handlers.delete(handler);
        if (onResync) state.resyncs.delete(onResync);
        if (state.handlers.size === 0) stop(state);
      };
    },
    /** Resolves once the connection is listening. */
    ready: () => state.ready,
    isListening: () => state.client !== null,
    /** Marks one open stream for this owner until the returned function is called. */
    track(owner: string): () => void {
      state.online.set(owner, (state.online.get(owner) ?? 0) + 1);
      let released = false;
      return () => {
        if (released) return;
        released = true;
        const left = (state.online.get(owner) ?? 1) - 1;
        if (left > 0) state.online.set(owner, left);
        else state.online.delete(owner);
      };
    },
    isOnline: (owner: string) => (state.online.get(owner) ?? 0) > 0,
  };
}
