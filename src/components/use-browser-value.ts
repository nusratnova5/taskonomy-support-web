"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** A value only the browser knows and that never changes. `server` stands in until the page is in the browser. */
export const useBrowserValue = <T>(browser: () => T, server: () => T): T => useSyncExternalStore(never, browser, server);
