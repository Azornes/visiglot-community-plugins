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
            "ja": "jp",
            "ko": "kor",
            "fr": "fra",
            "es": "spa",
            "ru": "ru",
            "de": "de",
            "it": "it"
        };

        const rawFrom = (!fromLang || fromLang === "auto") ? "auto" : fromLang.toLowerCase();
        const rawTo = (!toLang) ? "pl" : toLang.toLowerCase();

        const from = (rawFrom === "auto") ? "auto" : (langMap[rawFrom] || rawFrom);
        const to = langMap[rawTo] || rawTo;

        const cfg = (context && context.config) || {};
        const appid = String(cfg.app_id || cfg.baiduAppId || (context && context.baiduAppId) || "").trim();
        const secret = String(
            cfg.secret_key ||
                cfg.baiduSecretKey ||
                cfg.api_key ||
                (context && (context.baiduSecretKey || context.baiduApiKey)) ||
                ""
        ).trim();

        // 1. Jeśli podano klucze w ustawieniach Baidu
        if (appid && secret) {
            const salt = Date.now().toString();
            const md5Fn = (typeof context.md5 === "function") ? context.md5 : globalThis.md5;
            const sign = md5Fn("" + appid + text + salt + secret);

            const url = `https://fanyi-api.baidu.com/api/trans/vip/translate?q=${encodeURIComponent(text)}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&appid=${encodeURIComponent(appid)}&salt=${encodeURIComponent(salt)}&sign=${encodeURIComponent(sign)}`;

            const res = await context.fetch(url, {
                headers: { "Accept": "application/json" }
            });

            if (res.ok) {
                const json = res.json();
                if (json && Array.isArray(json.trans_result) && json.trans_result.length > 0) {
                    return json.trans_result.map(item => item.dst || "").join("\n").trim();
                }
                if (json && json.error_msg) {
                    throw new Error(`Baidu API: ${json.error_msg} (${json.error_code})`);
                }
            }
        }

        // 2. Web endpoint Baidu
        const webUrl = "https://fanyi.baidu.com/transapi";
        const res = await context.fetch(webUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "User-Agent": context.userAgent || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Referer": "https://fanyi.baidu.com/"
            },
            body: `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&query=${encodeURIComponent(text)}`
        });

        if (res.ok) {
            const json = res.json();
            if (json && Array.isArray(json.data) && json.data.length > 0) {
                return json.data.map(item => item.dst || "").join("\n").trim();
            }
            if (json && json.errno) {
                throw new Error(`Baidu Fanyi zablokował zapytanie webowe (errno ${json.errno}) — podaj App ID i Secret Key w Ustawieniach wtyczki`);
            }
        }

        throw new Error(`Baidu Fanyi: HTTP ${res.status} - ${res.body.slice(0, 100)}`);
    }
};
