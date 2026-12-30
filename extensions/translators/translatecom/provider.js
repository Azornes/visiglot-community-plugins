export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        let source = (!fromLang || fromLang === "auto") ? "auto" : fromLang.toLowerCase();
        const target = (!toLang) ? "pl" : toLang.toLowerCase();

        // 1. Jeśli wybrano auto, skorzystaj z endpointu detekcji języka Translate.com
        if (source === "auto") {
            try {
                const detectBody = "text_to_translate=" + encodeURIComponent(text);
                const detectRes = await context.fetch("https://www.translate.com/translator/ajax_lang_auto_detect", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                        "X-Requested-With": "XMLHttpRequest",
                        "Referer": "https://www.translate.com/machine-translation"
                    },
                    body: detectBody
                });
                if (detectRes.ok) {
                    const detectData = detectRes.json();
                    if (detectData && detectData.language) {
                        source = detectData.language.toLowerCase();
                    }
                }
            } catch (e) {
                console.warn("Translate.com autodetect failed, defaulting to 'en': " + e);
                source = "en";
            }
        }

        if (source === "auto") {
            source = "en";
        }

        // 2. Wyślij zapytanie translacji
        const reqBody = [
            "text_to_translate=" + encodeURIComponent(text),
            "&source_lang=" + encodeURIComponent(source),
            "&translated_lang=" + encodeURIComponent(target),
            "&use_cache_only=false"
        ].join("");

        const res = await context.fetch("https://www.translate.com/translator/translate_mt", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "X-Requested-With": "XMLHttpRequest",
                "Referer": "https://www.translate.com/machine-translation",
                "Accept": "application/json, text/javascript, */*; q=0.01"
            },
            body: reqBody
        });

        if (!res.ok) {
            throw new Error(`Błąd połączenia z Translate.com (HTTP ${res.status}): ${res.body}`);
        }

        const data = res.json();
        if (data && data.result === "success" && data.translated_text !== undefined) {
            return data.translated_text;
        }

        throw new Error("Nieoczekiwana odpowiedź Translate.com: " + res.body);
    }
};
