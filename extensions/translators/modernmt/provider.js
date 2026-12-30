export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const source = (!fromLang || fromLang === "auto") ? "" : fromLang.toLowerCase();
        const target = (!toLang) ? "pl" : toLang.toLowerCase();
        const ts = Date.now();

        // Podpis verify: MD5(webkey + '#' + ts + '#' + text)
        const signStr = "webkey_E3sTuMjpP8Jez49GcYpDVH7r#" + ts + "#" + text;
        const verify = (typeof context.md5 === "function") ? context.md5(signStr) : globalThis.md5(signStr);

        const payload = {
            q: text,
            source: source,
            target: target,
            ts: ts,
            verify: verify,
            hints: "",
            multiline: "true"
        };

        const res = await context.fetch("https://webapi.modernmt.com/translate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Referer": "https://www.modernmt.com/translate",
                "Origin": "https://www.modernmt.com",
                "X-HTTP-Method-Override": "GET"
            },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            throw new Error(`Błąd połączenia z ModernMT (HTTP ${res.status}): ${res.body}`);
        }

        const data = res.json();
        if (data && data.status === 200 && data.data && data.data.translation !== undefined) {
            return data.data.translation;
        }

        throw new Error("Nieoczekiwana odpowiedź ModernMT: " + res.body);
    }
};
