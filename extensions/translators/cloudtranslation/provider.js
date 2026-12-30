export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const langMap = {
            "zh": "zh-cn",
            "zh-cn": "zh-cn",
            "zh-tw": "zh-tw",
            "en": "en-us",
            "pl": "pl",
            "de": "de",
            "fr": "fr",
            "es": "es",
            "it": "it",
            "ja": "ja",
            "ko": "ko",
            "ru": "ru",
            "pt": "pt",
            "ar": "ar",
            "vi": "vi",
            "th": "th"
        };

        let src = (!fromLang || fromLang === "auto") ? "auto" : fromLang.toLowerCase();
        const tgt = (!toLang) ? "pl" : toLang.toLowerCase();
        const target = langMap[tgt] || tgt;

        const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";

        // Jeśli auto, wykryj język
        if (src === "auto") {
            try {
                const detectRes = await context.fetch("https://online.cloudtranslation.com/api/v1.0/request_translate/langid", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "User-Agent": ua,
                        "Referer": "https://online.cloudtranslation.com"
                    },
                    body: JSON.stringify({ text: text })
                });

                if (detectRes.ok) {
                    const detectData = detectRes.json();
                    if (detectData && detectData.data && detectData.data.language) {
                        src = detectData.data.language;
                    }
                }
            } catch {
                src = "en-us"; // fallback
            }
        }

        const source = (src === "auto") ? "en-us" : (langMap[src] || src);

        const transPayload = JSON.stringify({
            type: "text",
            text: text,
            domain: "general",
            src_lang: source,
            tgt_lang: target
        });

        const res = await context.fetch("https://online.cloudtranslation.com/api/v1.0/request_translate/try_translate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "User-Agent": ua,
                "Referer": "https://online.cloudtranslation.com",
                "Origin": "https://online.cloudtranslation.com"
            },
            body: transPayload
        });

        if (!res.ok) {
            throw new Error(`Błąd CloudTranslation (HTTP ${res.status}): ${res.body}`);
        }

        const data = res.json();
        if (data && data.data && data.data.data) {
            try {
                const inner = JSON.parse(data.data.data);
                if (inner && inner.translation) {
                    return inner.translation;
                }
            } catch {
                // jeśli inner nie jest JSON-em, sprawdź czy to bezpośredni tekst
                if (typeof data.data.data === "string") {
                    return data.data.data;
                }
            }
        }

        if (data && data.message && data.code !== "20000") {
            throw new Error(`CloudTranslation błąd (${data.code}): ${data.message}`);
        }

        throw new Error("Nieoczekiwana odpowiedź CloudTranslation: " + res.body);
    }
};
