export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const from = (!fromLang || fromLang === "auto") ? "auto" : fromLang.toLowerCase();
        const to = (!toLang) ? "pl" : toLang.toLowerCase();

        const errors = [];

        // 1. Google Translate (Tokenless client)
        try {
            return await translateViaGoogleFallback(text, from, to, {
                fetch: context.fetch,
                userAgent: context.userAgent,
                timeout: 10,
                tryGtx: false
            });
        } catch (e) {
            errors.push(`Google: ${e.message}`);
        }

        // 2. Lingva Translate
        try {
            const lingvaUrl = `https://lingva.ml/api/v1/${encodeURIComponent(from)}/${encodeURIComponent(to)}/${encodeURIComponent(text)}`;
            const res = await context.fetch(lingvaUrl, {
                headers: { "Accept": "application/json" },
                timeout: 10
            });
            if (res.ok) {
                const json = res.json();
                if (json && json.translation) return json.translation;
            }
        } catch (e) {
            errors.push(`Lingva: ${e.message}`);
        }

        // 3. MyMemory Translate
        try {
            const pair = `${from}|${to}`;
            const myMemoryUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(pair)}`;
            const res = await context.fetch(myMemoryUrl, {
                headers: { "Accept": "application/json" },
                timeout: 10
            });
            if (res.ok) {
                const json = res.json();
                if (json && json.responseData && json.responseData.translatedText) {
                    return json.responseData.translatedText;
                }
            }
        } catch (e) {
            errors.push(`MyMemory: ${e.message}`);
        }

        throw new Error(`Wszystkie silniki z kaskady Fallback zawiodły: ${errors.join("; ")}`);
    }
};
