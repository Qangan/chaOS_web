import initQemu from "./vendor/qemu-system-x86_64.js";

const canvas = document.querySelector("#screen");
const status = document.querySelector("#status");
const statusDot = document.querySelector("#status-dot");
const hint = document.querySelector("#screen-hint");
const base = new URL("./", import.meta.url);

const state = window.__chaos = { phase: "starting", log: "" };

function setStatus(message, phase = state.phase) {
  state.phase = phase;
  status.textContent = message;
  statusDot.classList.toggle("ready", phase === "booted");
  statusDot.classList.toggle("error", phase === "error");
}

function appendLog(...parts) {
  state.log += `${parts.join(" ")}\n`;
  const compactLog = state.log.replace(/\s+/g, "");
  if (compactLog.includes("BOOT_OK") && compactLog.includes("SYSCALL_OK")) {
    setStatus("chaOS запущена", "booted");
  }
}

async function readAsset(path) {
  const response = await fetch(new URL(path, base));
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

async function start() {
  if (!crossOriginIsolated) {
    setStatus("Включаем изоляцию страницы…", "isolation");
    return;
  }

  setStatus("Загружаем образ и BIOS…", "loading");
  const paths = [
    "boot.img",
    "vendor/bios/bios-256k.bin",
    "vendor/bios/vgabios-stdvga.bin",
    "vendor/bios/kvmvapic.bin",
  ];
  const files = await Promise.all(paths.map(readAsset));

  const module = {
    arguments: [
      "-display", "sdl",
      "-m", "32M",
      "-accel", "tcg,tb-size=500",
      "-L", "/pack",
      "-nic", "none",
      "-drive", "file=/pack/boot.img,format=raw,if=floppy",
      "-boot", "a",
      "-vga", "std",
      "-monitor", "none",
      "-serial", "none",
      "-debugcon", "stdio",
      "-global", "isa-debugcon.iobase=0xe9",
      "-no-reboot",
    ],
    canvas,
    locateFile: (path) => new URL(`vendor/${path}`, base).href,
    mainScriptUrlOrBlob: new URL("vendor/qemu-system-x86_64.js", base).href,
    preRun: [(runtime) => {
      runtime.FS.mkdir("/pack");
      for (let i = 0; i < paths.length; i += 1) {
        runtime.FS.writeFile(`/pack/${paths[i].split("/").at(-1)}`, files[i]);
      }
    }],
    print: (...parts) => { appendLog(...parts); console.log(...parts); },
    printErr: (...parts) => { appendLog(...parts); console.error(...parts); },
    setStatus: (message) => {
      if (state.phase !== "booted" && state.phase !== "error") setStatus(message || "Эмулятор запущен", "emulator");
    },
    onRuntimeInitialized: () => {
      if (state.phase !== "booted") setStatus("Эмулятор запущен, загружаем chaOS…", "emulator");
    },
    onAbort: (reason) => setStatus(`Ошибка эмулятора: ${reason}`, "error"),
  };

  await initQemu(module);
}

canvas.addEventListener("focus", () => hint.classList.add("hidden"));
canvas.addEventListener("blur", () => hint.classList.remove("hidden"));
canvas.addEventListener("click", () => canvas.focus());
document.querySelector("#restart").addEventListener("click", () => location.reload());
document.querySelector("#fullscreen").addEventListener("click", () => canvas.requestFullscreen());

start().catch((error) => {
  console.error(error);
  setStatus(`Ошибка: ${error.message}`, "error");
});
