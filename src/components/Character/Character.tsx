import { useEffect, useRef } from "react";
import { mountCharacterEngine } from "./engine";
import type { CharacterProps, DragBridge } from "./types";

const Character = ({
  enabled,
  bannerText,
  bannerHeader,
  bannerTone,
  staticSit = false,
  bannerOnlyOnInitialSit = false,
}: CharacterProps) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const grabHandleRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const dragBridgeRef = useRef<DragBridge | null>(null);
  const bannerPropsRef = useRef({ bannerText, bannerHeader, bannerTone });

  useEffect(() => {
    bannerPropsRef.current = { bannerText, bannerHeader, bannerTone };
    if (bannerText) {
      dragBridgeRef.current?.updateBanner?.(
        bannerText,
        bannerHeader,
        bannerTone,
      );
    }
  }, [bannerText, bannerHeader, bannerTone]);

  useEffect(() => {
    if (!enabled) return;
    const container = mountRef.current;
    if (!container) return;

    return mountCharacterEngine({
      container,
      grabHandleEl: staticSit ? null : grabHandleRef.current,
      bubbleEl: bubbleRef.current,
      dragBridgeRef,
      bannerText: bannerPropsRef.current.bannerText,
      bannerHeader: bannerPropsRef.current.bannerHeader,
      bannerTone: bannerPropsRef.current.bannerTone,
      staticSit,
      bannerOnlyOnInitialSit,
    });
  }, [enabled, staticSit, bannerOnlyOnInitialSit]);

  if (!enabled) return null;

  const handleGrabDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    window.getSelection()?.removeAllRanges();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragBridgeRef.current?.onDown(e.clientX, e.clientY);
  };

  const handleGrabMove = (e: React.PointerEvent<HTMLDivElement>) => {
    dragBridgeRef.current?.onMove(e.clientX, e.clientY);
  };

  const handleGrabUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragBridgeRef.current?.onUp(e.clientX, e.clientY);
  };

  return (
    <>
      <div
        ref={mountRef}
        aria-hidden="true"
        className="fixed inset-0 z-[45] pointer-events-none overflow-hidden"
      />
      <div
        ref={bubbleRef}
        aria-hidden="true"
        style={{ left: 0, top: 0, opacity: 0 }}
        className="fixed z-[47] pointer-events-none font-mono-brutal font-extrabold text-[11px] tracking-tight uppercase px-2.5 py-0.5 border-2 border-[#18181B] shadow-[3px_3px_0_0_#18181B] whitespace-nowrap transition-opacity duration-100"
      />
      {!staticSit && (
        <div
          ref={grabHandleRef}
          role="button"
          tabIndex={-1}
          draggable={false}
          aria-label="Drag and throw 3D character"
          onPointerDown={handleGrabDown}
          onPointerMove={handleGrabMove}
          onPointerUp={handleGrabUp}
          onPointerCancel={handleGrabUp}
          onDragStart={(e) => e.preventDefault()}
          style={{ left: 0, top: 0 }}
          className="fixed w-14 h-16 -ml-7 -mt-12 z-[46] cursor-grab active:cursor-grabbing pointer-events-auto touch-none select-none"
        />
      )}
    </>
  );
};

export default Character;
