# Browser emulator files

The graphical QEMU WebAssembly files in `web/vendor/` were downloaded from
[zb3's graphical qemu-wasm demo](https://zb3.me/qemu-wasm-test/basic/), linked in
[ktock/qemu-wasm issue #31](https://github.com/ktock/qemu-wasm/issues/31).
The upstream project does not publish a graphical binary release. These exact
files are stored in this repository so builds do not depend on a changing demo URL.

| File | SHA-256 |
| --- | --- |
| `qemu-system-x86_64.js` | `27df9bf29531b4c1198641ea66ff4ff6dac954c1769609364926358423cd3fd8` |
| `qemu-system-x86_64.wasm` | `ede3ed17d5cf57670a37e063ddb947aad03bc1297e0c2f09850a865a09eddf74` |
| `bios/bios-256k.bin` | `f1d4f396011197eb989029659cde250751cc711c336b8fbbe6f77cfe0dc5dcd8` |
| `bios/vgabios-stdvga.bin` | `651513519f9e0d5b99d3b051a8f5c68db69e987339b59a441d371068c34c146b` |
| `bios/kvmvapic.bin` | `cdf057a71b07e3b52b19cbe210bdefa59250d01a9810b960f7fe1f98eed95a27` |

The BIOS files were extracted from the demo's `packed.data`. The exact source
revision used to produce the graphical binary is not published with the demo;
the hashes above identify the binary revision used here. QEMU's source and
license information are available in [ktock/qemu-wasm](https://github.com/ktock/qemu-wasm).

`web/coi-serviceworker.js` is [coi-serviceworker v0.1.6](https://github.com/gzuidhof/coi-serviceworker),
by Guido Zuidhof, licensed under MIT. It enables cross-origin isolation on
static hosts that cannot set COOP and COEP headers.
