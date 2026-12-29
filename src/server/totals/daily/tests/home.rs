//! Exercise the real router and the worker one publication at a time.
use super::*;
use crate::{
    analysis::{AnalysisConfig, TokenizationPolicy},
    server::{self, AppState},
};
use axum::{
    body::{to_bytes, Body},
    http::Request,
};
use serde_json::{json, Value};
use tower::ServiceExt;

struct Client {
    state: AppState,
    runtime: tokio::runtime::Runtime,
}
impl Client {
    fn new(sessions: Vec<SessionFile>) -> Self {
        let state = server::tests::test_state_with_executor(
            sessions,
            AnalysisConfig {
                tokenization: TokenizationPolicy::Off,
                perf_diagnostics: false,
            },
            Arc::default(),
            Arc::new(server::execute_analysis),
        );
        Self {
            state,
            runtime: tokio::runtime::Builder::new_current_thread()
                .enable_all()
                .build()
                .unwrap(),
        }
    }
    fn send(&self, req: Request<Body>, status: u16) -> Vec<u8> {
        let api = req.uri().path() == "/api/statistics";
        let app = server::local_origin::protect(server::router(self.state.clone()), 3030);
        self.runtime.block_on(async {
            let response = app.oneshot(req).await.unwrap();
            if api && status != 403 {
                assert_eq!(response.headers()["cache-control"], "private, no-store");
            }
            let actual = response.status();
            let bytes = to_bytes(response.into_body(), 10_000_000).await.unwrap();
            assert_eq!(
                actual,
                status,
                "{}",
                String::from_utf8_lossy(&bytes[..bytes.len().min(200)])
            );
            bytes.to_vec()
        })
    }
    fn get(&self, path: &str) {
        self.send(
            Request::get(path)
                .header("host", "localhost:3030")
                .body(Body::empty())
                .unwrap(),
            200,
        );
    }
    fn request(&self, body: Value, status: u16) -> Value {
        serde_json::from_slice(&self.send(post(body), status)).unwrap()
    }
    fn query(&self, body: Value) -> Value {
        self.request(body, 200)
    }
    fn catalog(&self) -> &SessionCatalog {
        &self.state.catalog
    }
    fn load(&self, worker: &mut Worker, scanner: &MixedScanner) {
        let pending = self.query(json!({}));
        assert_eq!(pending["status"], "pending");
        assert!(pending.get("figures").is_none());
        finish(worker, self.catalog(), scanner);
    }
}
fn post(body: Value) -> Request<Body> {
    Request::post("/api/statistics")
        .header("host", "localhost:3030")
        .header("content-type", "application/json")
        .body(Body::from(body.to_string()))
        .unwrap()
}
fn dated() -> String {
    PI.replace(
        r#""id":"u","#,
        r#""id":"u","timestamp":"2026-10-01T00:00:00Z","#,
    )
}
fn near(v: &Value, n: f64) {
    assert!((v.as_f64().unwrap() - n).abs() < 1e-9, "{v} != {n}");
}

#[test]
fn bundled_filters_match_legacy_pages_and_fall_back_individually() {
    for (sessions, width) in [(1, 1), (129, 4), (129, 80)] {
        let f = Fixture::new(0);
        for i in 0..sessions {
            let log = dated()
                .replace("example", &format!("session{i}"))
                .replace(r#""model":"a""#, &format!(r#""model":"a{i:0width$}""#));
            fs::write(f.sources.pi_roots[0].join(format!("{i}.jsonl")), log).unwrap();
        }
        let scanner = f.scanner();
        let c = Client::new(scan(&scanner));
        c.load(&mut f.worker(), &scanner);
        let full = c.query(json!({"period":"all","options":{"limit":128}}));
        assert!(full.get("filterOptions").is_none());
        assert!(full.get("selectedOptions").is_none());
        let bundled =
            c.query(json!({"period":"all","includeFilterOptions":true,"options":{"limit":0}}));
        assert_eq!(bundled["options"]["items"], json!([]));
        let bytes = |v: &Value| serde_json::to_vec(v).unwrap().len();
        let mut before = bytes(&full);
        let mut after = bytes(&bundled);
        for dimension in ["project", "agent", "model", "provider"] {
            let legacy = c.query(json!({"period":"all","revision":full["revision"],"choices":dimension,"options":{"limit":128},"chart":{"limit":0},"groups":{"limit":0},"sessions":{"limit":0}}));
            before += bytes(&legacy);
            let page = &bundled["filterOptions"][dimension];
            if width == 80 && dimension == "model" {
                assert!(page.is_null());
                after += bytes(&legacy);
            } else {
                assert_eq!(page, &legacy["options"]);
            }
        }
        eprintln!("{sessions} sessions, width {width}: {before} -> {after} bytes");
        assert!(after < before);
        let last = c.query(json!({"choices":"model","options":{"offset":sessions,"limit":1}}));
        let selected = &last["options"]["items"][0];
        let filtered = c.query(json!({"includeFilterOptions":true,"model":selected["ref"]}));
        assert_eq!(&filtered["selectedOptions"]["model"], selected);
    }
}

#[test]
fn worked_example_pages_and_selection() {
    let f = Fixture::new(0);
    fs::write(f.sources.pi_roots[0].join("session.jsonl"), dated()).unwrap();
    let scanner = f.scanner();
    let c = Client::new(scan(&scanner));
    let id = c.catalog().snapshot().unwrap().sessions[0].id.clone();
    c.get("/api/sessions");
    c.get(&format!("/api/sessions/{id}/analysis"));
    c.get("/");
    assert!(c.catalog().snapshot().unwrap().statistics_scan.is_none());
    c.load(&mut f.worker(), &scanner);
    let mut req = json!({"period":"all","group":"model","choices":"model","groups":{"limit":1},"list":{"modelSession":id,"models":{"offset":1}}});
    let full = c.query(req.clone());
    assert_eq!(full["status"], "complete");
    assert_eq!(full["progress"]["checked"], 1);
    assert_eq!(full["figures"]["active"], 1);
    assert_eq!(full["figures"]["prompts"], 1);
    near(&full["figures"]["tokens"], 405.);
    for (sample, second) in [("tokens", 5), ("cache", 100)] {
        assert_eq!(
            full["figures"]["details"][sample],
            json!({
                "qualifying":2,"missingInput":0,"missingSecond":0,"missingBoth":0,
                "unavailable":0,"sums":[400,second]
            })
        );
    }
    near(&full["figures"]["perPrompt"], 0.6);
    near(&full["figures"]["cacheShare"], 0.25);
    near(&full["figures"]["details"]["recorded"]["bounds"][1], 0.6);
    assert_eq!(full["sessions"]["models"]["items"][0]["calls"], 1);
    assert_eq!(full["chart"]["total"], 2);
    assert_eq!(full["groups"]["total"], 2);
    assert_eq!(full["groups"]["items"][0]["group"]["name"], "b");
    let first = &full["chart"]["items"][0];
    let second = &full["chart"]["items"][1];
    near(&first["figures"]["cacheShare"], 0.8);
    near(&second["figures"]["cacheShare"], 20. / 300.);
    assert!(second["figures"]["perPrompt"].is_null());
    req["revision"] = full["revision"].clone();
    req["list"] = json!({});
    req["groups"] = json!({"offset":1});
    req["chart"] = json!({"offset":1});
    let page = c.query(req.clone());
    assert_eq!(&page["chart"]["items"][0], second);
    assert_eq!(page["groups"]["items"][0]["group"]["name"], "a");
    req["groups"] = json!({});
    req["interval"] = first["interval"]["start"].clone();
    let selected = c.query(req.clone());
    assert_eq!(selected["chart"], page["chart"]);
    assert_eq!(selected["selected"], first["interval"]);
    assert_eq!(selected["figures"], first["figures"]);
    assert_eq!(selected["sessions"]["items"][0]["direct"]["peakInput"], 100);
    req["model"] = full["options"]["items"][1]["ref"].clone();
    let filtered = c.query(req);
    assert_eq!(filtered["figures"]["prompts"], 1);
    assert_eq!(filtered["sessions"]["matches"], 0);
    assert!(filtered["figures"]["cost"].is_null());
    let long =
        c.query(json!({"from":"2000-01-01","to":"2020-01-01","chart":{"offset":7305,"limit":1}}));
    assert_eq!(long["chart"]["items"][0]["interval"]["start"], "2020-01-01");
    assert_eq!(c.query(json!({}))["chart"]["total"], 90);
    c.get(&format!("/api/sessions/{id}/analysis"));
}

#[test]
fn prompt_only_and_child_only_matches() {
    let f = Fixture::new(0);
    let root = &f.sources.pi_roots[0];
    fs::write(
        root.join("empty.jsonl"),
        dated() + r#"{"type":"message","id":"v","parentId":"u","message":{"role":"user","content":[{"type":"text","text":"again"}]}}
"#,
    )
    .unwrap();
    fs::write(
        root.join("parent.jsonl"),
        dated().replace("example", "parent"),
    )
    .unwrap();
    fs::write(
        root.join("child.jsonl"),
        dated()
            .replace("example", "child")
            .replace("question", "needle"),
    )
    .unwrap();
    let scanner = f.scanner();
    let mut sessions = scan(&scanner);
    let parent = sessions
        .iter_mut()
        .find(|s| s.file_name == "parent.jsonl")
        .unwrap();
    parent.working_directory = Some("/demo/Atlas".into());
    parent.first_prompt = None;
    parent.git_branch = Some("main".into());
    parent.git_branches = (0..21).map(|i| format!("topic-{i}")).collect();
    let id = parent.id.clone();
    let child = sessions
        .iter_mut()
        .find(|s| s.file_name == "child.jsonl")
        .unwrap();
    child.parent_reference = Some(id.clone());
    child.working_directory = None;
    child.fallback_id = Some("12345678".into());
    assert!(serde_json::to_value(&child)
        .unwrap()
        .get("fallbackId")
        .is_none());
    let mut c = Client::new(sessions);
    let index = Index::default();
    c.state.prompt_index = Some(index.clone());
    let mut worker = Worker {
        cache: Some(Cache::in_memory(&index).unwrap()),
        index: Some(index),
        ..Default::default()
    };
    c.load(&mut worker, &scanner);
    let all = c.query(json!({"period":"all"}));
    assert_eq!(all["figures"]["prompts"], 2);
    assert_eq!(all["figures"]["active"], 2);
    near(&all["figures"]["perPrompt"], 0.6);
    let mut req = json!({"period":"all","project":all["options"]["items"][0]["ref"],"list":{"tree":true,"text":"needle","over":0.5}});
    let tree = c.query(req.clone());
    assert_eq!(tree["figures"]["prompts"], 1);
    assert_eq!(tree["figures"]["active"], 1);
    assert_eq!(tree["sessions"]["matches"], 1);
    let row = &tree["sessions"]["items"][0];
    assert_eq!(row["id"], id);
    assert_eq!(row["metadata"].get("firstPrompt"), Some(&Value::Null));
    assert_eq!(row["metadata"]["gitBranch"], "main");
    let first_twenty: Vec<_> = (0..20).map(|i| format!("topic-{i}")).collect();
    assert_eq!(row["metadata"]["gitBranches"], json!(first_twenty));
    assert_eq!(row["metadata"]["moreBranches"], 1);
    assert!(row["promptSnippet"].is_null());
    assert_eq!(row["matched"], false);
    assert!(row["direct"].is_null());
    near(&row["combined"]["bounds"][0], 0.6);
    req["list"]["parent"] = json!(id);
    let expanded = c.query(req.clone());
    let child = &expanded["sessions"]["items"][0];
    assert_eq!(child["metadata"]["firstPrompt"], "needle");
    assert_eq!(child["metadata"]["fallbackId"], "12345678");
    assert_eq!(child["promptSnippet"], "\u{e000}needle\u{e001}");
    assert_eq!(child["direct"], row["combined"]);
    for key in ["figures", "chart", "groups", "undated"] {
        assert_eq!(expanded[key], tree[key]);
    }
    // The child has no project, so none of its usage counts towards its parent's.
    assert_eq!(all["options"]["items"][1]["name"], "Atlas");
    let atlas = c.query(json!({"period":"all","project":all["options"]["items"][1]["ref"]}));
    assert_eq!(atlas["figures"]["active"], 1);
    assert_eq!(atlas["figures"]["prompts"], 1);
    near(&atlas["figures"]["cost"], 0.6);
    req["list"] = json!({"since":"2099-01-01T00:00:00Z"});
    let none = c.query(req);
    assert_eq!(none["sessions"]["matches"], 0);
    assert_eq!(none["figures"], tree["figures"]);
    let over = c.query(json!({"period":"all","list":{"tree":true,"over":0.7}}));
    assert_eq!(over["sessions"]["matches"], 0);
    assert_eq!(over["figures"], all["figures"]);
    assert_eq!(
        c.query(json!({"period":"all","list":{"catalogue":true}}))["sessions"]["matches"],
        3
    );
    assert!(!f.db.exists());
}

#[test]
fn missing_parent_is_indicated_without_disclosing_the_reference() {
    let f = Fixture::new(0);
    fs::write(f.sources.pi_roots[0].join("child.jsonl"), dated()).unwrap();
    let scanner = f.scanner();
    let mut sessions = scan(&scanner);
    sessions[0].parent_reference = Some("private-missing-parent".into());
    let c = Client::new(sessions);
    c.load(&mut f.worker(), &scanner);
    for tree in [false, true] {
        let result = c.query(json!({"period":"all","list":{"tree":tree}}));
        let row = &result["sessions"]["items"][0];
        assert_eq!(row["metadata"]["isChild"], true);
        assert_eq!(row["parent"], Value::Null);
        assert!(!result.to_string().contains("private-missing-parent"));
        near(&row["direct"]["bounds"][0], 0.6);
    }
}

#[test]
fn model_sort_and_pages_use_only_matching_calls_in_the_branch() {
    let f = Fixture::new(0);
    for (i, (a, b)) in [("aa", "ab"), ("zz", "zz"), ("zz", "zz"), ("mm", "mm")]
        .into_iter()
        .enumerate()
    {
        let text = dated()
            .replace("example", &format!("session{i}"))
            .replace(r#""model":"a""#, &format!(r#""model":"{a}""#))
            .replace(r#""model":"b""#, &format!(r#""model":"{b}""#));
        fs::write(f.sources.pi_roots[0].join(format!("{i}.jsonl")), text).unwrap();
    }
    let scanner = f.scanner();
    let mut sessions = scan(&scanner);
    sessions.sort_by_key(|s| s.file_name.clone());
    let root = sessions[0].id.clone();
    let child = sessions[1].id.clone();
    sessions[1].parent_reference = Some(root.clone());
    sessions[2].parent_reference = Some(child.clone());
    let c = Client::new(sessions);
    c.load(&mut f.worker(), &scanner);
    let mut req = json!({"period":"all","list":{"tree":true,"sort":"model","modelSession":root,"models":{"limit":1}}});
    let all = c.query(req.clone());
    assert_eq!(all["figures"]["active"], 4);
    assert_eq!(all["sessions"]["matches"], 4);
    let items = &all["sessions"]["items"];
    assert_eq!(items[0]["id"], root);
    assert_eq!(items[0]["model"], "zz");
    assert_eq!(items[0]["modelCount"], 3);
    assert_eq!(items[0]["directModel"], "aa");
    assert_eq!(items[0]["directModelCount"], 2);
    assert_eq!(items[1]["model"], "mm");
    let page = &all["sessions"]["models"];
    assert_eq!(page["total"], 3);
    assert_eq!(page["items"].as_array().unwrap().len(), 1);
    assert_eq!(page["items"][0]["name"], "zz");
    assert_eq!(page["items"][0]["calls"], 4);
    req["list"]["models"]["offset"] = json!(1);
    let next = c.query(req.clone());
    assert_eq!(next["sessions"]["models"]["items"][0]["name"], "aa");
    req["list"]["tree"] = json!(false);
    let own = c.query(req.clone());
    assert_eq!(own["sessions"]["models"]["total"], 2);
    assert_eq!(own["sessions"]["models"]["items"][0]["name"], "ab");
    assert_eq!(all["figures"], own["figures"]);
    req["list"]["tree"] = json!(true);
    req["list"]["models"]["offset"] = json!(0);
    req["model"] = page["items"][0]["ref"].clone();
    let filtered = c.query(req.clone());
    assert_eq!(filtered["figures"]["active"], 2);
    assert_eq!(filtered["sessions"]["matches"], 2);
    let ancestor = &filtered["sessions"]["items"][0];
    assert_eq!(ancestor["matched"], false);
    assert_eq!(ancestor["model"], "zz");
    assert_eq!(ancestor["modelCount"], 1);
    assert!(ancestor["directModel"].is_null());
    assert_eq!(filtered["sessions"]["models"]["items"], page["items"]);
    req["list"]["parent"] = json!(root);
    let expanded = c.query(req);
    assert_eq!(expanded["sessions"]["items"][0]["id"], child);
    assert_eq!(expanded["sessions"]["items"][0]["direct"]["calls"], 2);
    assert_eq!(expanded["sessions"]["items"][0]["combined"]["calls"], 4);
}

#[test]
fn placeholders_count_as_calls_and_groups_but_not_display_models() {
    let f = Fixture::new(1);
    let scanner = f.scanner();
    let c = Client::new(scan(&scanner));
    c.load(&mut f.worker(), &scanner);
    let daily = c.catalog().snapshot().unwrap().statistics.unwrap();
    let calls = [None, Some(""), Some("<synthetic>"), Some("known")]
        .into_iter()
        .map(|name| {
            let n = if name == Some("known") { 1 } else { 2 };
            crate::statistics::CallSubtotal {
                date: None,
                model: name.map(str::to_owned),
                provider: None,
                totals: crate::statistics::Totals {
                    calls: n,
                    missing_time: n,
                    ..Default::default()
                },
            }
        })
        .collect();
    c.catalog().publish_statistics(
        0,
        Some(Arc::new(Snapshot {
            calendar: daily.calendar.clone(),
            revision: daily.revision + 1,
            rows: vec![(
                0,
                Some(Ok(Arc::new(Daily {
                    calls: Some(calls),
                    prompts: None,
                }))),
            )],
            unreadable_traces: HashSet::new(),
            earlier: Default::default(),
        })),
    );
    let id = c.catalog().snapshot().unwrap().sessions[0].id.clone();
    let report = c.query(json!({"undated":true,"group":"model","list":{"modelSession":id}}));
    assert_eq!(report["groups"]["total"], 4);
    assert_eq!(report["figures"]["details"]["calls"], 7);
    assert_eq!(report["sessions"]["items"][0]["model"], "known");
    assert_eq!(report["sessions"]["models"]["total"], 1);
    assert_eq!(report["sessions"]["models"]["items"][0]["calls"], 1);
}

#[test]
fn conflicting_files_stop_indexing_and_recover_without_reusing_the_wrong_copy() {
    // Exercise both a retained row and a row pruned on the first scan after restart.
    for (disk, restart) in [(false, false), (true, false), (true, true)] {
        let f = Fixture::new(2);
        let root = &f.sources.pi_roots[0];
        let old = root.join("old.jsonl");
        let new = root.join("new.jsonl");
        fs::write(&old, PI.replace("question", "priorneedle")).unwrap();
        let scanner = f.scanner();
        let index = Index::default();
        let open = || Worker {
            cache: if disk {
                Cache::open(f.location(), Some(&index))
            } else {
                Some(Cache::in_memory(&index).unwrap())
            },
            index: Some(index.clone()),
            ..Default::default()
        };
        let search = |sessions: &[SessionFile], term: &str| {
            server::tests::search_json(&index, sessions, term)
        };
        let mut sessions = scan(&scanner);
        sessions.push(sessions[0].clone());
        let mut c = Client::new(sessions);
        c.state.prompt_index = Some(index.clone());
        let mut worker = open();
        c.load(&mut worker, &scanner);
        let initial = search(&c.catalog().snapshot().unwrap().sessions, "priorneedle");
        assert_eq!(initial["total"], 3);
        assert_eq!(initial["results"].as_array().unwrap().len(), 1);
        fs::write(&new, PI.replace("question", "currentneedle")).unwrap();
        let conflicting = scan(&scanner);
        assert_eq!(conflicting.len(), 4);
        let hidden = search(&conflicting, "priorneedle");
        assert_eq!(hidden["total"], 2);
        assert_eq!(hidden["indexed"], 2);
        assert_eq!(hidden["results"], json!([]));
        if restart {
            drop(worker);
            worker = open();
            c = Client::new(conflicting);
            c.state.prompt_index = Some(index.clone());
        } else {
            c.catalog().install(conflicting, true).unwrap();
        }
        if restart {
            c.load(&mut worker, &scanner);
        } else {
            finish(&mut worker, c.catalog(), &scanner);
        }
        let snapshot = c.catalog().snapshot().unwrap();
        assert!(snapshot.sessions.iter().all(|s| snapshot
            .exact_figures(snapshot.total_key(s.source_locator()).unwrap())
            .is_some()));
        assert!(worker.all_checked);
        let first = c.query(json!({"period":"all","sessions":{"limit":1}}));
        assert_eq!(first["progress"]["conflicts"], 1);
        assert_eq!(first["index"]["total"], 2);
        assert_eq!(first["figures"]["active"], 2);
        assert!(!step(&mut worker, c.catalog(), &scanner));
        let next=c.query(json!({"period":"all","revision":first["revision"],"listRevision":first["listRevision"],"sessions":{"offset":1,"limit":1}}));
        assert_eq!(first["catalogRevision"], next["catalogRevision"]);
        assert_ne!(
            first["sessions"]["items"][0]["id"],
            next["sessions"]["items"][0]["id"]
        );
        // Without a restart, the writer still has the old row. The survivor
        // must not inherit it before the worker has had a chance to catch up.
        fs::remove_file(if restart { &new } else { &old }).unwrap();
        let survivor = scan(&scanner);
        let before = search(&survivor, "priorneedle");
        assert_eq!(before["indexed"], 2);
        assert_eq!(before["results"], json!([]));
        c.catalog().install(survivor.clone(), true).unwrap();
        finish(&mut worker, c.catalog(), &scanner);
        let term = if restart {
            "priorneedle"
        } else {
            "currentneedle"
        };
        let after = search(&survivor, term);
        assert_eq!(after["indexed"], 3);
        assert_eq!(after["results"].as_array().unwrap().len(), 1);
        assert_eq!(c.query(json!({"period":"all"}))["figures"]["active"], 3);
        assert!(!step(&mut worker, c.catalog(), &scanner));
    }
}

#[test]
fn later_typed_prompt_outside_the_period_matches_only_with_the_index() {
    let f = Fixture::new(1);
    let later = r#"{"type":"message","id":"later","parentId":"b","timestamp":"2026-10-11T00:00:00Z","message":{"role":"user","content":[{"type":"text","text":"<img> orchardneedle and Orchardneedle"}]}}"#;
    fs::write(
        f.sources.pi_roots[0].join("another.jsonl"),
        format!("{}{later}\n", dated()),
    )
    .unwrap();
    let scanner = f.scanner();
    let sessions = scan(&scanner);
    let target = sessions
        .iter()
        .find(|s| s.file_name == "another.jsonl")
        .unwrap();
    assert!(!serde_json::to_string(target)
        .unwrap()
        .contains("orchardneedle"));
    let mut c = Client::new(sessions.clone());
    let index = Index::default();
    c.state.prompt_index = Some(index.clone());
    let mut worker = Worker {
        cache: Some(Cache::in_memory(&index).unwrap()),
        index: Some(index),
        ..Default::default()
    };
    c.load(&mut worker, &scanner);
    let mut request = json!({"from":"2026-09-30","to":"2026-10-03"});
    let all = c.query(request.clone());
    assert_eq!(all["sessions"]["matches"], 2);
    assert_eq!(all["figures"]["prompts"], 1);
    assert_eq!(c.query(json!({"period":"all"}))["figures"]["prompts"], 2);
    request["list"] = json!({"text":"orchardneedle"});
    let found = c.query(request.clone());
    assert_eq!(found["sessions"]["matches"], 1);
    let hit = &found["sessions"]["items"][0];
    assert_eq!(hit["id"], target.id);
    assert_eq!(hit["promptMatch"], true);
    assert_eq!(
        hit["promptSnippet"],
        "question\n<img> \u{e000}orchardneedle\u{e001} and \u{e000}Orchardneedle\u{e001}"
    );
    assert!(!all.to_string().contains("orchardneedle"));

    // The same indexed session matches, but the highlighted words change.
    let mut other = request.clone();
    other["list"]["text"] = json!("img");
    let changed = c.query(other.clone());
    assert_eq!(changed["index"], found["index"]);
    assert_eq!(changed["sessions"]["matches"], 1);
    let other_hit = &changed["sessions"]["items"][0];
    assert_eq!(other_hit["id"], hit["id"]);
    assert_eq!(other_hit["promptMatch"], true);
    assert_ne!(other_hit["promptSnippet"], hit["promptSnippet"]);
    assert_eq!(changed["revision"], found["revision"]);
    assert_ne!(changed["listRevision"], found["listRevision"]);
    other["listRevision"] = found["listRevision"].clone();
    assert_eq!(c.request(other, 409)["error"], "staleRevision");
    let disabled = Client::new(sessions);
    disabled.load(&mut Worker::default(), &scanner);
    let absent = disabled.query(request);
    assert_eq!(absent["index"]["status"], "disabled");
    assert_eq!(absent["sessions"]["matches"], 0);
    for key in ["figures", "chart", "groups", "undated"] {
        assert_eq!(found[key], all[key]);
        assert_eq!(absent[key], all[key]);
    }
}

#[test]
fn batches_search_cap_and_stale_pages() {
    let f = Fixture::new(205);
    let scanner = f.scanner();
    let mut c = Client::new(scan(&scanner));
    let index = Arc::new(std::sync::RwLock::new(Backend::Pending));
    c.state.prompt_index = Some(index.clone());
    let mut worker = Worker {
        cache: Some(Cache::in_memory(&index).unwrap()),
        index: Some(index),
        ..Default::default()
    };
    let pending = c.query(json!({"period":"all"}));
    assert!(step(&mut worker, c.catalog(), &scanner));
    let loading = c.query(json!({"period":"all"}));
    assert_eq!(loading["status"], "loading");
    assert!(loading["progress"]["checked"].as_u64().unwrap() < 205);
    assert_eq!(
        c.request(json!({"model":"not-yet"}), 409)["error"],
        "pendingReference"
    );
    let old = finish(&mut worker, c.catalog(), &scanner);
    let full = c.query(json!({"period":"all","sessions":{"limit":1}}));
    let page = c.query(
        json!({"period":"all","revision":full["revision"],"sessions":{"offset":1,"limit":1}}),
    );
    assert_ne!(
        page["sessions"]["items"][0]["id"],
        full["sessions"]["items"][0]["id"]
    );
    let searched = c.query(json!({"period":"all","list":{"text":"question"}}));
    assert_eq!(searched["index"]["truncated"], true);
    assert_eq!(searched["index"]["indexed"], 205);
    assert_eq!(searched["figures"], full["figures"]);
    assert_eq!(searched["revision"], full["revision"]);
    assert_ne!(searched["listRevision"], full["listRevision"]);
    assert_eq!(
        c.request(json!({"listRevision":searched["listRevision"]}), 409)["error"],
        "staleRevision"
    );
    assert_eq!(searched["undated"]["prompts"], 205);
    assert_eq!(searched["figures"]["details"]["calls"], 410);
    assert_eq!(searched["sessions"]["matches"], 205); // catalogue matches beyond the prompt cap
    assert!(!f.db.exists());
    for stale in [pending, loading] {
        assert_eq!(
            c.request(json!({"revision":stale["revision"]}), 409)["error"],
            "staleRevision"
        );
    }
    let root = &f.sources.pi_roots[0];
    fs::remove_file(root.join("1.jsonl")).unwrap();
    fs::write(root.join("0.jsonl"), dated().replace("example", "session0")).unwrap();
    File::options()
        .write(true)
        .open(root.join("0.jsonl"))
        .unwrap()
        .set_modified(std::time::SystemTime::now() - Duration::from_secs(60))
        .unwrap();
    c.catalog().install(scan(&scanner), true).unwrap();
    // A batch for the old listing has a newer revision than what is published.
    let published = c.catalog().snapshot().unwrap().statistics.unwrap();
    let mut late = (*old).clone();
    late.revision = published.revision + 1;
    c.catalog().publish_statistics(0, Some(Arc::new(late)));
    assert!(Arc::ptr_eq(
        &published,
        &c.catalog().snapshot().unwrap().statistics.unwrap()
    ));
    assert_eq!(
        c.request(json!({"revision":full["revision"]}), 409)["error"],
        "staleRevision"
    );
    // Unchanged sessions stay reported while the edited one is read.
    let kept = c.query(json!({}));
    assert_eq!(kept["status"], "loading");
    assert_eq!(kept["progress"]["total"], 204);
    assert_eq!(kept["progress"]["checked"], 203);
    finish(&mut worker, c.catalog(), &scanner);
    let changed = c.query(json!({"period":"all"}));
    assert_eq!(changed["figures"]["active"], 204);
    assert_eq!(changed["figures"]["prompts"], 1);
}

#[test]
fn changed_today_only_limits_the_list_and_rejects_an_absolute_cutoff() {
    let f = Fixture::new(3);
    let scanner = f.scanner();
    let mut sessions = scan(&scanner);
    sessions[0].modified_at = None;
    sessions[1].modified_at = Some("2000-01-01T00:00:00Z".parse().unwrap());
    let now = chrono::Utc::now();
    sessions[2].modified_at = Some(now);
    let recent = sessions[2].id.clone();
    let c = Client::new(sessions);
    c.load(&mut Worker::default(), &scanner);
    let all = c.query(json!({"period":"all"}));
    let filtered = c.query(json!({"period":"all","list":{"changedToday":true}}));
    assert_eq!(filtered["figures"], all["figures"]);
    assert_eq!(all["sessions"]["matches"], 3);
    // Account for a genuine midnight between fixture creation and the request.
    if filtered["today"] == json!(now.with_timezone(&chrono::Local).date_naive()) {
        assert_eq!(filtered["sessions"]["matches"], 1);
        assert_eq!(filtered["sessions"]["items"][0]["id"], recent);
    } else {
        assert_eq!(filtered["sessions"]["matches"], 0);
    }
    let bad = c.request(json!({"list":{"changedToday":true,"since":now}}), 400);
    assert_eq!(bad["error"], "invalidRequest");
}

#[test]
fn home_duration_waits_for_the_replacement_figures() {
    let f = Fixture::new(0);
    let root = &f.sources.pi_roots[0];
    let path = root.join("growing.jsonl");
    let text = dated().replace(
        r#""version":3"#,
        r#""version":3,"timestamp":"2026-10-01T00:00:00Z""#,
    );
    fs::write(&path, &text).unwrap();
    fs::write(
        root.join("other.jsonl"),
        text.replace("example", "other")
            .replace("2026-10-02", "2026-10-01"),
    )
    .unwrap();
    let scanner = f.scanner();
    let c = Client::new(scan(&scanner));
    c.load(&mut Worker::default(), &scanner);
    let req = json!({"period":"all","list":{"catalogue":true,"sort":"duration"}});
    let initial = c.query(req.clone());
    let first = &initial["sessions"]["items"][0];
    assert_eq!(first["metadata"]["durationMs"], 86_400_000);
    fs::write(
        &path,
        text.replace("2026-10-02T00:00:00Z", "2026-10-03T00:00:00.000Z"),
    )
    .unwrap();
    c.catalog().install(scan(&scanner), true).unwrap();
    let snapshot = c.catalog().snapshot().unwrap();
    assert!(snapshot.has_previous_figures());
    // Publish the new daily rows but hold back the corresponding ordinary batch.
    let mut worker = Worker::default();
    let batch = worker
        .daily_batch(
            &snapshot,
            Some(&scanner),
            &watch::channel(false).1,
            Deadline::now(),
            local(),
        )
        .unwrap();
    let (scan, publication) = worker.daily.publication.take().unwrap();
    c.catalog().publish_statistics(scan, publication);
    let pending = c.query(req.clone());
    let second = &pending["sessions"]["items"][1];
    assert_eq!(second["id"], first["id"]);
    assert!(second["metadata"]["durationMs"].is_null());
    assert_eq!(pending["sessions"]["items"][0]["metadata"]["durationMs"], 0);
    c.catalog().install_worker_batch(batch, false).unwrap();
    let updated = c.query(req);
    assert_ne!(updated["revision"], pending["revision"]);
    assert_eq!(updated["sessions"]["items"][0]["id"], first["id"]);
    assert_eq!(
        updated["sessions"]["items"][0]["metadata"]["durationMs"],
        172_800_000
    );
}

#[test]
fn a_late_tab_keeps_its_original_scan_while_an_edit_is_published() {
    let f = Fixture::new(2);
    let scanner = f.scanner();
    let mut c = Client::new(scan(&scanner));
    let index = Arc::new(std::sync::RwLock::new(Backend::Pending));
    c.state.prompt_index = Some(index.clone());
    let other = Client {
        state: c.state.clone(),
        ..Client::new(vec![])
    };
    // Pause the first request after activation, before its index read.
    let gate = index.write().unwrap();
    let late = std::thread::spawn(move || other.query(json!({"period":"all"})));
    c.runtime.block_on(async {
        tokio::time::timeout(
            Duration::from_secs(10),
            c.catalog().sessions_changed.notified(),
        )
        .await
        .unwrap();
    });
    let root = &f.sources.pi_roots[0];
    fs::remove_file(root.join("1.jsonl")).unwrap();
    fs::write(root.join("0.jsonl"), dated()).unwrap();
    c.catalog().install(scan(&scanner), true).unwrap();
    finish(&mut f.worker(), c.catalog(), &scanner);
    drop(gate);
    let current = c.query(json!({"period":"all"}));
    let old = late.join().unwrap();
    assert_eq!(old["status"], "pending");
    assert_eq!(old["progress"]["total"], 2);
    assert_eq!(current["progress"]["total"], 1);
    assert_eq!(current["figures"]["prompts"], 1);
    assert_ne!(old["revision"], current["revision"]);
    assert_eq!(
        c.request(json!({"revision":old["revision"]}), 409)["error"],
        "staleRevision"
    );
    let second = c.query(json!({"statusOnly":true}));
    assert_eq!(second["revision"], current["revision"]);
    assert_eq!(second["listRevision"], current["listRevision"]);
}

#[test]
fn validation_opt_out_and_calendar_change() {
    let f = Fixture::new(1);
    let scanner = f.scanner();
    let mut c = Client::new(scan(&scanner));
    for bad in [
        json!([]),
        json!({"list":{"models":[]}}),
        json!({"period":"yesterday"}),
        json!({"chart":{"limit":129}}),
        json!({"from":"2026-03-30","to":"2026-03-01"}),
        json!({"zone":"secret"}),
        json!({"list":{"text":"x".repeat(1001)}}),
        json!({"list":{"text":" ".repeat(1001)}}),
    ] {
        assert!(!c.request(bad, 400).to_string().contains("secret"));
    }
    c.request(json!({"list":{"text":"z".repeat(17000)}}), 413);
    let mut req = post(json!({}));
    req.headers_mut()
        .insert("origin", "https://foreign.example".parse().unwrap());
    c.send(req, 403);
    assert_eq!(c.catalog().snapshot().unwrap().statistics_scan, None);
    c.load(&mut f.worker(), &scanner);
    assert_eq!(
        c.query(json!({"period":"all","list":{"text":" ".repeat(1000)}}))["sessions"]["matches"],
        1
    );
    assert_eq!(
        c.request(
            json!({"grain":"week","from":"2026-01-01","to":"2026-01-31","interval":"2026-01-02"}),
            400
        )["error"],
        "invalidInterval"
    );
    assert_eq!(
        c.request(json!({"sessions":{"offset":1}}), 400)["error"],
        "invalidPage"
    );
    assert_eq!(
        c.request(json!({"project":"absent"}), 409)["error"],
        "unknownReference"
    );
    let first = c.query(json!({"statusOnly":true}));
    let publication = c.catalog().snapshot().unwrap().statistics.unwrap();
    c.catalog().publish_statistics(
        0,
        Some(Arc::new(Snapshot {
            calendar: Calendar::new("different", b"rules"),
            revision: publication.revision + 1,
            rows: publication.rows.clone(),
            unreadable_traces: HashSet::new(),
            earlier: Default::default(),
        })),
    );
    assert_eq!(
        c.request(json!({"revision":first["revision"]}), 409)["error"],
        "staleRevision"
    );
    assert_eq!(c.query(json!({}))["status"], "pending");
    let id = scan(&scanner)[0].id.clone();
    c.state.catalog = Arc::new(SessionCatalog::with_figures(
        "restart".into(),
        scan(&scanner),
        true,
        false,
    ));
    let disabled = c.query(json!({}));
    assert_eq!(disabled["status"], "disabled");
    assert!(disabled.get("figures").is_none());
    assert!(disabled.get("sessions").is_none());
    let rows = c.query(
        json!({"allowCatalogueFallback":true,"includeFilterOptions":true,"list":{"sort":"cost"}}),
    );
    assert_eq!(rows["catalogueOnly"], "disabled");
    assert_eq!(rows["index"]["status"], "disabled");
    assert!(rows.get("chart").is_none());
    assert!(rows["sessions"]["items"]
        .as_array()
        .unwrap()
        .iter()
        .any(|row| row["id"] == id && row["direct"].is_null()));
    let agent = &rows["filterOptions"]["agent"]["items"][0]["ref"];
    assert!(agent.is_string());
    for filter in [
        json!({"model":"saved"}),
        json!({"provider":"saved"}),
        json!({"list":{"over":0}}),
        json!({"list":{"unknownCost":true}}),
    ] {
        let mut request = filter;
        request["agent"] = agent.clone();
        request["allowCatalogueFallback"] = json!(true);
        assert_eq!(c.query(request).get("sessions"), Some(&Value::Null));
    }
    let filtered = c.query(json!({"allowCatalogueFallback":true,"agent":agent,"list":{"tree":true,"text":"nevermatchthisxyz"}}));
    assert_eq!(filtered["sessions"]["matches"], 0);
    assert_eq!(c.catalog().snapshot().unwrap().statistics_scan, None);
    c.get("/api/sessions");
    c.get(&format!("/api/sessions/{id}/analysis"));
}

/// Publish rows as if their sessions had no earlier figures.
fn publish_as_first_reads(
    catalog: &SessionCatalog,
    daily: &Snapshot,
    rows: Vec<(usize, Option<Outcome>)>,
) {
    let withdrawn = daily
        .rows
        .iter()
        .map(|(index, _)| (*index, Some(Err(StatisticsError::Unavailable))))
        .collect();
    for (step, rows) in [(1, withdrawn), (2, rows)] {
        catalog.publish_statistics(
            0,
            Some(Arc::new(Snapshot {
                calendar: daily.calendar.clone(),
                revision: daily.revision + step,
                rows,
                unreadable_traces: HashSet::new(),
                earlier: Default::default(),
            })),
        );
    }
}

#[test]
fn unread_children_affect_calls_but_not_eligible_prompt_coverage() {
    let f = Fixture::new(0);
    for i in 0..5 {
        fs::write(
            f.sources.pi_roots[0].join(format!("{i}.jsonl")),
            dated().replace("example", &format!("session{i}")),
        )
        .unwrap();
    }
    let scanner = f.scanner();
    let mut sessions = scan(&scanner);
    sessions.sort_by_key(|s| s.file_name.clone());
    let parent = sessions[0].id.clone();
    for (i, s) in sessions.iter_mut().enumerate() {
        s.working_directory = Some(if i < 3 { "/test/Atlas" } else { "/test/Other" }.into());
        if matches!(i, 1 | 2) {
            s.parent_reference = Some(parent.clone());
        }
    }
    sessions[4].forked_from_reference = Some(sessions[3].id.clone());
    let c = Client::new(sessions);
    c.load(&mut Worker::default(), &scanner);
    let daily = c.catalog().snapshot().unwrap().statistics.unwrap();
    let mut rows = daily.rows.clone();
    rows[1].1 = None;
    rows[2].1 = Some(Ok(Arc::new(Daily {
        calls: None,
        prompts: None,
    })));
    rows[4].1 = Some(Err(StatisticsError::Unavailable));
    publish_as_first_reads(c.catalog(), &daily, rows);
    let all = c.query(json!({"period":"all","list":{"catalogue":true}}));
    assert_eq!(all["status"], "loading");
    assert_eq!(all["progress"]["checked"], 4);
    assert_eq!(all["progress"]["unavailable"], 2);
    assert_eq!(all["progress"]["missingPrompts"], 1);
    assert_eq!(all["figures"]["prompts"], 2);
    let overall = json!({"calls":3,"prompts":1});
    let atlas = json!({"calls":2,"prompts":0});
    assert_eq!(all["figures"]["missing"], overall);
    assert_eq!(all["undated"]["missing"], overall);
    assert_eq!(all["groups"]["items"][0]["group"]["name"], "Atlas");
    assert_eq!(all["groups"]["items"][0]["figures"]["missing"], atlas);
    assert_eq!(
        all["groups"]["items"][1]["figures"]["missing"],
        json!({"calls":1,"prompts":1})
    );
    let point = &all["chart"]["items"][0];
    assert_eq!(point["figures"]["missing"], overall);
    assert_eq!(point["groups"][0]["missing"], atlas);
    let filtered=c.query(json!({"period":"all","interval":point["interval"]["start"],"group":"model","project":all["groups"]["items"][0]["group"]["ref"]}));
    assert_eq!(filtered["figures"]["prompts"], 1);
    assert_eq!(filtered["figures"]["missing"], atlas);
    assert_eq!(filtered["groups"]["items"][0]["figures"]["missing"], atlas);
    assert_eq!(filtered["chart"]["items"][0]["figures"]["missing"], atlas);
}

#[test]
fn unsafe_counts_only_replace_the_report_for_opted_in_requests() {
    let f = Fixture::new(1);
    let scanner = f.scanner();
    let c = Client::new(scan(&scanner));
    c.load(&mut f.worker(), &scanner);
    let daily = c.catalog().snapshot().unwrap().statistics.unwrap();
    let mut rows = daily.rows.clone();
    rows[0].1 = Some(Ok(Arc::new(Daily {
        calls: Some(vec![crate::statistics::CallSubtotal {
            date: None,
            model: None,
            provider: None,
            totals: crate::statistics::Totals {
                calls: 1 << 53,
                ..Default::default()
            },
        }]),
        prompts: None,
    })));
    publish_as_first_reads(c.catalog(), &daily, rows);
    assert_eq!(
        c.request(json!({"period":"all"}), 503)["error"],
        "unavailable"
    );
    let mut request = json!({"period":"all","allowCatalogueFallback":true});
    let result = c.query(request.clone());
    assert_eq!(result["catalogueOnly"], "calculation");
    assert_eq!(result["sessions"]["total"], 1);
    assert!(result.get("figures").is_none());
    request["revision"] = result["revision"].clone();
    assert_eq!(c.query(request.clone())["sessions"], result["sessions"]);
    let poll = c.query(json!({"statusOnly":true,"allowCatalogueFallback":true}));
    assert_eq!(result["pollRevision"], poll["revision"]);
    assert_eq!(result["pollListRevision"], poll["listRevision"]);
    assert_ne!(result["listRevision"], poll["listRevision"]);
    request["revision"] = poll["revision"].clone();
    assert_eq!(c.request(request, 409)["error"], "staleRevision");
}

#[test]
fn disabled_home_pages_distinct_sessions_and_groups_children() {
    let f = Fixture::new(5);
    let mut files = scan(&f.scanner());
    let parent = files[0].id.clone();
    files[1].parent_reference = Some(parent.clone());
    files[4].id = files[3].id.clone();
    files.push(files[0].clone());
    let mut c = Client::new(Vec::new());
    c.state.catalog = Arc::new(SessionCatalog::with_figures(
        "off".into(),
        files,
        true,
        false,
    ));
    let flat = c.query(json!({"allowCatalogueFallback":true,"sessions":{"offset":1,"limit":1}}));
    assert_eq!(flat["progress"]["conflicts"], 1);
    assert_eq!(flat["sessions"]["total"], 3);
    assert_eq!(flat["sessions"]["items"].as_array().unwrap().len(), 1);
    let scoped = c.query(json!({"allowCatalogueFallback":true,"revision":flat["revision"],"listRevision":flat["listRevision"],"list":{"tree":true,"parent":parent}}));
    assert_eq!(scoped["sessions"]["total"], 1);
    assert_eq!(scoped["sessions"]["items"][0]["parent"], parent);
}

#[test]
fn unknown_models_partial_reads_and_conflicts() {
    let f = Fixture::new(6);
    let scanner = f.scanner();
    let mut sessions = scan(&scanner);
    sessions[5].id = sessions[4].id.clone();
    sessions[5].working_directory = Some("/secret/ambiguous".into());
    sessions.push(sessions[0].clone());
    let c = Client::new(sessions);
    c.load(&mut f.worker(), &scanner);
    let actual = c.query(json!({"period":"all"}));
    assert_eq!(actual["progress"]["total"], 5);
    assert_eq!(actual["progress"]["conflicts"], 1);
    assert_eq!(actual["figures"]["active"], 4);
    assert!(!actual.to_string().contains("ambiguous"));
    let daily = c.catalog().snapshot().unwrap().statistics.unwrap();
    let mut rows = daily.rows.clone();
    let calls = vec![crate::statistics::CallSubtotal {
        date: None,
        model: None,
        provider: None,
        totals: crate::statistics::Totals {
            calls: 1,
            missing_time: 1,
            ..Default::default()
        },
    }];
    rows[0].1 = Some(Ok(Arc::new(Daily {
        calls: Some(calls),
        prompts: None,
    })));
    rows[1].1 = Some(Ok(Arc::new(Daily {
        calls: None,
        prompts: Some([(None, 2)].into()),
    })));
    rows[2].1 = Some(Err(StatisticsError::Changed));
    rows[3].1 = Some(Err(StatisticsError::Unavailable));
    publish_as_first_reads(c.catalog(), &daily, rows);
    let unknown =
        c.query(json!({"period":"all","undated":true,"group":"model","choices":"provider"}));
    assert_eq!(unknown["progress"]["changed"], 1);
    assert_eq!(unknown["progress"]["unavailable"], 1);
    assert_eq!(
        unknown["figures"]["missing"],
        json!({"calls":3,"prompts":3})
    );
    assert_eq!(unknown["figures"]["prompts"], 2);
    assert_eq!(unknown["sessions"]["items"][0]["read"], "callsOnly");
    assert!(unknown["figures"]["cost"].is_null());
    let model = &unknown["groups"]["items"][0]["group"];
    let provider = &unknown["options"]["items"][0];
    assert!(model["name"].is_null() && provider["name"].is_null());
    assert_ne!(model["ref"], provider["ref"]);
    let filtered=c.query(json!({"undated":true,"model":model["ref"],"provider":provider["ref"],"list":{"unknownCost":true}}));
    assert_eq!(filtered["sessions"]["matches"], 1);
    assert_eq!(filtered["figures"], unknown["figures"]);
}

#[test]
fn failed_read_and_locked_trace_are_not_empty_activity() {
    let f = Fixture::new(1);
    fs::write(
        f.sources.pi_roots[0].join("0.jsonl"),
        format!("{PI}invalid\n"),
    )
    .unwrap();
    let scanner = f.scanner();
    let c = Client::new(scan(&scanner));
    c.load(&mut f.worker(), &scanner);
    let failed = c.query(json!({"period":"all","list":{"catalogue":true}}));
    assert_eq!(failed["figures"]["missing"], json!({"calls":1,"prompts":1}));
    assert_eq!(failed["sessions"]["items"][0]["read"], "unavailable");
    assert!(failed["sessions"]["items"][0]["direct"].is_null());
    let (f, traces) = with_traces(0);
    let db = create_traces(&traces);
    let scanner = f.scanner();
    let c = Client::new(scan(&scanner));
    db.execute_batch("BEGIN EXCLUSIVE").unwrap();
    c.load(&mut f.worker(), &scanner);
    let fallback = c.query(json!({"period":"all","list":{"catalogue":true}}));
    assert_eq!(fallback["progress"]["unreadableTraces"], 1);
    assert_eq!(fallback["sessions"]["items"][0]["traceFallback"], true);
}

#[test]
fn other_keeps_distinct_sessions_and_the_shared_denominator() {
    let f = Fixture::new(0);
    let mut text = dated();
    let mut parent = "b".to_string();
    for i in 0..5 {
        let id = format!("extra{i}");
        let mut call: Value = serde_json::from_str(PI.lines().nth(2).unwrap()).unwrap();
        call["id"] = json!(id);
        call["parentId"] = json!(parent);
        call["message"]["model"] = json!(id);
        call["message"]["usage"] =
            json!({"input":10,"cacheRead":90,"cacheWrite":0,"output":0,"cost":{"total":1.0}});
        text.push_str(&format!("{call}\n"));
        parent = id;
    }
    fs::write(f.sources.pi_roots[0].join("seven.jsonl"), text).unwrap();
    let scanner = f.scanner();
    let c = Client::new(scan(&scanner));
    c.load(&mut f.worker(), &scanner);
    let v = c.query(json!({"period":"all","grain":"week","metric":"perPrompt","group":"model"}));
    assert_eq!(v["groups"]["total"], 7);
    assert_eq!(v["chart"]["series"][5], json!({"other":true}));
    let other = &v["chart"]["items"][0]["groups"][5];
    assert_eq!(other["active"], 1);
    near(&other["perPrompt"], 0.6);
    near(&other["cacheShare"], 0.25);
    near(&v["figures"]["perPrompt"], 5.6);
}

#[test]
fn new_mappings_regroup_cached_figures_without_reading_the_sources_again() {
    let f = Fixture::new(0);
    for name in ["atlas-api", "atlas-web"] {
        fs::write(
            f.sources.pi_roots[0].join(format!("{name}.jsonl")),
            dated().replace("example", name),
        )
        .unwrap();
    }
    let scanner = f.scanner();
    let mut sessions = scan(&scanner);
    for s in &mut sessions {
        s.working_directory = Some(format!("/demo/{}", s.file_name.trim_end_matches(".jsonl")));
    }
    let load = |mappings: &str| {
        let mut c = Client::new(sessions.clone());
        c.state.projects = Arc::new(serde_json::from_str(mappings).unwrap());
        let mut worker = f.worker();
        c.load(&mut worker, &scanner);
        assert!(worker.cache.as_ref().unwrap().is_disk());
        c.query(json!({"period":"all"}))
    };
    let automatic = load(r#"{"mappings":[]}"#);
    assert_eq!(automatic["groups"]["total"], 2);
    let db = f.database();
    db.execute_batch(
        "CREATE TABLE writes (reference);
        CREATE TRIGGER log_writes AFTER INSERT ON daily
        BEGIN INSERT INTO writes VALUES (new.reference); END;",
    )
    .unwrap();
    let mapped = r#"{"mappings":[
        {"path":"/demo/atlas-api","project":"Atlas"},
        {"path":"/demo/atlas-web","project":"Atlas"}
    ]}"#;
    let regrouped = load(mapped);
    let written: u32 = db
        .query_row("SELECT count(*) FROM writes", [], |r| r.get(0))
        .unwrap();
    assert_eq!(written, 0);
    for key in ["figures", "undated"] {
        assert_eq!(regrouped[key], automatic[key]);
    }
    assert_eq!(regrouped["groups"]["total"], 1);
    let atlas = &regrouped["groups"]["items"][0];
    assert_eq!(atlas["group"]["name"], "Atlas");
    assert_eq!(atlas["figures"]["active"], 2);
    assert_eq!(atlas["figures"]["prompts"], 2);
    near(&atlas["figures"]["cost"], 1.2);
    near(&atlas["figures"]["perPrompt"], 0.6);
    drop(db);
    fs::remove_file(&f.db).unwrap();
    let recreated = load(mapped);
    for key in ["figures", "chart", "groups", "undated", "options"] {
        assert_eq!(recreated[key], regrouped[key]);
    }
}

#[test]
fn synthetic_home_load() {
    let n = refresh::fixture_size(8);
    let f = Fixture::new(n);
    let scanner = f.scanner();
    for mode in ["cold", "warm"] {
        let start = std::time::Instant::now();
        let c = Client::new(scan(&scanner));
        let mut worker = f.worker();
        c.load(&mut worker, &scanner);
        let load = start.elapsed();
        let start = std::time::Instant::now();
        let mut bytes = 0;
        for _ in 0..10 {
            let response = c.send(post(json!({"period":"all","group":"model"})), 200);
            bytes = response.len();
        }
        let query = start.elapsed() / 10;
        assert_eq!(c.query(json!({"period":"all"}))["figures"]["active"], n);
        let size: u64 = ["cache.db", "cache.db-wal", "cache.db-shm"]
            .iter()
            .filter_map(|name| fs::metadata(f.db.with_file_name(name)).ok())
            .map(|m| m.len())
            .sum();
        eprintln!("{mode} sessions={n} daily={} load={load:?} query={query:?} bytes={bytes} sqlite_bytes={size}",f.count());
    }
}

#[test]
fn opencode_relisting_rejects_stale_figures_and_keeps_pi_ready() {
    let mut f = Fixture::new(0);
    fs::write(f.sources.pi_roots[0].join("pi.jsonl"), dated()).unwrap();
    let path = f.db.with_file_name("source.db");
    let writer = refresh::modern(&path, 1);
    writer.execute_batch("PRAGMA journal_mode=WAL").unwrap();
    f.sources.databases.push(path);
    let scanner = f.scanner();
    let c = Client::new(scan(&scanner));
    let catalog = c.catalog();
    let mut worker = f.worker();
    c.load(&mut worker, &scanner);
    let report = || c.query(json!({"period":"all"}));
    let before = report();
    assert_eq!(before["figures"]["prompts"], 2);

    let append = |seq: i64| {
        writer
            .execute(
                "INSERT INTO session_message SELECT 'new' || ?1,session_id,type,?1,101,101,data
                 FROM session_message WHERE seq=1",
                [seq],
            )
            .unwrap();
        assert!(catalog.install(scan(&scanner), true).unwrap());
    };
    append(100);
    let snapshot = catalog.snapshot().unwrap();
    worker.next(
        &snapshot,
        &watch::channel(false).1,
        Some(&scanner),
        || unreachable!(),
    );
    let (id, result) = worker.daily.publication.take().unwrap();
    let prepared = result.unwrap();
    assert!(prepared
        .rows()
        .all(|(_, row)| matches!(row, Some(Ok(d)) if complete(d))));
    // Supersede the completed read before Home receives it.
    append(101);
    catalog.publish_statistics(id, Some(prepared));

    let pending = report();
    assert_eq!(pending["status"], "loading");
    assert_eq!(pending["progress"]["checked"], 1);
    assert_eq!(pending["figures"], before["figures"]);
    let rows = pending["sessions"]["items"].as_array().unwrap();
    assert!(rows
        .iter()
        .any(|row| row["metadata"]["firstPrompt"] == "question" && row["read"] == "ready"));

    finish(&mut worker, catalog, &scanner);
    let after = report();
    assert_eq!(after["status"], "complete");
    assert_eq!(after["figures"]["prompts"], 4);
}

#[test]
fn a_growing_session_keeps_its_figures_but_is_reported_as_pending() {
    let f = Fixture::new(2);
    let scanner = f.scanner();
    let c = Client::new(scan(&scanner));
    c.load(&mut f.worker(), &scanner);
    let before = c.query(json!({"period":"all"}));
    assert_eq!(before["status"], "complete");
    let path = f.sources.pi_roots[0].join("0.jsonl");
    let log = fs::read_to_string(&path).unwrap();
    fs::write(&path, format!("{log}{}\n", r#"{"type":"message","id":"v","parentId":"b","message":{"role":"user","content":[{"type":"text","text":"again"}]}}"#)).unwrap();
    c.catalog().install(scan(&scanner), true).unwrap();
    let after = c.query(json!({"period":"all"}));
    assert_eq!(after["status"], "loading");
    assert_eq!(after["progress"]["total"], 2);
    assert_eq!(after["progress"]["checked"], 1);
    assert_eq!(after["figures"], before["figures"]);
    assert_eq!(after["figures"]["missing"], json!({"calls":0,"prompts":0}));
    let rows = after["sessions"]["items"].as_array().unwrap();
    let mut states: Vec<_> = rows.iter().map(|r| r["read"].as_str().unwrap()).collect();
    states.sort_unstable();
    assert_eq!(states, ["pending", "ready"]);
    assert!(rows.iter().all(|r| r["direct"]["calls"] == 2));

    // A read that raced a write is also waiting, not finished.
    let snapshot = c.catalog().snapshot().unwrap();
    let mut raced = (*snapshot.statistics.unwrap()).clone();
    raced.revision += 1;
    raced.earlier.clear();
    for row in &mut raced.rows {
        if row.1.is_none() {
            row.1 = Some(Err(StatisticsError::Changed));
        }
    }
    c.catalog()
        .publish_statistics(snapshot.statistics_scan.unwrap(), Some(Arc::new(raced)));
    let raced = c.query(json!({"period":"all"}));
    assert_eq!(raced["status"], "loading");
    assert_eq!(raced["progress"]["checked"], 1);
    assert_eq!(raced["progress"]["changed"], 0);
    assert_eq!(raced["figures"], before["figures"]);
}

#[test]
fn a_publication_that_shows_nothing_new_keeps_the_revision() {
    let f = Fixture::new(2);
    let scanner = f.scanner();
    let c = Client::new(scan(&scanner));
    c.load(&mut f.worker(), &scanner);
    let first = c.query(json!({"period":"all"}));
    let snapshot = c.catalog().snapshot().unwrap();
    let mut same = (*snapshot.statistics.unwrap()).clone();
    same.revision += 1;
    c.catalog()
        .publish_statistics(snapshot.statistics_scan.unwrap(), Some(Arc::new(same)));
    let second = c.query(json!({"period":"all"}));
    assert_eq!(second["revision"], first["revision"]);
}
