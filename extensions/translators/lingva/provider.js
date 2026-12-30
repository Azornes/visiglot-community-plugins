export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const from = (!fromLang || fromLang === "auto") ? "auto" : fromLang.toLowerCase();
        const to = (!toLang) ? "pl" : toLang.toLowerCase();

        const cfg = (context && context.config) || {};
        const customHost = String(cfg.api_url || cfg.apiUrl || "").trim().replace(/\/+$/, "");
        const hosts = [];
        if (customHost) {
            hosts.push(customHost);
        }
        for (const h of ["https://lingva.ml", "https://lingva.thedaviddelta.com", "https://lingva.lunar.icu"]) {
            if (!hosts.includes(h)) {
                hosts.push(h);
            }
        }

        let lastError = null;
        for (const host of hosts) {
            const url = `${host}/api/v1/${encodeURIComponent(from)}/${encodeURIComponent(to)}/${encodeURIComponent(text)}`;
            try {
                const res = await context.fetch(url, {
                    headers: {
                        "Accept": "application/json"
                    },
                    timeout: 4
                });

                if (!res.ok) {
                    lastError = new Error(`Lingva HTTP ${res.status}: ${res.body.slice(0, 120)}`);
                    continue;
                }

                const json = res.json();
                if (json && json.translation) {
                    return json.translation;
                }
                lastError = new Error("Lingva nie zwróciło pola translation");
            } catch (err) {
                lastError = err;
            }
        }

        // Anonimowy fallback bez cookies/telemetrii (tożsama baza Google Translate co Lingva Proxy)
        try {
            return await translateViaGoogleFallback(text, from, to, {
                fetch: context.fetch,
                userAgent: context.userAgent,
                timeout: 8
            });
        } catch (e) {
            lastError = e;
        }

        throw lastError || new Error("Lingva niedostępne");
    }
};
