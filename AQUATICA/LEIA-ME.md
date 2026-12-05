# AQUATICA 1.5.0 — projeto multiplataforma

Base: Aquatica-1.4.4.html. Motor WebGL, modelos, shaders, IA, evolução, áudio e interface preservados integralmente. A única alteração no jogo original é GAME_VERSION. Os arquivos JS são seções de um script clássico, não módulos ES independentes: o build os concatena em ordem exata para preservar escopo, hoisting e inicialização. Não carregue as seções individualmente.

## Jogar agora

Abra `dist/index.html` no navegador (sem internet). Para instalar como web app no PC, instale Node.js LTS, execute `Abrir-WEB.bat` e abra o endereço exibido no Chrome ou Edge. Use a opção de instalar aplicativo do navegador. O service worker permite uso offline após a primeira carga bem-sucedida. No Android/iOS, a pasta `web/` pode ser hospedada em HTTPS e instalada pelo navegador compatível; abrir o HTML diretamente não instala a PWA. O servidor local está limitado ao próprio computador por segurança.

## Compilar o aplicativo Windows (.exe)

1. Instale Node.js LTS: https://nodejs.org/
2. Instale Rust via rustup: https://rustup.rs/
3. Instale Microsoft C++ Build Tools com a opção Desenvolvimento para desktop com C++ e o Windows SDK: https://visualstudio.microsoft.com/visual-cpp-build-tools/
4. Confirme WebView2 Runtime: https://developer.microsoft.com/microsoft-edge/webview2/
5. Reinicie o terminal, extraia o ZIP e execute `Compilar-Windows.bat`. O instalador NSIS fica em `src-tauri/target/release/bundle/nsis/`.

Alternativa pelo terminal na raiz: `npm install`, `npm run dev` (teste), `npm run desktop:build` (instalador).

## Compilar Android (.apk)

No mesmo PC com Node e Rust, instale Android Studio: https://developer.android.com/studio. No SDK Manager instale SDK Platform, Platform-Tools, Build-Tools, Command-line Tools e NDK (Side by side). Use a versão de Java e SDK/NDK compatível com a versão Tauri/Gradle instalada. Configure variáveis de ambiente de usuário `JAVA_HOME` (JBR do Android Studio), `ANDROID_HOME` (SDK, geralmente `%LOCALAPPDATA%\Android\Sdk`), `NDK_HOME` (pasta da versão NDK instalada dentro do SDK). Reinicie o terminal. Execute `Compilar-Android.bat` para gerar APK de teste (debug, assinado automaticamente pelo Android). Alternativamente:

```
npm install
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android:init
npm run android:dev
npm run android:apk
```

O APK fica em `src-tauri/gen/android/app/build/outputs/apk/`. Para distribuição, configure assinatura própria antes de `npm run android:release`; não use chave debug para publicação. A pasta Android nativa é gerada pelo `android:init`, não está pré-gerada neste ZIP. Para iOS, é necessário macOS com Xcode, alvos Rust iOS e configuração de assinatura; use `npm run ios:init` e `npm run ios:dev`.

## Estrutura

- `src/engine`: inicialização, combate, locomoção, loop.
- `src/ecology`: IA, relações, alimentação e colossais.
- `src/evolution`: genética e editor anatômico.
- `src/render`, `src/shaders`: WebGL, criaturas e água.
- `src/bestiary`, `src/ui`: atlas, menus, HUD, CSS.
- `src/audio`, `src/platform`, `src/species`: áudio, controles e habilidades naturais.
- `src/order.json`: ordem obrigatória de montagem; `scripts/build.mjs`: build sem dependências de frontend.
- `dist/`: versão autocontida que o Tauri incorpora; `web/`: PWA opcional.
- `src-tauri/`: projeto nativo Rust/Tauri 2; sem APIs nativas expostas ao jogo.

Após editar os arquivos-fonte, execute `npm run build`. Não edite apenas `dist/index.html` porque será regenerado. `npm install` resolve as dependências de compilação e gera o package-lock; Rust gera Cargo.lock na primeira compilação. Preserve os locks resultantes para builds reproduzíveis.

## Limitações desta entrega

Os instaladores nativos não foram compilados neste ambiente: Rust, Windows Build Tools e Android SDK/NDK não estão disponíveis. A versão HTML e o projeto são entregues, não um EXE ou APK pronto. A WebView de cada plataforma precisa ser testada em aparelho real para verificar shaders, áudio, toque e desempenho. A migração não adiciona ainda salvamento de partidas, gamepad, vibração ou novas configurações; preserva o armazenamento da preferência de controle existente. A compilação e primeira instalação de dependências exigem internet; o jogo empacotado não exige conexão para jogar.

Documentação oficial: https://v2.tauri.app/start/prerequisites/ | https://v2.tauri.app/distribute/windows-installer/ | https://v2.tauri.app/distribute/google-play/

## Verificações efetuadas

- Reconstrução do HTML comparada byte a byte com a base após trocar apenas GAME_VERSION para 1.5.0: idêntica.
- Sintaxe JavaScript do jogo, build e servidor local: aprovada.
- Inicialização e interface do atlas, 31 fichas, demos, pesquisa, filtro e layout mobile em Chromium com WebGL simulado: sem erros de execução.
- Servidor PWA: seis arquivos servidos com status HTTP 200 e tipos MIME adequados. Registro do service worker, instalação e recarga offline não verificados devido ao bloqueio de navegação local do navegador de teste.
- Build nativo e renderização WebGL real: não verificados.
