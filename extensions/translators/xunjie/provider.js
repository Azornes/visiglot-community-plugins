export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const langMap = {
            "zh": "zh",
            "zh-cn": "zh",
            "zh-tw": "cht",
            "en": "en",
            "pl": "pl",
            "de": "de",
            "fr": "fr",
            "es": "es",
            "it": "it",
            "ja": "ja",
            "ko": "ko",
            "ru": "ru",
            "pt": "pt",
            "vi": "vi",
            "th": "th",
            "ar": "ar"
        };

        const md5Func = (typeof context.md5 === "function") ? context.md5 : globalThis.md5;
        if (!md5Func) {
            throw new Error("Brak funkcji MD5 w środowisku wykonawczym");
        }

        const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";
        const guid = "a1b2c3d4e5f67890" + Date.now().toString(16).padStart(16, "0");
        const deviceIdMd5 = md5Func(ua + guid);
        const productInfo = "1245A2A101F776005F2E909C29CC8F7369FAA0BED21AE0A9F9ADBD8D49EE3783";

        let src = (!fromLang || fromLang === "auto") ? "auto" : fromLang.toLowerCase();
        const tgt = (!toLang) ? "pl" : toLang.toLowerCase();
        let target = langMap[tgt] || tgt;

        const tm = Math.floor(Date.now() / 1000);

        // Wykrywanie języka źródłowego, jeśli "auto"
        if (src === "auto") {
            try {
                const detectSignStr = "deviceid=" + deviceIdMd5 +
                    "&fanyicon=" + text +
                    "&productinfo=" + productInfo +
                    "&timestamp=" + tm + "hUuPd20171206LuOnD";
                const detectSign = md5Func(detectSignStr);

                const detectBody = [
                    "fanyicon=" + encodeURIComponent(text),
                    "&timestamp=" + tm,
                    "&productinfo=" + encodeURIComponent(productInfo),
                    "&deviceid=" + encodeURIComponent(deviceIdMd5),
                    "&datasign=" + encodeURIComponent(detectSign)
                ].join("");

                const detectRes = await context.fetch("https://app.xunjiepdf.com/api/v4/fanyilanguage", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded",
                        "User-Agent": ua,
                        "X-Version": "4.5.9.3",
                        "X-Product": "146",
                        "X-Credits": "ba2ca4a08e8691fd47754ad09927f7f9",
                        "Referer": "https://app.xunjiepdf.com/linefanyi"
                    },
                    body: detectBody
                });

                if (detectRes.ok) {
                    const detectData = detectRes.json();
                    if (detectData && detectData.getcode) {
                        src = detectData.getcode;
                    }
                }
            } catch {
                src = "en"; // fallback
            }
        }

        const source = (src === "auto") ? "en" : (langMap[src] || src);

        const transSignStr = "deviceid=" + deviceIdMd5 +
            "&fanyicon=" + text +
            "&fanyifrom=" + source +
            "&fanyito=" + target +
            "&fontsize=12&height=16&length=4" +
            "&productinfo=" + productInfo +
            "&timestamp=" + tm +
            "&width=607w5NPYbXSpNDrP05lC75cUpls0dERvi0asWT";
        const transSign = md5Func(transSignStr);

        const transBody = [
            "fanyicon=" + encodeURIComponent(text),
            "&timestamp=" + tm,
            "&productinfo=" + encodeURIComponent(productInfo),
            "&deviceid=" + encodeURIComponent(deviceIdMd5),
            "&datasign=" + encodeURIComponent(transSign),
            "&fanyifrom=" + encodeURIComponent(source),
            "&fanyito=" + encodeURIComponent(target),
            "&width=60",
            "&height=16",
            "&length=4",
            "&fontsize=12"
        ].join("");

        const res = await context.fetch("https://app.xunjiepdf.com/api/v4/quickfanyiweb", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "User-Agent": ua,
                "X-Version": "4.5.9.3",
                "X-Product": "146",
                "X-Credits": "ba2ca4a08e8691fd47754ad09927f7f9",
                "Referer": "https://app.xunjiepdf.com/linefanyi"
            },
            body: transBody
        });

        if (!res.ok) {
            throw new Error(`Błąd Xunjie (HTTP ${res.status}): ${res.body}`);
        }

        const data = res.json();
        if (data && data.txtcontent) {
            return data.txtcontent.replace(/\n /g, "\n");
        }

        if (data && data.message && data.code !== 10000) {
            throw new Error(`Xunjie błąd (${data.code}): ${data.message}`);
        }

        throw new Error("Nieoczekiwana odpowiedź Xunjie: " + res.body);
    }
};
