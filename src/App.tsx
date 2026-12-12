import { useEffect } from "react";
import "./game.css";
import { MARKUP } from "./gameMarkup";

export default function App() {
  useEffect(() => {
    // игра сама ищет элементы по id, поэтому запускается после того, как разметка попала в DOM
    import("./game.js");
  }, []);
  return <div dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
