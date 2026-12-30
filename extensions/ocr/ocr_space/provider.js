export default {
    async recognize(imageBase64, lang, context) {
        if (!imageBase64 || !imageBase64.trim()) {
            return "";
        }

        const l = (lang || "").toLowerCase().trim();
        let ocrLang = "eng";
        if (l.includes("pol") || l === "pl") {
            ocrLang = "pol";
        } else if (l.includes("ger") || l.includes("deu") || l === "de") {
            ocrLang = "ger";
        } else if (l.includes("fre") || l.includes("fra") || l === "fr") {
            ocrLang = "fre";
        } else if (l.includes("jpn") || l === "ja") {
            ocrLang = "jpn";
        } else if (l.includes("chs") || l.includes("chi_sim") || l === "zh" || l === "zh-cn") {
            ocrLang = "chs";
        } else if (l.includes("cht") || l.includes("chi_tra") || l === "zh-tw") {
            ocrLang = "cht";
        } else if (l.includes("spa") || l === "es") {
            ocrLang = "spa";
        } else if (l.includes("ita") || l === "it") {
            ocrLang = "ita";
        } else if (l.includes("kor") || l === "ko") {
            ocrLang = "kor";
        } else if (l.includes("rus") || l === "ru") {
            ocrLang = "rus";
        } else if (l.includes("por") || l === "pt") {
            ocrLang = "por";
        } else if (l.includes("ara") || l === "ar") {
            ocrLang = "ara";
        } else if (l.includes("ukr") || l === "uk") {
            ocrLang = "ukr";
        } else if (l.includes("tur") || l === "tr") {
            ocrLang = "tur";
        } else if (l.includes("cze") || l.includes("ces") || l === "cs") {
            ocrLang = "cze";
        } else if (l.includes("dan") || l === "da") {
            ocrLang = "dan";
        } else if (l.includes("dut") || l.includes("nld") || l === "nl") {
            ocrLang = "dut";
        } else if (l.includes("fin") || l === "fi") {
            ocrLang = "fin";
        } else if (l.includes("gre") || l.includes("ell") || l === "el") {
            ocrLang = "gre";
        } else if (l.includes("hun") || l === "hu") {
            ocrLang = "hun";
        } else if (l.includes("nor") || l === "no") {
            ocrLang = "nor";
        } else if (l.includes("swe") || l === "sv") {
            ocrLang = "swe";
        }

        const config = (context && context.config) || {};
        const rawKey = (
            (context && (context.apiKey || context.api_key)) ||
            config.api_key ||
            config.apiKey ||
            ""
        );
        const apiKey = typeof rawKey === "string" ? rawKey.trim() : "";
        const effectiveKey = apiKey || "helloworld";

        const bodyParams = `base64Image=data:image/png;base64,${encodeURIComponent(imageBase64)}&language=${encodeURIComponent(ocrLang)}&isOverlayRequired=true`;

        const res = await context.fetch("https://api.ocr.space/parse/image", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "apikey": effectiveKey
            },
            body: bodyParams
        });

        if (!res.ok) {
            let errorMsg = "";
            try {
                const errJson = typeof res.json === "function" ? res.json() : JSON.parse(res.body || "{}");
                errorMsg = errJson.error || errJson.ErrorMessage || errJson.ErrorDetails || "";
            } catch {
                errorMsg = res.body || "";
            }

            if (res.status === 429) {
                if (effectiveKey === "helloworld") {
                    throw new Error("Wyczerpano limit zapytań dla publicznego klucza demonstracyjnego 'helloworld' (HTTP 429). Zarejestruj darmowy osobisty klucz API na https://ocr.space/ocrapi/freekey (25 000 zapytań/miesiąc) i wklej go w Ustawieniach (Wtyczki -> OCR.space).");
                } else {
                    throw new Error(`Przekroczono limit zapytań API OCR.space dla Twojego klucza (HTTP 429). Szczegóły: ${errorMsg || 'Rate limit reached'}`);
                }
            } else if (res.status === 401 || res.status === 403) {
                throw new Error(`Nieprawidłowy lub nieaktywny klucz API OCR.space (HTTP ${res.status}). Sprawdź klucz w Ustawieniach wtyczki.`);
            }

            throw new Error(`OCR.space HTTP ${res.status}: ${errorMsg || res.body}`);
        }

        const data = res.json();
        if (!data) {
            return { text: "", lines: [] };
        }

        if (data.IsErroredOnProcessing) {
            const rawErr = Array.isArray(data.ErrorMessage)
                ? data.ErrorMessage.join("; ")
                : (data.ErrorMessage || data.ErrorDetails || "");
            const errStr = String(rawErr || "Błąd przetwarzania OCR.space");

            if (errStr.includes("E584") || errStr.toLowerCase().includes("rate limit")) {
                if (effectiveKey === "helloworld") {
                    throw new Error("Wyczerpano limit zapytań dla publicznego klucza demonstracyjnego 'helloworld' (kod E584). Zarejestruj bezpłatny osobisty klucz API na https://ocr.space/ocrapi/freekey i wprowadź go w Ustawieniach (Wtyczki -> OCR.space).");
                } else {
                    throw new Error(`Przekroczono limit zapytań API OCR.space (kod E584). Sprawdź status konta na https://ocr.space.`);
                }
            }
            if (errStr.toLowerCase().includes("invalid api key")) {
                throw new Error("Podano nieprawidłowy klucz API OCR.space. Sprawdź konfigurację klucza w Ustawieniach wtyczki.");
            }
            throw new Error(`OCR.space: ${errStr}`);
        }

        if (data.ParsedResults && Array.isArray(data.ParsedResults) && data.ParsedResults.length > 0) {
            const first = data.ParsedResults[0];
            const parsedText = (first.ParsedText || "").trim();
            const rawLines = (first.TextOverlay && Array.isArray(first.TextOverlay.Lines))
                ? first.TextOverlay.Lines
                : [];

            const lines = [];
            for (const rl of rawLines) {
                const rawWords = Array.isArray(rl.Words) ? rl.Words : [];
                const words = [];
                let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

                for (const rw of rawWords) {
                    const wText = (rw.WordText || "").trim();
                    if (!wText) continue;
                    const wx = Math.max(0, Math.round(Number(rw.Left) || 0));
                    const wy = Math.max(0, Math.round(Number(rw.Top) || 0));
                    const ww = Math.max(1, Math.round(Number(rw.Width) || 1));
                    const wh = Math.max(1, Math.round(Number(rw.Height) || 1));
                    if (wx < minX) minX = wx;
                    if (wy < minY) minY = wy;
                    if (wx + ww > maxX) maxX = wx + ww;
                    if (wy + wh > maxY) maxY = wy + wh;
                    words.push({
                        text: wText,
                        x: wx,
                        y: wy,
                        width: ww,
                        height: wh
                    });
                }

                const lineText = (rl.LineText || words.map(w => w.text).join(" ")).trim();
                if (!lineText) continue;

                if (minX === Infinity) {
                    minX = 0;
                    minY = Math.max(0, Math.round(Number(rl.MinTop) || 0));
                    maxX = 100;
                    maxY = minY + Math.max(1, Math.round(Number(rl.MaxHeight) || 16));
                }

                lines.push({
                    text: lineText,
                    x: minX,
                    y: minY,
                    width: Math.max(1, maxX - minX),
                    height: Math.max(1, maxY - minY),
                    words
                });
            }

            return {
                text: parsedText,
                lines
            };
        }

        return { text: "", lines: [] };
    }
};
