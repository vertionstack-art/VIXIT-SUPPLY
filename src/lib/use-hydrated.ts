"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** true só no navegador, depois da hidratação. Evita divergência com o carrinho salvo. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
