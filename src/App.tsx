import { useEffect, useState } from "react";
import "./game.css";
import { MARKUP } from "./gameMarkup";

export default function App() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    // игра сама ищет элементы по id, поэтому запускается после того, как разметка попала в DOM
    import("./game.js").catch((e: unknown) => {
      console.error("DUST CIRCUIT: не удалось запустить игру", e);
      if (!alive) return;
      setError(e instanceof Error ? `${e.name}: ${e.message}` : String(e));
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: MARKUP }} />
      {error && (
        <div
          style={{
            position: "fixed",
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 999,
            padding: "12px 16px",
            background: "#3a0f0a",
            color: "#ffd27a",
            font: "14px/1.4 'Courier New', monospace",
            whiteSpace: "pre-wrap",
          }}
        >
          Игра не запустилась: {error}
        </div>
      )}
    </>
  );
}
