function utf8Bytes(str) {
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
        let c = str.charCodeAt(i);
        if (c < 0x80) {
            bytes.push(c);
        } else if (c < 0x800) {
            bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
        } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
            const c2 = str.charCodeAt(++i);
            const cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
            bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
        } else {
            bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
        }
    }
    return bytes;
}

function sha256Hex(str) {
    const K = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const bytes = utf8Bytes(str);
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen >>> 0;
    bytes.push(
        (hi >>> 24) & 0xff, (hi >>> 16) & 0xff, (hi >>> 8) & 0xff, hi & 0xff,
        (lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff
    );
    const w = new Array(64);
    for (let i = 0; i < bytes.length; i += 64) {
        for (let t = 0; t < 16; t++) {
            const j = i + t * 4;
            w[t] = (bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3];
        }
        for (let t = 16; t < 64; t++) {
            const s0 = ((w[t - 15] >>> 7) | (w[t - 15] << 25)) ^ ((w[t - 15] >>> 18) | (w[t - 15] << 14)) ^ (w[t - 15] >>> 3);
            const s1 = ((w[t - 2] >>> 17) | (w[t - 2] << 15)) ^ ((w[t - 2] >>> 19) | (w[t - 2] << 13)) ^ (w[t - 2] >>> 10);
            w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
        }
        let [a, b, c, d, e, f, g, h] = H;
        for (let t = 0; t < 64; t++) {
            const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
            const ch = (e & f) ^ (~e & g);
            const temp1 = (h + S1 + ch + K[t] + w[t]) | 0;
            const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) | 0;
            h = g; g = f; f = e; e = (d + temp1) | 0; d = c; c = b; b = a; a = (temp1 + temp2) | 0;
        }
        H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
        H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
}

function truncateYoudaoInput(q) {
    const chars = Array.from(String(q || ""));
    if (chars.length <= 20) return chars.join("");
    return `${chars.slice(0, 10).join("")}${chars.length}${chars.slice(-10).join("")}`;
}

async function callYoudaoOfficialApi(text, fromCode, toCode, appKey, appSecret, context) {
    const salt = `${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    const curtime = String(Math.floor(Date.now() / 1000));
    const input = truncateYoudaoInput(text);
    const sign = sha256Hex(`${appKey}${input}${salt}${curtime}${appSecret}`);
    const body =
        `q=${encodeURIComponent(text)}` +
        `&from=${encodeURIComponent(fromCode)}` +
        `&to=${encodeURIComponent(toCode)}` +
        `&appKey=${encodeURIComponent(appKey)}` +
        `&salt=${encodeURIComponent(salt)}` +
        `&sign=${encodeURIComponent(sign)}` +
        `&signType=v3` +
        `&curtime=${encodeURIComponent(curtime)}`;
    const res = await context.fetch("https://openapi.youdao.com/api", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "User-Agent": context.userAgent || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        },
        body,
        timeout: 12
    });
    if (!res.ok) {
        throw new Error(`Youdao API HTTP ${res.status}`);
    }
    const json = res.json();
    if (json && String(json.errorCode) === "0" && Array.isArray(json.translation) && json.translation.length > 0) {
        return json.translation.join("\n").trim();
    }
    throw new Error(`Youdao API errorCode: ${(json && json.errorCode) || "unknown"}`);
}

export default {
    async translate(text, fromLang, toLang, context) {
        if (!text || !text.trim()) {
            return "";
        }

        const langMap = {
            "zh": "zh-CHS",
            "zh-cn": "zh-CHS",
            "zh-tw": "zh-CHT",
            "en": "en",
            "ja": "ja",
            "ko": "ko",
            "fr": "fr",
            "es": "es",
            "ru": "ru",
            "de": "de"
        };

        const rawFrom = (!fromLang || fromLang === "auto") ? "auto" : fromLang.toLowerCase();
        const rawTo = (!toLang) ? "pl" : toLang.toLowerCase();

        const from = (rawFrom === "auto") ? "auto" : (langMap[rawFrom] || rawFrom);
        const nativeTo = langMap[rawTo];

        const cfg = (context && context.config) || {};
        const appKey = String(cfg.app_key || (context && context.appKey) || "").trim();
        const appSecret = String(cfg.app_secret || (context && context.appSecret) || "").trim();
        if (appKey && appSecret) {
            return await callYoudaoOfficialApi(text, from, nativeTo || rawTo, appKey, appSecret, context);
        }

        const callYoudaoDemo = async (srcText, srcFrom, srcTo) => {
            const url = "https://aidemo.youdao.com/trans";
            const formBody = `q=${encodeURIComponent(srcText)}&from=${encodeURIComponent(srcFrom)}&to=${encodeURIComponent(srcTo)}`;

            const res = await context.fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                    "User-Agent": context.userAgent || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                    "Referer": "https://ai.youdao.com/"
                },
                body: formBody,
                timeout: 8
            });

            if (!res.ok) {
                throw new Error(`Youdao HTTP ${res.status}`);
            }

            const json = res.json();
            if (json && Array.isArray(json.translation) && json.translation.length > 0) {
                return json.translation.join("\n").trim();
            }
            if (json && json.errorCode && String(json.errorCode) !== "0") {
                throw new Error(`Youdao errorCode: ${json.errorCode}`);
            }

            throw new Error("Brak pola translation w Youdao");
        };

        return await translateWithPivotFallback(
            text,
            from,
            rawTo,
            nativeTo,
            callYoudaoDemo,
            context,
            { timeout: 8 }
        );
    }
};
