use abi_stable::std_types::{RBoxError, ROk, RResult, RStr, RString};
use ocr_translator_sdk::*;
use reqwest::blocking::Client;
use reqwest::header::{HeaderMap, HeaderValue, USER_AGENT};
use serde_json::Value;

pub struct GoogleFreeTranslator {
    client: Client,
}

impl Default for GoogleFreeTranslator {
    fn default() -> Self {
        Self::new()
    }
}

impl GoogleFreeTranslator {
    pub fn new() -> Self {
        Self {
            client: Client::new(),
        }
    }
}

impl TranslatorEngine for GoogleFreeTranslator {
    fn init(&mut self, _config_json: RStr<'_>) -> RResult<(), RBoxError> {
        ROk(())
    }

    fn translate(
        &self,
        text: RStr<'_>,
        from: RStr<'_>,
        to: RStr<'_>,
    ) -> RResult<RString, RBoxError> {
        let params = google_translate_query_params(text.as_str(), from.as_str(), to.as_str());

        let mut headers = HeaderMap::new();
        headers.insert(
            USER_AGENT,
            HeaderValue::from_static(GOOGLE_TRANSLATE_USER_AGENT),
        );

        let res = match self
            .client
            .get(GOOGLE_TRANSLATE_URL)
            .headers(headers)
            .query(&params)
            .send()
        {
            Ok(r) => r,
            Err(e) => {
                return RResult::RErr(RBoxError::new(std::io::Error::other(e.to_string())));
            }
        };

        if !res.status().is_success() {
            return RResult::RErr(RBoxError::new(std::io::Error::other(format!(
                "HTTP error {}",
                res.status()
            ))));
        }

        let json: Value = match res.json() {
            Ok(j) => j,
            Err(e) => {
                return RResult::RErr(RBoxError::new(std::io::Error::other(e.to_string())));
            }
        };

        let result = parse_google_translate_response(&json, text.as_str());
        ROk(RString::from(result))
    }
}

export_visiglot_plugin!(name: "Google Translate", translator: GoogleFreeTranslator::new());

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn test_google_free_plugin_exports_default_and_init() {
        assert_eq!(plugin_name().as_str(), "Google Translate");
        assert!(create_translator().is_some());

        let mut plugin = GoogleFreeTranslator::default();
        assert!(plugin.init(RStr::from("")).is_ok());
        assert!(plugin.init(RStr::from(r#"{"unused":true}"#)).is_ok());
        assert!(plugin.init(RStr::from("{malformed")).is_ok());

        let _new_plugin = GoogleFreeTranslator::new();
        assert!(GOOGLE_TRANSLATE_URL.starts_with("https://"));
        assert!(!GOOGLE_TRANSLATE_USER_AGENT.is_empty());
    }

    #[test]
    fn test_google_translate_query_params_mapping() {
        let params = google_translate_query_params("Cześć\n世界", "auto", "zh");
        assert_eq!(
            params,
            [
                ("client", "dict-chrome-ex"),
                ("sl", "auto"),
                ("tl", "zh-CN"),
                ("q", "Cześć\n世界"),
            ]
        );

        let params_names = google_translate_query_params("", "Polish", "unknown-lang");
        assert_eq!(params_names[1], ("sl", "pl"));
        assert_eq!(params_names[2], ("tl", "en"));
        assert_eq!(params_names[3], ("q", ""));
    }

    #[test]
    fn test_parse_google_translate_response_formats_and_malformed_inputs() {
        assert_eq!(
            parse_google_translate_response(&json!([["Witaj", "Hello"]]), "fb"),
            "Witaj"
        );
        assert_eq!(
            parse_google_translate_response(&json!(["Cześć"]), "fb"),
            "Cześć"
        );
        assert_eq!(
            parse_google_translate_response(
                &json!({
                    "sentences": [
                        { "trans": "Pierwsze " },
                        { "orig": "ignored" },
                        { "trans": 42 },
                        { "trans": "drugie" }
                    ]
                }),
                "fb"
            ),
            "Pierwsze drugie"
        );

        for malformed in [
            json!(null),
            json!(true),
            json!(123),
            json!("raw string"),
            json!({}),
            json!([]),
            json!([[]]),
            json!([[null]]),
            json!([123]),
            json!({ "sentences": [] }),
            json!({ "sentences": [{ "orig": "only orig" }] }),
            json!({ "sentences": [{ "trans": "" }] }),
        ] {
            assert_eq!(
                parse_google_translate_response(&malformed, "fallback"),
                "fallback",
                "unexpected result for {malformed}"
            );
        }
    }
}
