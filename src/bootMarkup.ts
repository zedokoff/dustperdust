import { MARKUP } from "./gameMarkup";

/*
  Игра сама ищет элементы по id при загрузке модуля game.js, поэтому разметка должна оказаться в DOM
  ДО его выполнения. В одиночном файле (vite-plugin-singlefile) динамический import() встраивается
  в основной бандл и исполняется сразу, раньше, чем React смонтирует компонент, — поэтому разметку
  вставляем отдельным модулем, который App импортирует перед game.js (порядок ES-модулей гарантирован).
*/
const host = document.createElement("div");
host.id = "game-host";
host.innerHTML = MARKUP;
document.body.appendChild(host);
