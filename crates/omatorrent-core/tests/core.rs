use omatorrent_core::*;
use serde_json::json;

const SECRET: &str = "0123456789abcdef0123456789abcdef";

#[test]
fn magnet_hex_and_name() {
    let m = parse_magnet(
        "magnet:?xt=urn:btih:0123456789ABCDEF0123456789abcdef01234567&dn=Ubuntu%2024.04&tr=udp%3A%2F%2Fx",
    )
    .unwrap();
    assert_eq!(m.info_hash, "0123456789abcdef0123456789abcdef01234567");
    assert_eq!(m.name, "Ubuntu 24.04");
}

#[test]
fn magnet_base32_ok_bad_rejected() {
    // 32-char base32 (A-Z2-7)
    assert!(parse_magnet("magnet:?xt=urn:btih:MFRGG2DFMZTWQ2LKNNWG23TPOJQXE2A=").is_err()); // '=' not allowed
    assert!(parse_magnet("magnet:?xt=urn:btih:MFRGG2DFMZTWQ2LKNNWG23TPOJQXE2AA").is_ok());
    assert!(parse_magnet("https://example.com/file.torrent").is_err());
    assert!(parse_magnet("magnet:?dn=no-hash").is_err());
    assert!(parse_magnet("magnet:?xt=urn:btih:xyz").is_err());
    assert!(parse_magnet("").is_err());
}

#[test]
fn rpc_request_puts_token_first() {
    let r = req_add_uri(SECRET, "magnet:?xt=urn:btih:abc", "/home/u/Downloads");
    assert_eq!(r["method"], "aria2.addUri");
    assert_eq!(r["params"][0], format!("token:{SECRET}"));
    assert_eq!(r["params"][1][0], "magnet:?xt=urn:btih:abc");
    assert_eq!(r["params"][2]["dir"], "/home/u/Downloads");
}

#[test]
fn rpc_add_torrent_shape() {
    let r = req_add_torrent(SECRET, "ZHVtbXk=", "/data/dl");
    assert_eq!(r["method"], "aria2.addTorrent");
    assert_eq!(r["params"][1], "ZHVtbXk=");
    assert_eq!(r["params"][2], json!([])); // no extra URIs
    assert_eq!(r["params"][3]["dir"], "/data/dl");
}

#[test]
fn rpc_tell_and_actions() {
    assert_eq!(req_tell_active(SECRET)["method"], "aria2.tellActive");
    let w = req_tell_waiting(SECRET);
    assert_eq!(w["params"][1], 0);
    assert_eq!(w["params"][2], 200);
    assert!(w["params"][3]
        .as_array()
        .unwrap()
        .iter()
        .any(|k| k == "bittorrent"));
    assert_eq!(req_pause(SECRET, "gid1")["params"][1], "gid1");
    assert_eq!(req_unpause(SECRET, "gid1")["method"], "aria2.unpause");
    assert_eq!(req_remove(SECRET, "gid1")["method"], "aria2.remove");
    assert_eq!(
        req_remove_result(SECRET, "gid1")["method"],
        "aria2.removeDownloadResult"
    );
    assert_eq!(req_pause_all(SECRET)["method"], "aria2.pauseAll");
    assert_eq!(req_shutdown(SECRET)["method"], "aria2.shutdown");
}

#[test]
fn rpc_limits_kb_to_bytes_zero_unlimited() {
    let r = req_change_limits(SECRET, 500, 0);
    let opts = &r["params"][1];
    assert_eq!(opts["max-overall-download-limit"], "512000");
    assert_eq!(opts["max-overall-upload-limit"], "0");
}

#[test]
fn rpc_error_and_result() {
    let err = json!({"id":"x","error":{"code":1,"message":"Download not found"}});
    assert_eq!(rpc_error(&err).unwrap(), "Download not found");
    assert!(rpc_result(&err).is_err());
    let ok = json!({"id":"x","result":"OK"});
    assert_eq!(rpc_result(&ok).unwrap(), "OK");
}

#[test]
fn parse_item_active_with_info_name() {
    let v = json!({
        "gid": "abc123", "status": "active",
        "totalLength": "1073741824", "completedLength": "536870912",
        "downloadSpeed": "1048576", "uploadSpeed": "65536",
        "dir": "/home/u/Downloads",
        "bittorrent": {"info": {"name": "ubuntu-24.04.iso"}},
        "files": [{"path": "/home/u/Downloads/ubuntu-24.04.iso"}]
    });
    let item = parse_item(&v).unwrap();
    assert_eq!(item.name, "ubuntu-24.04.iso");
    assert_eq!(item.percent_x10, 500);
    assert_eq!(item.eta_secs, Some(512));
    assert_eq!(item.down_speed, 1_048_576);
}

#[test]
fn parse_item_multifile_name_and_metadata_pending() {
    let v = json!({
        "gid": "g2", "status": "waiting", "totalLength": "0",
        "completedLength": "0", "downloadSpeed": "0", "uploadSpeed": "0",
        "dir": "/dl",
        "files": [{"path": "/dl/My Pack/a.txt"}, {"path": "/dl/My Pack/b.txt"}]
    });
    let item = parse_item(&v).unwrap();
    assert_eq!(item.name, "My Pack");
    assert_eq!(item.percent_x10, 0);
    assert_eq!(item.eta_secs, None);

    // Magnet metadata not fetched yet: no info name, placeholder file.
    let v2 = json!({
        "gid": "g3", "status": "active", "totalLength": "0",
        "completedLength": "0", "downloadSpeed": "0", "uploadSpeed": "0",
        "dir": "/dl", "bittorrent": {}, "files": []
    });
    assert_eq!(parse_item(&v2).unwrap().name, "");
}

#[test]
fn merge_dedupes_and_sorts() {
    let mk = |gid: &str, status: &str, name: &str| TorrentItem {
        gid: gid.into(),
        name: name.into(),
        status: status.into(),
        total: 0,
        completed: 0,
        down_speed: 0,
        up_speed: 0,
        percent_x10: 0,
        eta_secs: None,
        dir: "/dl".into(),
        error: String::new(),
        file_paths: vec![],
    };
    let merged = merge_items(vec![
        vec![mk("1", "active", "b")],
        vec![mk("1", "waiting", "b"), mk("2", "paused", "a")],
        vec![mk("3", "complete", "c")],
    ]);
    assert_eq!(merged.len(), 3);
    assert_eq!(merged[0].gid, "1");
    assert_eq!(merged[0].status, "active"); // first group wins
    assert_eq!(merged[1].gid, "2");
    assert_eq!(merged[2].gid, "3");
}

#[test]
fn global_stat_parse() {
    let s = parse_global_stat(&json!({
        "downloadSpeed": "2048", "uploadSpeed": "1024",
        "numActive": "2", "numWaiting": "1", "numStopped": "5"
    }));
    assert_eq!(s.down_speed, 2048);
    assert_eq!(s.active, 2);
    assert_eq!(s.stopped, 5);
}

#[test]
fn delete_plan_stays_inside_dir() {
    let (files, folders) = delete_plan(
        "/home/u/Downloads",
        &[
            "/home/u/Downloads/Pack/a.txt".into(),
            "/home/u/Downloads/Pack/sub/b.txt".into(),
            "/etc/passwd".into(),
            "/home/u/Downloads/../secret".into(),
            "/home/u/Downloads".into(),
        ],
    );
    assert!(files.contains(&"/home/u/Downloads/Pack/a.txt".to_string()));
    assert!(files.contains(&"/home/u/Downloads/Pack/a.txt.aria2".to_string()));
    assert!(!files.iter().any(|f| f.contains("passwd")));
    assert!(!files.iter().any(|f| f.contains("secret")));
    assert_eq!(
        folders,
        vec![
            "/home/u/Downloads/Pack/sub".to_string(),
            "/home/u/Downloads/Pack".to_string()
        ]
    );
    // Relative or empty dir: delete nothing.
    assert!(delete_plan("", &["/x/y".into()]).0.is_empty());
    assert!(delete_plan("Downloads", &["Downloads/a".into()])
        .0
        .is_empty());
}

#[test]
fn base64_known_values() {
    assert_eq!(base64_encode(b""), "");
    assert_eq!(base64_encode(b"f"), "Zg==");
    assert_eq!(base64_encode(b"fo"), "Zm8=");
    assert_eq!(base64_encode(b"foo"), "Zm9v");
    assert_eq!(base64_encode(b"dummy"), "ZHVtbXk=");
}

#[test]
fn secret_validation() {
    assert!(valid_secret(SECRET));
    assert!(!valid_secret("short"));
    assert!(!valid_secret("zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz"));
    assert!(!valid_secret(""));
}

#[test]
fn settings_sanitize_and_strip() {
    let s = Settings {
        theme: "nope".into(),
        lang: "fr".into(),
        download_dir: "  ".into(),
        down_limit_kb: u64::MAX,
        up_limit_kb: 100,
    }
    .sanitized();
    assert_eq!(s.theme, "caramel");
    assert_eq!(s.lang, "en");
    assert_eq!(s.download_dir, "~/Downloads");
    assert_eq!(s.down_limit_kb, 10_000_000);
    assert_eq!(s.up_limit_kb, 100);

    let mut v = json!({"theme": "navy", "rpcSecret": "x", "nested": {"token": "y", "lang": "ko"}});
    strip_secrets(&mut v);
    assert_eq!(v, json!({"theme": "navy", "nested": {"lang": "ko"}}));
}

#[test]
fn formatting() {
    assert_eq!(format_bytes(0), "0 B");
    assert_eq!(format_bytes(1536), "1.5 KB");
    assert_eq!(format_bytes(1_073_741_824), "1.0 GB");
    assert_eq!(format_speed(1_048_576), "1.0 MB/s");
    assert_eq!(format_eta(45), "45s");
    assert_eq!(format_eta(125), "2m 5s");
    assert_eq!(format_eta(3700), "1h 1m");
    assert_eq!(format_eta(90_000), "1d 1h");
}

#[test]
fn expand_home_works() {
    assert!(expand_home("~/Downloads").ends_with("/Downloads"));
    assert_eq!(expand_home("/data/dl"), "/data/dl");
    assert!(is_torrent_file_name("a.TORRENT"));
    assert!(!is_torrent_file_name("a.zip"));
}

// ------------------------------------------------- fake aria2 round-trip
//
// A tiny TcpListener that answers like aria2's JSON-RPC endpoint, so the
// real HTTP client + request builders + response parsers run end to end
// without aria2 installed.

fn fake_aria2(chunked: bool) -> (u16, std::thread::JoinHandle<Vec<String>>) {
    use std::io::{Read, Write};
    let listener = std::net::TcpListener::bind(("127.0.0.1", 0)).unwrap();
    let port = listener.local_addr().unwrap().port();
    let handle = std::thread::spawn(move || {
        let mut bodies = Vec::new();
        // Answer exactly 3 requests: getVersion, addUri, tellActive.
        for _ in 0..3 {
            let (mut stream, _) = listener.accept().unwrap();
            let mut buf = Vec::new();
            let mut tmp = [0u8; 4096];
            // Read headers, then the Content-Length body.
            let mut need: Option<usize> = None;
            loop {
                let n = stream.read(&mut tmp).unwrap();
                if n == 0 {
                    break;
                }
                buf.extend_from_slice(&tmp[..n]);
                let text = String::from_utf8_lossy(&buf).to_string();
                if need.is_none() {
                    if let Some(idx) = text.find("\r\n\r\n") {
                        let len: usize = text[..idx]
                            .lines()
                            .find_map(|l| {
                                l.to_lowercase()
                                    .strip_prefix("content-length:")
                                    .map(|v| v.trim().parse().unwrap_or(0))
                            })
                            .unwrap_or(0);
                        need = Some(idx + 4 + len);
                    }
                }
                if let Some(total) = need {
                    if buf.len() >= total {
                        break;
                    }
                }
            }
            let text = String::from_utf8_lossy(&buf).to_string();
            let body = text.split("\r\n\r\n").nth(1).unwrap_or("").to_string();
            bodies.push(body.clone());
            let req: serde_json::Value = serde_json::from_str(&body).unwrap();
            let result = match req["method"].as_str().unwrap_or("") {
                "aria2.getVersion" => json!({"version": "1.37.0", "enabledFeatures": []}),
                "aria2.addUri" => json!("2089b05ecca3d829"),
                "aria2.tellActive" => json!([{
                    "gid": "2089b05ecca3d829", "status": "active",
                    "totalLength": "2048", "completedLength": "1024",
                    "downloadSpeed": "512", "uploadSpeed": "0",
                    "dir": "/home/u/Downloads",
                    "bittorrent": {"info": {"name": "demo.iso"}},
                    "files": [{"path": "/home/u/Downloads/demo.iso"}]
                }]),
                _ => json!(null),
            };
            let payload = json!({"jsonrpc": "2.0", "id": req["id"], "result": result}).to_string();
            let resp = if chunked {
                format!(
                    "HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n{:x}\r\n{}\r\n0\r\n\r\n",
                    payload.len(),
                    payload
                )
            } else {
                format!(
                    "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\n\r\n{}",
                    payload.len(),
                    payload
                )
            };
            stream.write_all(resp.as_bytes()).unwrap();
        }
        bodies
    });
    (port, handle)
}

#[test]
fn rpc_round_trip_against_fake_aria2() {
    let (port, handle) = fake_aria2(false);
    let v = rpc_http_call(port, &req_version(SECRET)).unwrap();
    assert_eq!(v["version"], "1.37.0");

    let magnet = "magnet:?xt=urn:btih:0123456789abcdef0123456789abcdef01234567";
    let gid = rpc_http_call(port, &req_add_uri(SECRET, magnet, "/home/u/Downloads")).unwrap();
    assert_eq!(gid, "2089b05ecca3d829");

    let active = rpc_http_call(port, &req_tell_active(SECRET)).unwrap();
    let items = parse_items(&active);
    assert_eq!(items.len(), 1);
    assert_eq!(items[0].name, "demo.iso");
    assert_eq!(items[0].percent_x10, 500);
    assert_eq!(items[0].eta_secs, Some(2));

    // Every request carried the token as first param.
    let bodies = handle.join().unwrap();
    assert_eq!(bodies.len(), 3);
    for b in &bodies {
        let req: serde_json::Value = serde_json::from_str(b).unwrap();
        assert_eq!(req["params"][0], format!("token:{SECRET}"));
    }
}

#[test]
fn rpc_round_trip_chunked_and_engine_off() {
    let (port, handle) = fake_aria2(true);
    let v = rpc_http_call(port, &req_version(SECRET)).unwrap();
    assert_eq!(v["version"], "1.37.0");
    // Drain the remaining two fake answers so the thread can finish.
    let _ = rpc_http_call(port, &req_global_stat(SECRET));
    let _ = rpc_http_call(port, &req_global_stat(SECRET));
    let _ = handle.join();

    // Nothing listening: clean "engine-off", no secret in the message.
    let dead = std::net::TcpListener::bind(("127.0.0.1", 0)).unwrap();
    let dead_port = dead.local_addr().unwrap().port();
    drop(dead);
    let err = rpc_http_call(dead_port, &req_version(SECRET)).unwrap_err();
    assert_eq!(err, "engine-off");
    assert!(!err.contains(SECRET));
}
