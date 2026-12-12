// Разметка игры вставляется модулем bootMarkup ДО выполнения game.js (порядок статических импортов гарантирован),
// поэтому React здесь ничего не рисует: игра сама управляет своим DOM, canvas и вводом.
import "./bootMarkup";
import "./game.css";
import "./game.js";

export default function App() {
  return null;
}
