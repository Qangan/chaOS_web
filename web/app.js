const revision = new URL(import.meta.url).searchParams.get("v");
const qemuUrl = new URL("./vendor/qemu-system-x86_64.js", import.meta.url);
if (revision) qemuUrl.searchParams.set("v", revision);
const initQemu = (await import(qemuUrl.href)).default;

const canvas = document.querySelector("#screen");
const errorMessage = document.querySelector("#error");
const base = new URL("./", import.meta.url);

const state = window.__chaos = { phase: "starting", log: "" };

function setStatus(message, phase = state.phase) {
  state.phase = phase;
  state.status = message;
  if (phase === "error") {
    errorMessage.textContent = message;
    errorMessage.hidden = false;
    canvas.hidden = true;
  }
}

function appendLog(...parts) {
  state.log += `${parts.join(" ")}\n`;
  const compactLog = state.log.replace(/\s+/g, "");
  if (compactLog.includes("BOOT_OK")) {
    setStatus("chaOS запущена", "booted");
  }
}

async function readAsset(path) {
  const url = new URL(path, base);
  if (revision) url.searchParams.set("v", revision);
  const response = await fetch(url, { cache: "no-store" });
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
    locateFile: (path) => {
      const url = new URL(`vendor/${path}`, base);
      if (revision) url.searchParams.set("v", revision);
      return url.href;
    },
    mainScriptUrlOrBlob: qemuUrl.href,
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

canvas.addEventListener("click", () => canvas.focus());

start().catch((error) => {
  console.error(error);
  setStatus(`Ошибка: ${error.message}`, "error");
});
