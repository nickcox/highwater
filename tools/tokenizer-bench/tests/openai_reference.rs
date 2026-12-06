// Public expected token IDs from OpenAI Cookbook's "Comparing encodings" examples,
// openai/openai-cookbook at dfd760b4de0bd175b51ad05b9b5260c36dfea09c,
// examples/How_to_count_tokens_with_tiktoken.ipynb. Not a provider-usage test.
#[test]
fn cookbook_token_ids_and_counts_match() {
    let rows: &[(&str, &str, &[u32])] = &[
        (
            "r50k_base",
            "antidisestablishmentarianism",
            &[415, 29207, 44390, 3699, 1042],
        ),
        (
            "p50k_base",
            "antidisestablishmentarianism",
            &[415, 29207, 44390, 3699, 1042],
        ),
        (
            "cl100k_base",
            "antidisestablishmentarianism",
            &[519, 85342, 34500, 479, 8997, 2191],
        ),
        (
            "o200k_base",
            "antidisestablishmentarianism",
            &[493, 129901, 376, 160388, 21203, 2367],
        ),
        ("r50k_base", "2 + 2 = 4", &[17, 1343, 362, 796, 604]),
        ("p50k_base", "2 + 2 = 4", &[17, 1343, 362, 796, 604]),
        (
            "cl100k_base",
            "2 + 2 = 4",
            &[17, 489, 220, 17, 284, 220, 19],
        ),
        ("o200k_base", "2 + 2 = 4", &[17, 659, 220, 17, 314, 220, 19]),
        (
            "r50k_base",
            "お誕生日おめでとう",
            &[
                2515, 232, 45739, 243, 37955, 33768, 98, 2515, 232, 1792, 223, 30640, 30201, 29557,
            ],
        ),
        (
            "p50k_base",
            "お誕生日おめでとう",
            &[
                2515, 232, 45739, 243, 37955, 33768, 98, 2515, 232, 1792, 223, 30640, 30201, 29557,
            ],
        ),
        (
            "cl100k_base",
            "お誕生日おめでとう",
            &[33334, 45918, 243, 21990, 9080, 33334, 62004, 16556, 78699],
        ),
        (
            "o200k_base",
            "お誕生日おめでとう",
            &[8930, 9697, 243, 128225, 8930, 17693, 4344, 48669],
        ),
    ];
    for (family, text, ids) in rows {
        let enc = tiktoken::get_encoding(family).unwrap();
        assert_eq!(enc.encode(text), *ids, "{family}");
        assert_eq!(enc.count(text), ids.len(), "{family}");
    }
}
