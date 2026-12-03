# Guia Reutilizável: Publicação de PWA na Play Store via TWA + GitHub Actions

Técnica para empacotar qualquer aplicação web **PWA** em um pacote Android assinado (`.aab` para a Google Play Store e `.apk` para testes) diretamente na nuvem via **GitHub Actions + Docker (Google Bubblewrap)**, disponibilizando o arquivo pronto para download como **Artifact** — sem precisar instalar Android Studio, SDK ou JDK localmente.

---

## 1. Como a Técnica Funciona

1. **PWA como base:** O site em HTTPS expõe um `manifest.webmanifest` válido (`display: "standalone"`, ícones `192x192` e `512x512` incluindo `maskable`) e um Service Worker ativo.
2. **Wrapper TWA (`twa-manifest.json`):** Define os metadados do app Android (`packageId`, domínio, cores, ícones, versão e caminho da chave `./android.keystore`) para abrir o PWA em tela cheia via Chrome (Trusted Web Activity).
3. **Assinatura segura via Secret:** A chave `.keystore` não vai para o Git; fica salva em **Base64** nos Secrets do GitHub e é reconstruída apenas durante o build.
4. **Build em Docker (`ghcr.io/googlechromelabs/bubblewrap:latest`):** A imagem oficial já traz JDK, Android SDK e Bubblewrap prontos. O comando `yes | bubblewrap build --manifest=twa-manifest.json` aceita automaticamente licenças/prompts e gera `.aab` e `.apk`.
5. **Download via Artifact:** O workflow publica os binários com `actions/upload-artifact@v4` para download direto na aba **Actions** do GitHub e remove a keystore ao final (`if: always()`).

---

## 2. Passo a Passo para Aplicar em Qualquer Projeto

### Passo 1 — Gerar a Keystore (uma única vez)
> Nunca versione arquivos `*.keystore` (adicione ao `.gitignore`).

```bash
keytool -genkeypair -v -keystore android.keystore -alias android -keyalg RSA -keysize 2048 -validity 10000
base64 -w 0 android.keystore
```

### Passo 2 — Criar Secrets no GitHub
Em **Settings → Secrets and variables → Actions**, cadastre:
- `ANDROID_KEYSTORE_BASE64`: saída Base64 da keystore.
- `ANDROID_KEYSTORE_PASSWORD`: senha da keystore/chave.

### Passo 3 — Criar `twa-manifest.json` na raiz do repositório
```json
{
  "packageId": "com.empresa.meuapp",
  "host": "app.seudominio.com",
  "name": "Nome do App",
  "launcherName": "Nome Curto",
  "themeColor": "#14b8a6",
  "navigationColor": "#ffffff",
  "navigationColorDark": "#000000",
  "navigationDividerColor": "#000000",
  "navigationDividerColorDark": "#000000",
  "backgroundColor": "#ffffff",
  "enableNotifications": true,
  "startUrl": "/",
  "iconUrl": "https://app.seudominio.com/pwa-512x512.png",
  "maskableIconUrl": "https://app.seudominio.com/pwa-512x512.png",
  "splashScreenFadeOutDuration": 300,
  "signingKey": { "path": "./android.keystore", "alias": "android" },
  "appVersionName": "1.0.0",
  "appVersionCode": 1,
  "shortcuts": [],
  "generatorApp": "bubblewrap-cli",
  "webManifestUrl": "https://app.seudominio.com/manifest.webmanifest",
  "fallbackType": "customtabs",
  "features": {}
}
```

### Passo 4 — Criar `.github/workflows/build-android.yml`
```yaml
name: Build Android App (Bubblewrap)

on:
  push:
    branches: [main]
    paths:
      - "twa-manifest.json"
      - "frontend/public/**"
      - ".github/workflows/build-android.yml"
  workflow_dispatch:

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v4

      - name: Setup Android Keystore
        env:
          ANDROID_KEYSTORE_BASE64: ${{ secrets.ANDROID_KEYSTORE_BASE64 }}
        run: |
          set -euo pipefail
          printf "%s" "$ANDROID_KEYSTORE_BASE64" | tr -d '\n\r ' | base64 --decode > android.keystore

      - name: Build Android App (.aab & .apk)
        env:
          ANDROID_KEYSTORE_PASSWORD: ${{ secrets.ANDROID_KEYSTORE_PASSWORD }}
        run: |
          set -euo pipefail
          docker run --rm \
            -v "${PWD}:/app" -w /app \
            -e BUBBLEWRAP_KEYSTORE_PASSWORD="$ANDROID_KEYSTORE_PASSWORD" \
            -e BUBBLEWRAP_KEY_PASSWORD="$ANDROID_KEYSTORE_PASSWORD" \
            --entrypoint /bin/sh \
            ghcr.io/googlechromelabs/bubblewrap:latest \
            -c "yes | bubblewrap build --manifest=twa-manifest.json"
          sudo chown -R "$USER:$USER" .

      - name: Upload Android App Artifact
        uses: actions/upload-artifact@v4
        with:
          name: android-app-bundle
          path: |
            **/*.aab
            **/*.apk
          if-no-files-found: error

      - name: Cleanup
        if: always()
        run: rm -f android.keystore
```

---

## 3. Pontos Críticos & Boas Práticas

- **`tr -d '\n\r '` no Base64:** Evita keystore corrompida caso o secret tenha quebras de linha.
- **`yes |` no Bubblewrap:** Responde automaticamente aos prompts de licença e geração de projeto no CI.
- **`sudo chown -R "$USER:$USER" .`:** Corrige permissões de arquivos criados como `root` pelo Docker antes do upload do artifact.
- **Remover barra de URL no Android:** Publique `/.well-known/assetlinks.json` no domínio do PWA contendo o `package_name` e o fingerprint **SHA-256** do certificado do app.
- **Novas versões:** Incremente `appVersionCode` (inteiro) e `appVersionName` no `twa-manifest.json`, execute o workflow na aba **Actions** e baixe o `.aab` em **Artifacts** para subir no Google Play Console.
