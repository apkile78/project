import { greeting } from "./modules/greeting.js";
import { add } from "./modules/math.js";

const output = document.querySelector("#result");
output.textContent = greeting("local project") + "\n2 + 3 = " + add(2, 3);

const lazy = await import("./modules/lazy.js");
output.textContent += "\nDynamic import: " + lazy.lazyMessage;
