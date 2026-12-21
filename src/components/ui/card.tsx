"use client";

import { WindowFrame } from "./window-frame";
import type { WindowFrameProps } from "./window-frame";

export function Card(props: WindowFrameProps) {
  return <WindowFrame {...props} />;
}
