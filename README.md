```
          █████                   ███████     █████████ 
         ▒▒███                  ███▒▒▒▒▒███  ███▒▒▒▒▒███
  ██████  ▒███████    ██████   ███     ▒▒███▒███    ▒▒▒ 
 ███▒▒███ ▒███▒▒███  ▒▒▒▒▒███ ▒███      ▒███▒▒█████████ 
▒███ ▒▒▒  ▒███ ▒███   ███████ ▒███      ▒███ ▒▒▒▒▒▒▒▒███
▒███  ███ ▒███ ▒███  ███▒▒███ ▒▒███     ███  ███    ▒███
▒▒██████  ████ █████▒▒████████ ▒▒▒███████▒  ▒▒█████████ 
 ▒▒▒▒▒▒  ▒▒▒▒ ▒▒▒▒▒  ▒▒▒▒▒▒▒▒    ▒▒▒▒▒▒▒     ▒▒▒▒▒▒▒▒▒  
```                                                        
                                                        
chaOS - **c**ompletely **h**opeless **a**bsurd **O**perating **S**ystem 

## Браузерная версия

`web/` запускает настоящий загрузочный образ chaOS внутри QEMU WebAssembly и
показывает VGA-экран на `<canvas>`. После загрузки работает «печаталка»: кликните
по экрану и вводите текст с клавиатуры. Первый запуск скачивает около 45 МБ эмулятора. Нужен браузер
с `SharedArrayBuffer` и изоляцией страницы; графический режим проверен в Chrome.

Для сборки на Ubuntu нужны `gcc-multilib`, `nasm`, `binutils` и
`qemu-system-x86`. Для браузерных тестов нужны Node.js 22 и Chromium от
Playwright.

```sh
sudo apt-get install gcc-multilib nasm qemu-system-x86
make test                    # сборка образа и проверка загрузки в QEMU
npm ci
npm run verify:vendor       # SHA-256 закреплённого QEMU WASM и BIOS
npm run build:web           # копирует boot.img и создаёт index.html с версией файлов
npx playwright install --with-deps chromium
npm run test:e2e            # загрузка ОС в браузере и проверка VGA
npm run serve               # http://127.0.0.1:4173
```

`make run` открывает обычное окно QEMU. Веб-сервер выставляет заголовки
COOP/COEP, необходимые для потоков WebAssembly. На GitHub Pages их обеспечивает
`coi-serviceworker.js` после первой перезагрузки страницы.

## CI и публикация

Workflow `.github/workflows/ci.yml` при push и pull request в `master` собирает
образ, проверяет его загрузку в обычном QEMU, сверяет хеши браузерного QEMU,
затем запускает ОС в Chromium и проверяет ввод с клавиатуры на VGA-экране.
После успешного push в `master` тот же workflow публикует `web/` на GitHub Pages.

Для первой публикации выберите в настройках репозитория **Settings → Pages →
Build and deployment → GitHub Actions**. После этого адрес сайта будет показан
в результате job `deploy`. Точные хеши и происхождение готового QEMU описаны в
[`THIRD_PARTY.md`](THIRD_PARTY.md). Исходная ревизия графической сборки автором
демо не указана; в проекте закреплены байты артефактов, а не исходный commit.
