function stripHtmlTags(str) {
    let out = "";
    let inTag = false;
    for (let i = 0; i < str.length; i += 1) {
        const ch = str[i];
        if (ch === "<") inTag = true;
        else if (ch === ">" && inTag) inTag = false;
        else if (!inTag) out += ch;
    }
    return out;
}

export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const langMap = {
            "pl": "polish",
            "zh": "chinese-simplified",
            "zh-cn": "chinese-simplified",
            "zh-tw": "chinese-traditional",
            "es": "spanish",
            "fr": "french",
            "de": "german",
            "it": "italian",
            "ja": "japanese",
            "ko": "korean",
            "ru": "russian"
        };

        const rawTo = (!toLang) ? "pl" : toLang.toLowerCase();
        const target = langMap[rawTo] || "polish";

        const url = `https://dictionary.cambridge.org/search/direct/?datasetsearch=english-${target}&q=${encodeURIComponent(text.trim())}`;

        const res = await context.fetch(url, {
            headers: {
                "User-Agent": context.userAgent || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Accept": "text/html,application/xhtml+xml"
            },
            timeout: 15
        });

        if (!res.ok) {
            throw new Error(`Cambridge HTTP ${res.status}`);
        }

        const html = res.body;

        // Szukaj tłumaczeń w klasie trans dtrans
        const transRegex = /<span class="trans dtrans[^"]*"[^>]*>([\s\S]*?)<\/span>/g;
        let match;
        const results = [];
        while ((match = transRegex.exec(html)) !== null) {
            const clean = stripHtmlTags(match[1]).replace(/\s+/g, " ").trim();
            if (clean && !results.includes(clean)) {
                results.push(clean);
            }
        }

        if (results.length > 0) {
            return results.slice(0, 3).join("; ");
        }

        // Definicja alternatywna
        const defRegex = /<div class="def ddef_d db">([\s\S]*?)<\/div>/;
        const defMatch = defRegex.exec(html);
        if (defMatch) {
            return stripHtmlTags(defMatch[1]).replace(/\s+/g, " ").trim();
        }

        throw new Error("Cambridge Dictionary nie posiada hasła dla tego słowa");
    }
};
