"use client";

import { useCallback, useRef, useState, useEffect } from "react";

type SheetState = "peek" | "half" | "full";

interface BottomSheetProps {
  children: React.ReactNode;
  header?: React.ReactNode;
  countLabel?: string;
}

const PEEK_HEIGHT = 72;
const HALF_RATIO = 0.5;
const FULL_RATIO = 0.9;
const DRAG_THRESHOLD = 6;

export function BottomSheet({ children, header, countLabel }: BottomSheetProps) {
  const [state, setState] = useState<SheetState>("peek");
  const [dragging, setDragging] = useState(false);
  const [translateY, setTranslateY] = useState(9999);
  const [initialized, setInitialized] = useState(false);
  const dragStartY = useRef(0);
  const dragStartTranslate = useRef(0);
  const dragMoved = useRef(false);
  const stateRef = useRef<SheetState>("peek");
  const sheetRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);

  const getSheetHeight = useCallback((): number => {
    return sheetRef.current?.offsetHeight ?? window.innerHeight * FULL_RATIO;
  }, []);

  const getHeightForState = useCallback(
    (s: SheetState): number => {
      const sheetHeight = getSheetHeight();
      const vh = window.innerHeight;
      switch (s) {
        case "peek": return Math.min(PEEK_HEIGHT, sheetHeight);
        case "half": return Math.min(vh * HALF_RATIO, sheetHeight);
        case "full": return Math.min(vh * FULL_RATIO, sheetHeight);
      }
    },
    [getSheetHeight]
  );

  const getTranslateForState = useCallback(
    (s: SheetState): number => getSheetHeight() - getHeightForState(s),
    [getSheetHeight, getHeightForState]
  );

  const snapTo = useCallback(
    (s: SheetState) => {
      stateRef.current = s;
      setState(s);
      setTranslateY(getTranslateForState(s));
    },
    [getTranslateForState]
  );

  useEffect(() => {
    setTranslateY(getTranslateForState(stateRef.current));
    setInitialized(true);
    const onResize = () => setTranslateY(getTranslateForState(stateRef.current));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [getTranslateForState]);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      setDragging(true);
      dragMoved.current = false;
      dragStartY.current = e.touches[0].clientY;
      dragStartTranslate.current = translateY;
    },
    [translateY]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!dragging) return;
      const diff = e.touches[0].clientY - dragStartY.current;
      if (Math.abs(diff) > DRAG_THRESHOLD) dragMoved.current = true;
      const newTranslate = dragStartTranslate.current + diff;
      const minTranslate = getTranslateForState("full");
      const maxTranslate = getTranslateForState("peek");
      setTranslateY(Math.max(minTranslate, Math.min(maxTranslate, newTranslate)));
    },
    [dragging, getTranslateForState]
  );

  const handleTouchEnd = useCallback(() => {
    setDragging(false);
    if (!dragMoved.current) return;
    const currentHeight = getSheetHeight() - translateY;

    const distPeek = Math.abs(currentHeight - getHeightForState("peek"));
    const distHalf = Math.abs(currentHeight - getHeightForState("half"));
    const distFull = Math.abs(currentHeight - getHeightForState("full"));

    const min = Math.min(distPeek, distHalf, distFull);
    let target: SheetState;
    if (min === distPeek) target = "peek";
    else if (min === distHalf) target = "half";
    else target = "full";

    snapTo(target);
  }, [translateY, getSheetHeight, getHeightForState, snapTo]);

  const handleClick = useCallback((e: React.MouseEvent) => {
    if (dragMoved.current && e.detail !== 0) {
      dragMoved.current = false;
      return;
    }
    snapTo(stateRef.current === "peek" ? "half" : "peek");
  }, [snapTo]);

  const handleFocus = useCallback(
    (e: React.FocusEvent) => {
      if (stateRef.current !== "peek") return;
      if (handleRef.current?.contains(e.target as Node)) return;
      snapTo("half");
    },
    [snapTo]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key !== "Escape" || stateRef.current === "peek") return;
      snapTo("peek");
      handleRef.current?.focus();
    },
    [snapTo]
  );

  const collapsed = state === "peek";

  return (
    <div
      ref={sheetRef}
      className={`md:hidden fixed inset-x-0 bottom-0 z-20 bg-app border-t border-border rounded-t-2xl flex flex-col
        ${dragging || !initialized ? "" : "transition-transform duration-300 ease-out"}`}
      style={{
        transform: `translateY(${translateY}px)`,
        height: "90vh",
      }}
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
      data-testid="bottom-sheet"
      data-state={state}
    >
      <button
        ref={handleRef}
        type="button"
        aria-expanded={!collapsed}
        aria-controls="bottom-sheet-content"
        className="w-full flex flex-col items-center py-3 cursor-grab active:cursor-grabbing touch-none flex-shrink-0
          rounded-t-2xl focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={handleClick}
        data-testid="bottom-sheet-handle"
      >
        <span className="w-10 h-1 bg-border-hover rounded-full mb-2" aria-hidden="true" />
        <span className="text-xs text-text-secondary" data-testid="bottom-sheet-count">
          {countLabel}
        </span>
      </button>

      {header && (
        <div className="px-3 pb-2 border-b border-border flex-shrink-0" inert={collapsed}>
          {header}
        </div>
      )}

      <div
        id="bottom-sheet-content"
        className="flex-1 overflow-y-auto px-3 pb-safe-bottom min-h-0"
        inert={collapsed}
        data-testid="bottom-sheet-content"
      >
        {children}
      </div>
    </div>
  );
}
