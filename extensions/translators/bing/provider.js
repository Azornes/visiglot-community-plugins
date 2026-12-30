export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const source = (!fromLang || fromLang === "auto") ? "auto-detect" : fromLang.toLowerCase();
        const target = (!toLang) ? "pl" : toLang.toLowerCase();

        // 1. Pobierz stronę Bing Translator i wyciągnij tokeny sesyjne
        const hostRes = await context.fetch("https://www.bing.com/Translator", {
            headers: {
                "Accept-Language": "en-US,en;q=0.9",
                "Referer": "https://www.bing.com/"
            }
        });

        if (!hostRes.ok) {
            throw new Error(`Nie udało się połączyć ze stroną Bing Translator (HTTP ${hostRes.status})`);
        }

        const html = hostRes.body;

        const igMatch = html.match(/IG:"([^"]+)"/);
        if (!igMatch) {
            throw new Error("Nie znaleziono tokenu IG w kodzie strony Bing");
        }
        const ig = igMatch[1];

        const iidMatch = html.match(/data-iid="([^"]+)"/);
        const iid = iidMatch ? iidMatch[1] : "translator.5028";

        const paramsMatch = html.match(/var params_AbusePreventionHelper\s*=\s*(\[.*?\]);/);
        if (!paramsMatch) {
            throw new Error("Nie znaleziono parametrów zabezpieczeń Bing (AbusePreventionHelper)");
        }

        const [key, token] = JSON.parse(paramsMatch[1]);

        // 2. Wyślij żądanie translacji do endpointu ttranslatev3
        const apiUrl = `https://www.bing.com/ttranslatev3?isVertical=1&IG=${encodeURIComponent(ig)}&IID=${encodeURIComponent(iid)}`;
        const bodyParams = [
            `&fromLang=${encodeURIComponent(source)}`,
            `&to=${encodeURIComponent(target)}`,
            `&text=${encodeURIComponent(text)}`,
            `&token=${encodeURIComponent(token)}`,
            `&key=${encodeURIComponent(key)}`
        ].join("");

        const res = await context.fetch(apiUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "Referer": "https://www.bing.com/Translator",
                "Accept": "application/json"
            },
            body: bodyParams
        });

        if (!res.ok) {
            throw new Error(`Błąd zapytania translacji Bing (HTTP ${res.status}): ${res.body}`);
        }

        const data = res.json();
        if (Array.isArray(data) && data.length > 0 && data[0].translations && data[0].translations.length > 0) {
            return data[0].translations[0].text;
        }

        throw new Error("Nieoczekiwany format odpowiedzi z Bing Translator: " + res.body);
    }
};
