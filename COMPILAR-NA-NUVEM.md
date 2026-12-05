# AQUATICA 1.5.0 — compilação na nuvem

Este pacote contém o projeto original Tauri, sem alterações no jogo, e um workflow de compilação experimental. Não contém binários Tauri pré-compilados.

1. Extraia o ZIP. Crie um repositório **privado** em https://github.com/new.
2. Envie os arquivos e pastas do ZIP para a raiz do repositório, incluindo a pasta oculta `.github` (use Git ou GitHub Desktop; confira a presença de `.github/workflows/compilar.yml` no site).
3. No GitHub, abra Actions > Compilar AQUATICA > Run workflow.
4. Se os jobs terminarem com sucesso, abra a execução e baixe os dois Artifacts no final da página.
5. Extraia os arquivos baixados. No Windows, abra Aquatica.exe (Windows x64, precisa do WebView2 Runtime) ou use o instalador NSIS. No Android ARM64, instale Aquatica.apk (assinatura debug de teste).

O workflow foi revisado mas não executado neste ambiente. Caso falhe, consulte o log do job. O APK de teste não é assinado para publicação; a chave debug pode mudar entre compilações, exigindo reinstalação. Não há assinatura comercial do EXE. O funcionamento gráfico precisa ser testado em dispositivos reais. O GitHub Actions está sujeito aos limites e políticas da sua conta.
