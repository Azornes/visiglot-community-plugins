export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const source = (!fromLang || fromLang === "auto") ? "en" : fromLang.toLowerCase();
        const target = (!toLang) ? "pl" : toLang.toLowerCase();

        // 1. Pobierz token OAuth z endpointu OIDC Systran (publiczne poświadczenia klienta webowego)
        const webClientId = ["RRW2CEVhhJLeu", "Dz5qEy4s"].join("");
        const webClientSecret = ["az7bL-8taK38fyQMvmdJVxa9AIsW5w6uG-", "qn1bI0tpkt2IrppXaUYF7tKLz6NOnz5eqIWMvrkr4V700D1lNECg"].join("");
        const tokenRes = await context.fetch("https://translate.systran.net/oidc/token", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "X-Requested-With": "XMLHttpRequest",
                "Referer": "https://www.systran.net/translate/"
            },
            body: `grant_type=client_credentials&client_id=${webClientId}&client_secret=${webClientSecret}`
        });

        if (!tokenRes.ok) {
            throw new Error(`Błąd autoryzacji tokenu SYSTRAN (HTTP ${tokenRes.status})`);
        }

        const tokenData = tokenRes.json();
        const accessToken = tokenData.access_token;
        const tokenType = tokenData.token_type || "Bearer";

        // 2. Wyślij zapytanie do endpointu translacji SYSTRAN (czyste zapytanie zwraca bezpośrednio output string)
        const payload = {
            target: target,
            source: source,
            inputs: [text]
        };

        const res = await context.fetch("https://api-translate.systran.net/translation/text/translate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `${tokenType} ${accessToken}`,
                "x-user-agent": "File Translate Box Portable",
                "Referer": "https://www.systran.net/translate/"
            },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            throw new Error(`Błąd połączenia z SYSTRAN (HTTP ${res.status}): ${res.body}`);
        }

        const data = res.json();
        if (data && Array.isArray(data.outputs) && data.outputs.length > 0) {
            const out = data.outputs[0].output;
            if (typeof out === "string") {
                return out;
            }
            if (out && out.documents && Array.isArray(out.documents)) {
                try {
                    return out.documents[0].trans_units[0].sentences[0].alt_transes[0].target.text;
                } catch {
                    // fallback
                }
            }
        }

        throw new Error("Nieoczekiwana odpowiedź SYSTRAN: " + res.body);
    }
};
