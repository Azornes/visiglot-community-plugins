export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const source = (!fromLang || fromLang === "auto") ? "" : fromLang.toLowerCase();
        const target = (!toLang) ? "pl" : toLang.toLowerCase();

        const payload = {
            q: text,
            source: source,
            target: target,
            source_hint: "",
            style: "faithful",
            content_type: "text/plain",
            adapt_to: [],
            glossaries: [],
            instructions: []
        };

        const res = await context.fetch("https://webapi.laratranslate.com/translate/segmented", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Lara_Client": "Webapp",
                "Referer": "https://laratranslate.com/translate",
                "Origin": "https://laratranslate.com"
            },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            throw new Error(`Błąd połączenia z Lara Translate (HTTP ${res.status}): ${res.body}`);
        }

        const data = res.json();
        if (data && data.content && Array.isArray(data.content.translations)) {
            return data.content.translations.map(t => t.translation || "").join("");
        }

        throw new Error("Nieoczekiwana odpowiedź Lara Translate: " + res.body);
    }
};
