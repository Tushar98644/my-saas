// The few Chrome extension APIs Otto uses, typed here instead of pulling in @types/chrome.

type Tab = { id?: number; url?: string };
export type MessageSender = {
  tab?: Tab;
  frameId?: number;
  url?: string;
  origin?: string;
  id?: string;
};
type StorageChange = { oldValue?: unknown; newValue?: unknown };

export type RegisteredScript = {
  id: string;
  matches?: string[];
  excludeMatches?: string[];
  js?: string[];
  runAt?: "document_start" | "document_end" | "document_idle";
  allFrames?: boolean;
  persistAcrossSessions?: boolean;
};

type Event<Listener> = {
  addListener(listener: Listener): void;
  removeListener(listener: Listener): void;
};

type StorageArea = {
  get(keys: string | string[] | null): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
};

export interface ChromeApi {
  runtime: {
    id: string;
    getURL(path: string): string;
    getManifest(): { version: string };
    sendMessage(message: unknown): Promise<unknown>;
    onMessage: Event<
      (
        message: unknown,
        sender: MessageSender,
        sendResponse: (response: unknown) => void,
      ) => boolean | void
    >;
    onInstalled: Event<(details: { reason: string }) => void>;
    onStartup: Event<() => void>;
  };
  permissions: {
    contains(permissions: { origins: string[] }): Promise<boolean>;
    request(permissions: { origins: string[] }): Promise<boolean>;
    onAdded: Event<(permissions: { origins?: string[] }) => void>;
    onRemoved: Event<(permissions: { origins?: string[] }) => void>;
  };
  windows: {
    create(options: {
      url: string;
      type: "popup" | "normal";
      width: number;
      height: number;
      focused?: boolean;
    }): Promise<unknown>;
  };
  storage: {
    local: StorageArea;
    // Kept in memory for the browser session only: forms filled, waiting for their thank-you page.
    session: StorageArea;
    onChanged: Event<(changes: Record<string, StorageChange>, area: string) => void>;
  };
  tabs: {
    create(properties: { url: string; active?: boolean; openerTabId?: number }): Promise<Tab>;
    sendMessage(tabId: number, message: unknown, options?: { frameId?: number }): Promise<unknown>;
    onRemoved: Event<(tabId: number) => void>;
  };
  action: { onClicked: Event<(tab: Tab) => void> };
  scripting: {
    executeScript(injection: {
      target: { tabId: number; allFrames?: boolean; frameIds?: number[] };
      files: string[];
    }): Promise<unknown[]>;
    executeScript<A extends unknown[], R>(injection: {
      target: { tabId: number; allFrames?: boolean; frameIds?: number[] };
      func: (...args: A) => R;
      args: A;
    }): Promise<{ result?: R }[]>;
    registerContentScripts(scripts: RegisteredScript[]): Promise<void>;
    getRegisteredContentScripts(filter?: { ids?: string[] }): Promise<RegisteredScript[]>;
    unregisterContentScripts(filter?: { ids?: string[] }): Promise<void>;
  };
}

export const chrome = (globalThis as unknown as { chrome: ChromeApi }).chrome;
