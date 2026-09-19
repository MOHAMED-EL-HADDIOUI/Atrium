import { useEffect, useRef, useState } from "react";
import { Toaster } from "sonner";
import { AtriumEngine } from "@/lib/spatial/engine";
import { Overlay } from "./Overlay";

export function SpatialApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new AtriumEngine(canvas);
    engine.start();
    setReady(true);
    return () => engine.dispose();
  }, []);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-bg text-fg">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full touch-none"
        aria-label="Atrium spatial loft"
      />
      {!ready && (
        <div className="absolute inset-0 bg-bg" aria-hidden="true" />
      )}
      <Overlay />
      <Toaster
        theme="dark"
        position="top-center"
        toastOptions={{
          style: {
            background: "#16171c",
            color: "#ece8e0",
            border: "1px solid rgba(236,232,224,0.12)",
            fontFamily: "Figtree, system-ui, sans-serif",
          },
        }}
      />
    </main>
  );
}
