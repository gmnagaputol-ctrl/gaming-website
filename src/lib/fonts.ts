import type { CSSProperties } from 'react';

const pressStart2p =
  "'Press Start 2P', 'Courier New', monospace";
const vt323 = "'VT323', 'Courier New', monospace";

export const fonts: Record<string, CSSProperties> = {
  display: { fontFamily: pressStart2p },
  body: { fontFamily: vt323 },
};

export { pressStart2p, vt323 };
