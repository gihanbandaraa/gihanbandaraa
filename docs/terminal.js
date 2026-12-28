import { tools } from "./tools.js";

const input = document.querySelector("#command");
const history = document.querySelector("#history");
const screen = document.querySelector("#screen");
const form = document.querySelector("form");
const commands = Object.keys(tools);
const past = [];
let position = 0;
let draft = "";

function resize() {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 160) + "px";
  screen.scrollTop = screen.scrollHeight;
}

function loadCommand(value) {
  input.value = value;
  input.focus();
  input.setSelectionRange(value.length, value.length);
  resize();
}

for (const name of commands) {
  const [description, sample] = tools[name];
  const button = document.createElement("button");
  const label = document.createElement("span");
  label.textContent = name;
  button.append(label, description);
  button.onclick = () => loadCommand(sample);
  document.querySelector("#commands").append(button);
}

function clear() {
  history.replaceChildren();
  past.length = position = 0;
  draft = "";
  loadCommand("");
}
document.querySelector("#clear").onclick = clear;
input.addEventListener("input", resize);
input.onkeydown = event => {
  if (event.isComposing || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.key === "Enter") {
    event.preventDefault();
    form.requestSubmit();
  }
  if (event.key === "Tab" && input.value) {
    const options = [...commands, "clear"].filter(name => name.startsWith(input.value));
    if (options.length === 1 && options[0] !== input.value) {
      event.preventDefault();
      loadCommand(options[0]);
    }
  }
  if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
  const up = event.key === "ArrowUp";
  if (up && input.value.slice(0, input.selectionStart).includes("\n")) return;
  if (!up && input.value.slice(input.selectionEnd).includes("\n")) return;
  event.preventDefault();
  if (position === past.length) draft = input.value;
  position = Math.max(0, Math.min(past.length, position + (up ? -1 : 1)));
  loadCommand(past[position] ?? draft);
}

form.onsubmit = async event => {
  event.preventDefault();
  const line = input.value.trim();
  if (!line || input.disabled) return;
  if (line === "clear") return clear();
  past.push(line);
  if (past.length > 50) past.shift();
  position = past.length;
  draft = "";
  loadCommand("");
  const echo = document.createElement("pre");
  echo.textContent = "guest@toolbox:~$ " + line;
  const result = document.createElement("div");
  result.className = "result";
  const output = document.createElement("pre");
  output.textContent = "Running…";
  result.append(output);
  history.append(echo, result);
  const [name] = line.split(/\s+/, 1);
  const run = Object.hasOwn(tools, name) && tools[name][2];
  input.disabled = form.querySelector("button").disabled = true;
  try {
    if (!run) throw Error("Unknown command. Type help.");
    output.textContent = await run(line.slice(name.length).trimStart());
    const copy = document.createElement("button");
    copy.textContent = "Copy";
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(output.textContent);
        copy.textContent = "Copied";
      } catch {
        copy.textContent = "Select text to copy";
      }
    };
    result.append(copy);
  } catch (error) {
    output.className = "error";
    output.textContent = error.message;
  } finally {
    input.disabled = form.querySelector("button").disabled = false;
    input.focus();
    resize();
  }
};
