import { useEffect } from "react";
import "./game.css";
import { MARKUP } from "./gameMarkup";
import boot from "./game.js";

export default function App() {
  useEffect(() => {
    // игра ищет элементы по id, поэтому запускается только после того, как разметка попала в DOM
    boot();
  }, []);
  return <div dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
