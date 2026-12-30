export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const langMap = {
            "zh": "zh-CN",
            "zh-cn": "zh-CN",
            "zh-tw": "zh-TW",
            "en": "en-US",
            "pl": "pl",
            "de": "de",
            "fr": "fr",
            "es": "es",
            "it": "it",
            "ja": "ja",
            "ko": "ko",
            "ru": "ru",
            "pt": "pt",
            "uk": "uk"
        };

        const srcKey = (!fromLang || fromLang === "auto") ? "auto" : fromLang.toLowerCase();
        const tgtKey = (!toLang) ? "pl" : toLang.toLowerCase();

        const source = (srcKey === "auto") ? "auto" : (langMap[srcKey] || srcKey);
        const target = langMap[tgtKey] || tgtKey;

        let apiKey = "d2aefeac9dc661bc98eebd6cc12f0b82";

        const sendReq = async (key) => {
            return await context.fetch("https://web-api.itranslateapp.com/v3/texts/translate", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "API-KEY": key,
                    "Origin": "https://itranslate.com",
                    "Referer": "https://itranslate.com/translate",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36"
                },
                body: JSON.stringify({
                    source: { dialect: source, text: text, with: ["synonyms"] },
                    target: { dialect: target }
                })
            });
        };

        let res = await sendReq(apiKey);

        if (res.status === 401 || res.status === 403) {
            // Dynamiczne odświeżenie API-KEY z manifestu iTranslate
            try {
                const manifestRes = await context.fetch("https://itranslate-webapp-production.web.app/manifest.json");
                const manifestData = manifestRes.json();
                if (manifestData && manifestData["main.js"]) {
                    const jsRes = await context.fetch(manifestData["main.js"]);
                    const jsText = jsRes.body || "";
                    const keyMatch = jsText.match(/apiKey:"([a-f0-9]{32})"/i) || jsText.match(/API-KEY["\s:]+([a-f0-9]{32})/i);
                    if (keyMatch && keyMatch[1]) {
                        apiKey = keyMatch[1];
                        res = await sendReq(apiKey);
                    }
                }
            } catch {
                // Jeśli odświeżanie zawiodło, rzuć oryginalny błąd
            }
        }

        if (!res.ok) {
            throw new Error(`Błąd iTranslate (HTTP ${res.status}): ${res.body}`);
        }

        const data = res.json();
        if (data && data.target && data.target.text) {
            return data.target.text;
        }

        throw new Error("Nieoczekiwana odpowiedź iTranslate: " + res.body);
    }
};
