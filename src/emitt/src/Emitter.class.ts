// Import Internal Dependencies
import type {
  EventMap,
  TypedEventEmitter
} from "./types.ts";

type RawListener = ((...args: any[]) => void) & {
  listener?: (...args: any[]) => void;
};
interface ListenerGroup {
  listeners: RawListener[];
  depth: number;
}
type ListenerSlot = RawListener | ListenerGroup;

const kDefaultMaxListeners = 10;

export class Emitter<
  Events extends EventMap = Record<string | symbol, (...args: any[]) => void>
> implements TypedEventEmitter<Events> {
  #events: Record<string | symbol, ListenerSlot> = Object.create(null);
  #maxListeners = kDefaultMaxListeners;

  #writableListeners(event: string | symbol, group: ListenerGroup): RawListener[] {
    if (group.depth === 0) {
      return group.listeners;
    }

    // Active emissions keep their snapshot. Nested emits see the new group.
    const listeners = group.listeners.slice();
    this.#events[event] = { listeners, depth: 0 };

    return listeners;
  }

  #addListener(
    event: string | symbol,
    listener: RawListener,
    prepend: boolean
  ): this {
    const existing = this.#events[event];
    let count = 1;

    if (existing === undefined) {
      this.#events[event] = listener;
    }
    else if (typeof existing === "function") {
      this.#events[event] = {
        listeners: prepend ? [listener, existing] : [existing, listener],
        depth: 0
      };
      count = 2;
    }
    else {
      const listeners = this.#writableListeners(event, existing);
      count = prepend ? listeners.unshift(listener) : listeners.push(listener);
    }

    if (this.#maxListeners > 0 && count > this.#maxListeners) {
      console.warn(
        `[Emitter] Possible memory leak detected: ${count} listeners added for event "${String(event)}". ` +
        "Use setMaxListeners() to increase the limit."
      );
    }

    return this;
  }

  #wrapOnce(
    event: string | symbol,
    listener: RawListener
  ): RawListener {
    const wrapped: RawListener = (...args: any[]) => {
      this.#removeListener(event, wrapped);
      listener(...args);
    };
    wrapped.listener = listener;

    return wrapped;
  }

  #removeListener(
    event: string | symbol,
    listener: RawListener
  ): void {
    const existing = this.#events[event];
    if (existing === undefined) {
      return;
    }

    if (typeof existing === "function") {
      if (
        existing === listener ||
        existing.listener === listener
      ) {
        delete this.#events[event];
      }

      return;
    }

    const { listeners } = existing;
    for (let i = 0; i < listeners.length; i++) {
      const fn = listeners[i];
      if (fn !== listener && fn.listener !== listener) {
        continue;
      }

      if (listeners.length === 2) {
        this.#events[event] = listeners[1 - i];
      }
      else {
        const writable = this.#writableListeners(event, existing);
        for (let j = i + 1; j < writable.length; j++) {
          writable[j - 1] = writable[j];
        }
        writable.pop();
      }

      return;
    }
  }

  addListener<E extends keyof Events>(
    event: E,
    listener: Events[E]
  ): this {
    return this.#addListener(
      event as string | symbol,
      listener as unknown as RawListener,
      false
    );
  }

  on<E extends keyof Events>(
    event: E,
    listener: Events[E]
  ): this {
    return this.addListener(event, listener);
  }

  subscribe<E extends keyof Events>(
    event: E,
    listener: Events[E]
  ): () => void {
    function wrapped(...args: Parameters<Events[E]>): void {
      listener(...args);
    }
    wrapped.listener = listener;
    this.#addListener(event as string | symbol, wrapped, false);

    let active = true;

    return () => {
      if (active) {
        active = false;
        this.#removeListener(event as string | symbol, wrapped);
      }
    };
  }

  once<E extends keyof Events>(
    event: E,
    listener: Events[E]
  ): this {
    const wrapped = this.#wrapOnce(
      event as string | symbol,
      listener as unknown as RawListener
    );

    return this.#addListener(
      event as string | symbol,
      wrapped,
      false
    );
  }

  prependListener<E extends keyof Events>(
    event: E,
    listener: Events[E]
  ): this {
    return this.#addListener(
      event as string | symbol,
      listener as unknown as RawListener,
      true
    );
  }

  prependOnceListener<E extends keyof Events>(
    event: E,
    listener: Events[E]
  ): this {
    const wrapped = this.#wrapOnce(
      event as string | symbol,
      listener as unknown as RawListener
    );

    return this.#addListener(
      event as string | symbol,
      wrapped,
      true
    );
  }

  off<E extends keyof Events>(
    event: E,
    listener: Events[E]
  ): this {
    return this.removeListener(event, listener);
  }

  removeListener<E extends keyof Events>(
    event: E,
    listener: Events[E]
  ): this {
    this.#removeListener(
      event as string | symbol,
      listener as unknown as RawListener
    );

    return this;
  }

  removeAllListeners<E extends keyof Events>(
    event?: E
  ): this {
    if (event === undefined) {
      this.#events = Object.create(null);
    }
    else {
      delete this.#events[event as string | symbol];
    }

    return this;
  }

  emit<E extends keyof Events>(
    event: E,
    ...args: Parameters<Events[E]>
  ): boolean {
    const existing = this.#events[event as string | symbol];
    if (existing === undefined) {
      return false;
    }

    if (typeof existing === "function") {
      existing(...args);
    }
    else {
      const { listeners } = existing;
      existing.depth++;
      try {
        for (let i = 0; i < listeners.length; i++) {
          const listener = listeners[i];
          listener(...args);
        }
      }
      finally {
        existing.depth--;
      }
    }

    return true;
  }

  eventNames(): (keyof Events | string | symbol)[] {
    return Reflect.ownKeys(this.#events);
  }

  rawListeners<E extends keyof Events>(
    event: E
  ): Events[E][] {
    const existing = this.#events[event as string | symbol];
    if (existing === undefined) {
      return [];
    }

    return (
      typeof existing === "function" ? [existing] : existing.listeners.slice()
    ) as Events[E][];
  }

  listeners<E extends keyof Events>(
    event: E
  ): Events[E][] {
    const existing = this.#events[event as string | symbol];
    if (existing === undefined) {
      return [];
    }

    if (typeof existing === "function") {
      return [existing.listener ?? existing] as Events[E][];
    }

    return existing.listeners.map((fn) => fn.listener ?? fn) as Events[E][];
  }

  listenerCount<E extends keyof Events>(
    event: E
  ): number {
    const existing = this.#events[event as string | symbol];
    if (existing === undefined) {
      return 0;
    }

    return typeof existing === "function" ? 1 : existing.listeners.length;
  }

  getMaxListeners(): number {
    return this.#maxListeners;
  }

  setMaxListeners(
    maxListeners: number
  ): this {
    this.#maxListeners = maxListeners;

    return this;
  }
}
