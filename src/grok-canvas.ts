export {
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
  useReducer,
  Fragment,
  type CSSProperties,
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

export function useGrokTheme() {
  return {
    kind: "dark",
    font: { family: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif", mono: "ui-monospace, SFMono-Regular, monospace" },
  };
}
