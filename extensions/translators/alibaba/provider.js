export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const rawFrom = (!fromLang || fromLang === "auto") ? "auto" : fromLang.toLowerCase();
        const rawTo = (!toLang) ? "pl" : toLang.toLowerCase();
        const userAgent = context.userAgent || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

        // 1. Pobranie tokenu CSRF z portalu Alibaba Translate
        let csrfToken = "";
        let csrfHeader = "X-XSRF-TOKEN_PROPERTY_ITEM";
        let csrfParam = "_csrf";

        try {
            const csrfRes = await context.fetch("https://translate.alibaba.com/api/translate/csrftoken", {
                headers: {
                    "User-Agent": userAgent,
                    "Referer": "https://translate.alibaba.com/"
                },
                timeout: 10
            });
            if (csrfRes.ok) {
                const csrfData = csrfRes.json();
                if (csrfData && csrfData.token) {
                    csrfToken = csrfData.token;
                    if (csrfData.headerName) csrfHeader = csrfData.headerName;
                    if (csrfData.parameterName) csrfParam = csrfData.parameterName;
                }
            }
        } catch {
            // Kontynuuj nawet jeśli pobranie CSRF się nie powiedzie
        }

        // 2. Wysłanie zapytania translacji do oficjalnego endpointu API
        const url = "https://translate.alibaba.com/api/translate/text";
        const bodyParams = [
            `srcLang=${encodeURIComponent(rawFrom)}`,
            `tgtLang=${encodeURIComponent(rawTo)}`,
            `domain=general`,
            `query=${encodeURIComponent(text)}`
        ];

        if (csrfToken) {
            bodyParams.push(`${encodeURIComponent(csrfParam)}=${encodeURIComponent(csrfToken)}`);
        }

        const headers = {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "User-Agent": userAgent,
            "Referer": "https://translate.alibaba.com/",
            "Origin": "https://translate.alibaba.com"
        };

        if (csrfToken && csrfHeader) {
            headers[csrfHeader] = csrfToken;
        }

        const res = await context.fetch(url, {
            method: "POST",
            headers: headers,
            body: bodyParams.join("&"),
            timeout: 15
        });

        if (!res.ok) {
            throw new Error(`Alibaba HTTP ${res.status}: ${res.body.slice(0, 100)}`);
        }

        let json;
        try {
            json = res.json();
        } catch {
            throw new Error(`Błąd parsowania odpowiedzi Alibaba: ${res.body.slice(0, 120)}`);
        }

        if (json && json.data && json.data.translateText) {
            return json.data.translateText.trim();
        }

        if (json && json.message) {
            throw new Error(`Alibaba API error: ${json.message}`);
        }

        throw new Error("Brak pola translateText w odpowiedzi Alibaba");
    }
};
