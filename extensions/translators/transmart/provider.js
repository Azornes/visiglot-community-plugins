export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const langMap = {
            "zh": "zh",
            "zh-cn": "zh",
            "zh-tw": "zh-TW",
            "en": "en",
            "ja": "ja",
            "ko": "ko",
            "fr": "fr",
            "es": "es",
            "de": "de",
            "ru": "ru",
            "it": "it",
            "pt": "pt",
            "vi": "vi",
            "th": "th"
        };

        const rawFrom = (!fromLang || fromLang === "auto") ? "auto" : fromLang.toLowerCase();
        const rawTo = (!toLang) ? "pl" : toLang.toLowerCase();

        const from = (rawFrom === "auto") ? "auto" : (langMap[rawFrom] || rawFrom);
        const nativeTo = langMap[rawTo];

        const callTranSmart = async (srcText, srcLang, tgtLang) => {
            const clientKey = "browser-chrome-windows-10-" + Date.now();
            const payload = {
                header: {
                    fn: "auto_translation",
                    client_key: clientKey
                },
                type: "plain",
                source: {
                    lang: srcLang,
                    text_list: [srcText]
                },
                target: {
                    lang: tgtLang
                }
            };

            const res = await context.fetch("https://transmart.qq.com/api/imt", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "User-Agent": context.userAgent || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                    "Referer": "https://transmart.qq.com/",
                    "Origin": "https://transmart.qq.com"
                },
                body: JSON.stringify(payload),
                timeout: 6
            });

            if (!res.ok) {
                throw new Error(`Tencent TranSmart HTTP ${res.status}: ${res.body.slice(0, 100)}`);
            }

            const json = res.json();
            if (json && Array.isArray(json.auto_translation) && json.auto_translation.length > 0) {
                return json.auto_translation.join("\n").trim();
            }

            if (json && json.header && json.header.ret_code && json.header.ret_code !== "succ") {
                throw new Error(`Tencent TranSmart ret_code: ${json.header.ret_code}`);
            }

            throw new Error("Brak pola auto_translation w odpowiedzi Tencent TranSmart");
        };

        return await translateWithPivotFallback(
            text,
            from,
            rawTo,
            nativeTo,
            callTranSmart,
            context,
            { timeout: 8 }
        );
    }
};
