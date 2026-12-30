export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        // Mapowanie języków dla Sogou
        const langMap = {
            "zh": "zh-CHS",
            "zh-cn": "zh-CHS",
            "zh-tw": "zh-CHT",
            "en": "en",
            "pl": "pl",
            "ja": "ja",
            "ko": "ko",
            "fr": "fr",
            "de": "de",
            "es": "es",
            "ru": "ru",
            "it": "it"
        };

        const srcKey = (!fromLang || fromLang === "auto") ? "auto" : fromLang.toLowerCase();
        const tgtKey = (!toLang) ? "pl" : toLang.toLowerCase();

        const source = (srcKey === "auto") ? "auto" : (langMap[srcKey] || srcKey);
        const target = langMap[tgtKey] || tgtKey;

        // 1. Pobierz stronę domową Sogou, aby uzyskać ciasteczka sesyjne
        const hostRes = await context.fetch("https://fanyi.sogou.com/text", {
            headers: {
                "Accept-Language": "en-US,en;q=0.9",
                "Referer": "https://fanyi.sogou.com/"
            }
        });

        const cookies = hostRes.cookies || "";

        const signSource = (source === "auto") ? "auto" : source;
        const secretCode = "109984457";
        const sign = (typeof context.md5 === "function") 
            ? context.md5("" + signSource + target + text + secretCode)
            : globalThis.md5("" + signSource + target + text + secretCode);

        const uuid = "a1b2c3d4-e5f6-7890-abcd-" + Date.now().toString(16).padStart(12, "0");

        const bodyParams = [
            "from=" + encodeURIComponent(source),
            "&to=" + encodeURIComponent(target),
            "&text=" + encodeURIComponent(text),
            "&uuid=" + encodeURIComponent(uuid),
            "&s=" + encodeURIComponent(sign),
            "&client=pc",
            "&fr=browser_pc",
            "&needQc=1"
        ].join("");

        const res = await context.fetch("https://fanyi.sogou.com/api/transpc/text/result", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "Referer": "https://fanyi.sogou.com/text",
                "Origin": "https://fanyi.sogou.com",
                "Cookie": cookies
            },
            body: bodyParams
        });

        if (!res.ok) {
            throw new Error(`Błąd połączenia z Sogou (HTTP ${res.status}): ${res.body}`);
        }

        const data = res.json();
        if (data && data.data && data.data.translate && data.data.translate.dit) {
            return data.data.translate.dit;
        }

        if (data && data.data && data.data.translate && data.data.translate.errorCode && data.data.translate.errorCode !== "0") {
            throw new Error(`Sogou zwrócił kod błędu: ${data.data.translate.errorCode}`);
        }

        throw new Error("Nieoczekiwana odpowiedź Sogou: " + res.body);
    }
};
