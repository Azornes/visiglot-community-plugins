# Visiglot Community Plugins

Publiczne, utrzymywane przez społeczność repozytorium **nieoficjalnych scraperów webowych, proxy oraz opcjonalnych wtyczek** wydzielonych z głównego repozytorium [`Azornes/visiglot`](https://github.com/Azornes/visiglot).

> **Uwaga / Disclaimer:** Rozszerzenia w tym repozytorium korzystają z nieoficjalnych interfejsów webowych, proxy lub darmowych kluczy demonstracyjnych stron trzecich i **nie są** powiązane ani oficjalnie wspierane przez Google, Microsoft, Naver, Baidu, Yandex, NetEase, Tencent, Alibaba, iTranslate ani OCR.space. Używasz ich na własną odpowiedzialność, zgodnie z regulaminami dostawców.

## Indeks Marketplace (1 klik w Visiglot)

Domyślny adres Marketplace w Visiglot:

```text
https://raw.githubusercontent.com/Azornes/visiglot-community-plugins/main/marketplace.json
```

Indeks zawiera **22 rozszerzenia QuickJS** (bez konieczności rekompilacji):

- **OCR (1)**: `ocr_space`
- **Tłumacze (21)**: `alibaba`, `baidu`, `bing`, `cambridge`, `cloudtranslation`, `fallback`, `itranslate`, `lara`, `linguee`, `lingva`, `lingvanex`, `modernmt`, `papago`, `pons`, `sogou`, `systran`, `translatecom`, `transmart`, `xunjie`, `yandex`, `youdao`

## Opcjonalna wtyczka natywna: `google_free_translator`

Natywna wtyczka C-ABI `.dll` (`plugins/google_free_translator`) korzysta z nieoficjalnego endpointu `clients5.google.com/translate_a/t`. Po skopiowaniu `google_free_translator.dll` do `<VisiglotDir>\plugins\` zostaje automatycznie wykryta przez Visiglot jako wtyczka zewnętrzna (`plugin:google_free_translator`).

### Budowanie i instalacja lokalna (Windows)

```powershell
# Tylko google_free_translator.dll (Release)
.\scripts\install-to-visiglot.ps1 -VisiglotDir "..\Visiglot" -Release

# Wtyczka natywna + skopiowanie wszystkich 22 rozszerzeń QuickJS do %LOCALAPPDATA%\visiglot\extensions\
.\scripts\install-to-visiglot.ps1 -VisiglotDir "..\Visiglot" -Release -IncludeExtensions
```

Wymaga układu katalogów obok głównego repozytorium `Visiglot`:

```text
Rust/
├── Visiglot/
└── visiglot-community-plugins/
```
