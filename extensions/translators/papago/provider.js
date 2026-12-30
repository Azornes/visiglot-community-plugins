export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const langMap = {
            "ko": "ko",
            "korean": "ko",
            "ja": "ja",
            "japanese": "ja",
            "zh": "zh-CN",
            "zh-cn": "zh-CN",
            "zh-tw": "zh-TW",
            "en": "en",
            "english": "en",
            "es": "es",
            "fr": "fr",
            "vi": "vi",
            "th": "th",
            "id": "id",
            "ru": "ru",
            "de": "de",
            "it": "it",
            "pl": "pl"
        };

        const rawFrom = (!fromLang || fromLang === "auto") ? "auto" : fromLang.toLowerCase();
        const rawTo = (!toLang) ? "en" : toLang.toLowerCase();

        const from = (rawFrom === "auto") ? "auto" : (langMap[rawFrom] || rawFrom);
        const to = langMap[rawTo] || rawTo;

        // 1. Sprawdź czy podano oficjalne klucze Naver Cloud
        const cfg = (context && context.config) || {};
        const clientId = String(cfg.client_id || cfg.naverClientId || (context && context.naverClientId) || "").trim();
        const clientSecret = String(cfg.client_secret || cfg.naverClientSecret || (context && context.naverClientSecret) || "").trim();

        if (clientId && clientSecret) {
            const res = await context.fetch("https://openapi.naver.com/v1/papago/n2mt", {
                method: "POST",
                headers: {
                    "X-Naver-Client-Id": clientId,
                    "X-Naver-Client-Secret": clientSecret,
                    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8"
                },
                body: `source=${encodeURIComponent(from === "auto" ? "en" : from)}&target=${encodeURIComponent(to)}&text=${encodeURIComponent(text)}`
            });

            if (res.ok) {
                const json = res.json();
                if (json && json.message && json.message.result && json.message.result.translatedText) {
                    return json.message.result.translatedText;
                }
            }
        }

        // 2. Web API fallback (Papago Web)
        const webUrl = "https://papago.naver.com/apis/n2mt/translate";
        const formBody = [
            `deviceId=ocr-translator-${Date.now()}`,
            `locale=en`,
            `dict=false`,
            `dictDisplay=0`,
            `honorific=false`,
            `instant=false`,
            `paging=false`,
            `source=${encodeURIComponent(from === "auto" ? "auto" : from)}`,
            `target=${encodeURIComponent(to)}`,
            `text=${encodeURIComponent(text)}`
        ].join("&");

        const res = await context.fetch(webUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "User-Agent": context.userAgent || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Referer": "https://papago.naver.com/",
                "Origin": "https://papago.naver.com"
            },
            body: formBody
        });

        if (res.ok) {
            const json = res.json();
            if (json && json.translatedText) {
                return json.translatedText;
            }
        }

        // 3. Fallback informujący o wymaganym kluczu jeśli endpoint webowy zwraca 404
        if (res.status === 404 && (!clientId || !clientSecret)) {
            throw new Error("Naver Papago wyłączył publiczny web endpoint (HTTP 404) — podaj Client ID i Secret Naver Cloud w Ustawieniach wtyczki");
        }
        throw new Error(`Naver Papago: HTTP ${res.status} - ${res.body.slice(0, 100)}`);
    }
};
