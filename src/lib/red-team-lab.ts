import { isPrivateLabAddress } from "./atomic";

/** Scope confirmed for this local runner; never automatically retarget it. */
export const CONFIRMED_LAB_TARGET = "192.168.29.74";

export function canUseLocalRunner(target: string): boolean {
  return isPrivateLabAddress(target) && target.trim() === CONFIRMED_LAB_TARGET;
}
