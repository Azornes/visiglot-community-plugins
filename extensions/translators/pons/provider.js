function generateUuidV4() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

function normalizePonsCode(code) {
    if (!code || code === "auto") return "";
    const lower = String(code).toLowerCase().trim();
    const map = {
        "zh-cn": "zh",
        "zh-hans": "zh",
        "zh-tw": "zh",
        "zh-hant": "zh",
        "en-us": "en",
        "en-gb": "en",
        "pt-br": "pt",
        "pt-pt": "pt",
        "ua": "uk"
    };
    return map[lower] || lower.split(/[-_]/)[0];
}

export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const from = normalizePonsCode(fromLang);
        const to = normalizePonsCode(toLang) || "pl";

        const payload = {
            targetLanguage: to,
            text: text,
            impressionId: generateUuidV4()
        };
        if (from) {
            payload.sourceLanguage = from;
        }

        const res = await context.fetch("https://api.pons.com/text-translation-web/v4/translate?locale=en", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                "User-Agent": context.userAgent || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Origin": "https://en.pons.com",
                "Referer": "https://en.pons.com/"
            },
            body: JSON.stringify(payload),
            timeout: 15
        });

        if (!res.ok) {
            throw new Error(`PONS API HTTP ${res.status}: ${(res.body || "").slice(0, 120)}`);
        }

        let json;
        try {
            json = res.json();
        } catch {
            throw new Error("Nieoczekiwana odpowiedź PONS (nieprawidłowy JSON)");
        }

        if (json && typeof json.text === "string" && json.text.trim()) {
            return json.text.trim();
        }

        throw new Error("Brak pola text w odpowiedzi PONS API");
    }
};
