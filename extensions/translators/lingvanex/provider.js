export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const langMap = {
            "pl": "pl_PL",
            "en": "en_GB",
            "de": "de_DE",
            "fr": "fr_FR",
            "es": "es_ES",
            "it": "it_IT",
            "ru": "ru_RU",
            "uk": "uk_UA",
            "ja": "ja_JP",
            "ko": "ko_KR",
            "zh": "zh-Hans_CN",
            "zh-cn": "zh-Hans_CN",
            "zh-tw": "zh-Hant_TW",
            "pt": "pt_PT",
            "cs": "cs_CZ",
            "nl": "nl_NL",
            "sv": "sv_SE",
            "tr": "tr_TR",
            "ar": "ar_EG"
        };

        const srcKey = (!fromLang || fromLang === "auto") ? "en" : fromLang.toLowerCase();
        const tgtKey = (!toLang) ? "pl" : toLang.toLowerCase();

        const source = langMap[srcKey] || (srcKey.includes("_") ? srcKey : srcKey + "_" + srcKey.toUpperCase());
        const target = langMap[tgtKey] || (tgtKey.includes("_") ? tgtKey : tgtKey + "_" + tgtKey.toUpperCase());

        // 1. Pobierz stronę Lingvanex i wyciągnij API_BEARER_TOKEN
        const hostRes = await context.fetch("https://lingvanex.com/en/translate/", {
            headers: {
                "Accept-Language": "en-US,en;q=0.9",
                "Referer": "https://lingvanex.com/"
            }
        });

        if (!hostRes.ok) {
            throw new Error(`Nie udało się połączyć ze stroną Lingvanex (HTTP ${hostRes.status})`);
        }

        const html = hostRes.body;
        const tokenMatch = html.match(/API_BEARER_TOKEN\s*=\s*['"]([^'"]+)['"]/);
        if (!tokenMatch) {
            throw new Error("Nie znaleziono API_BEARER_TOKEN na stronie Lingvanex");
        }

        const token = tokenMatch[1].trim();
        const authHeader = token.startsWith("Bearer ") ? token : "Bearer " + token;

        // 2. Wyślij zapytanie do endpointu translacji Lingvanex
        const payload = {
            from: source,
            to: target,
            data: text,
            platform: "dp"
        };

        const res = await context.fetch("https://api-b2b.backenster.com/b1/api/v3/translate/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": authHeader,
                "Referer": "https://lingvanex.com/en/translate/"
            },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            throw new Error(`Błąd połączenia z Lingvanex (HTTP ${res.status}): ${res.body}`);
        }

        const data = res.json();
        if (data && data.result !== undefined) {
            return data.result;
        }

        if (data && data.err) {
            throw new Error("Błąd API Lingvanex: " + data.err);
        }

        throw new Error("Nieoczekiwana odpowiedź Lingvanex: " + res.body);
    }
};
