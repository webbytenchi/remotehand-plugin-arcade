use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::io::{self, ErrorKind, Read, Write};

const PLUGIN_ID: &str = "remotehand.arcade";
const PLUGIN_VERSION: &str = "0.1.1";
const API_VERSION: u32 = 1;
const MAX_FRAME_BYTES: usize = 16 * 1024 * 1024;
const MAX_SCORE_BYTES: usize = 256 * 1024;
const SETTINGS_KEY: &str = "arcade-settings-v1";

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PluginHello<'a> {
    #[serde(rename = "type")]
    message_type: &'static str,
    plugin_id: &'a str,
    api_version: u32,
    plugin_version: &'a str,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct HostReady {
    #[serde(rename = "type")]
    message_type: String,
    plugin_id: String,
    api_version: u32,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct HostRequest {
    #[serde(rename = "type")]
    message_type: String,
    request_id: u64,
    method: String,
    #[serde(default)]
    params: Value,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct PluginResponse {
    #[serde(rename = "type")]
    message_type: &'static str,
    request_id: u64,
    ok: bool,
    result: Value,
    error: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct PluginHostRequest<'a> {
    #[serde(rename = "type")]
    message_type: &'static str,
    request_id: u64,
    method: &'a str,
    params: Value,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct HostResponse {
    #[serde(rename = "type")]
    message_type: String,
    request_id: u64,
    #[serde(default)]
    ok: bool,
    #[serde(default)]
    result: Value,
    #[serde(default)]
    error: String,
}

fn write_frame<W: Write, T: Serialize>(writer: &mut W, value: &T) -> Result<(), String> {
    let payload = serde_json::to_vec(value).map_err(|error| error.to_string())?;
    if payload.is_empty() || payload.len() > MAX_FRAME_BYTES {
        return Err("frame exceeds Arcade Plugin API limit".to_string());
    }
    writer
        .write_all(&(payload.len() as u32).to_le_bytes())
        .map_err(|error| error.to_string())?;
    writer.write_all(&payload).map_err(|error| error.to_string())?;
    writer.flush().map_err(|error| error.to_string())
}

fn read_frame<R: Read>(reader: &mut R) -> Result<Option<Vec<u8>>, String> {
    let mut length = [0u8; 4];
    match reader.read_exact(&mut length) {
        Ok(()) => {}
        Err(error) if error.kind() == ErrorKind::UnexpectedEof => return Ok(None),
        Err(error) => return Err(error.to_string()),
    }

    let length = u32::from_le_bytes(length) as usize;
    if length == 0 || length > MAX_FRAME_BYTES {
        return Err(format!("invalid frame length: {length}"));
    }

    let mut payload = vec![0u8; length];
    reader
        .read_exact(&mut payload)
        .map_err(|error| error.to_string())?;
    Ok(Some(payload))
}

fn call_host<R: Read, W: Write>(
    reader: &mut R,
    writer: &mut W,
    next_request_id: &mut u64,
    method: &str,
    params: Value,
) -> Result<Value, String> {
    *next_request_id = next_request_id.wrapping_add(1).max(1);
    let request_id = *next_request_id;

    write_frame(
        writer,
        &PluginHostRequest {
            message_type: "plugin.request",
            request_id,
            method,
            params,
        },
    )?;

    let payload = read_frame(reader)?
        .ok_or_else(|| "host closed stream while awaiting host.response".to_string())?;
    let response: HostResponse = serde_json::from_slice(&payload)
        .map_err(|error| format!("invalid host.response: {error}"))?;

    if response.message_type != "host.response" {
        return Err(format!(
            "unexpected message while awaiting host.response: {}",
            response.message_type
        ));
    }
    if response.request_id != request_id {
        return Err(format!(
            "host.response requestId mismatch: expected {request_id}, got {}",
            response.request_id
        ));
    }

    if response.ok {
        Ok(response.result)
    } else if response.error.trim().is_empty() {
        Err(format!("host API method {method} failed"))
    } else {
        Err(response.error)
    }
}

fn score_key(game: &str) -> Result<&'static str, String> {
    match game {
        "snake" => Ok("highscores-snake-v1"),
        "minesweeper" => Ok("highscores-minesweeper-v1"),
        _ => Err("unsupported Arcade game".to_string()),
    }
}

fn validate_payload(value: &Value) -> Result<(), String> {
    let bytes = serde_json::to_vec(value).map_err(|error| error.to_string())?;
    if bytes.len() > MAX_SCORE_BYTES {
        return Err("Arcade score data exceeds 256 KiB".to_string());
    }
    Ok(())
}

fn dispatch(
    request: &HostRequest,
    host_call: &mut dyn FnMut(&str, Value) -> Result<Value, String>,
) -> Result<Value, String> {
    match request.method.as_str() {
        "runtime.ping" => Ok(json!({
            "pluginId": PLUGIN_ID,
            "pluginVersion": PLUGIN_VERSION,
            "apiVersion": API_VERSION,
            "status": "ok"
        })),
        "settings.get" => {
            let result = host_call("storage.get", json!({ "key": SETTINGS_KEY }))?;
            Ok(result.get("value").cloned().unwrap_or(Value::Null))
        }
        "settings.set" => {
            validate_payload(&request.params)?;
            host_call(
                "storage.set",
                json!({ "key": SETTINGS_KEY, "value": request.params }),
            )?;
            Ok(json!({ "stored": true }))
        }
        "scores.get" => {
            let game = request
                .params
                .get("game")
                .and_then(Value::as_str)
                .ok_or_else(|| "scores.get requires game".to_string())?;
            let key = score_key(game)?;
            let result = host_call("storage.get", json!({ "key": key }))?;
            Ok(result.get("value").cloned().unwrap_or(Value::Null))
        }
        "scores.set" => {
            let game = request
                .params
                .get("game")
                .and_then(Value::as_str)
                .ok_or_else(|| "scores.set requires game".to_string())?;
            let value = request
                .params
                .get("value")
                .cloned()
                .ok_or_else(|| "scores.set requires value".to_string())?;
            validate_payload(&value)?;
            let key = score_key(game)?;
            host_call("storage.set", json!({ "key": key, "value": value }))?;
            Ok(json!({ "stored": true }))
        }
        method => Err(format!("unsupported plugin method: {method}")),
    }
}

fn run() -> Result<(), String> {
    let mut stdin = io::stdin().lock();
    let mut stdout = io::stdout().lock();

    write_frame(
        &mut stdout,
        &PluginHello {
            message_type: "plugin.hello",
            plugin_id: PLUGIN_ID,
            api_version: API_VERSION,
            plugin_version: PLUGIN_VERSION,
        },
    )?;

    let payload = read_frame(&mut stdin)?
        .ok_or_else(|| "host closed stream before host.ready".to_string())?;
    let ready: HostReady =
        serde_json::from_slice(&payload).map_err(|error| format!("invalid host.ready: {error}"))?;

    if ready.message_type != "host.ready"
        || ready.plugin_id != PLUGIN_ID
        || ready.api_version != API_VERSION
    {
        return Err("RemoteHand rejected Plugin API v1 startup contract".to_string());
    }

    let mut next_host_request_id = 0u64;

    while let Some(payload) = read_frame(&mut stdin)? {
        let request: HostRequest = serde_json::from_slice(&payload)
            .map_err(|error| format!("invalid host request: {error}"))?;

        if request.message_type != "host.request" {
            return Err(format!(
                "unexpected Plugin API v1 message type: {}",
                request.message_type
            ));
        }

        let mut host_call = |method: &str, params: Value| {
            call_host(
                &mut stdin,
                &mut stdout,
                &mut next_host_request_id,
                method,
                params,
            )
        };

        let (ok, result, error) = match dispatch(&request, &mut host_call) {
            Ok(result) => (true, result, String::new()),
            Err(error) => (false, Value::Null, error),
        };

        write_frame(
            &mut stdout,
            &PluginResponse {
                message_type: "plugin.response",
                request_id: request.request_id,
                ok,
                result,
                error,
            },
        )?;
    }

    Ok(())
}

fn main() {
    if let Err(error) = run() {
        eprintln!("RemoteHand Arcade plugin failed: {error}");
        std::process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn score_keys_are_game_owned() {
        assert_eq!(score_key("snake").unwrap(), "highscores-snake-v1");
        assert_eq!(
            score_key("minesweeper").unwrap(),
            "highscores-minesweeper-v1"
        );
        assert!(score_key("blocks").is_err());
    }

    #[test]
    fn runtime_version_matches_manifest() {
        let manifest: Value =
            serde_json::from_str(include_str!("../plugin.json")).expect("plugin.json must parse");
        assert_eq!(manifest["version"], PLUGIN_VERSION);
    }

    #[test]
    fn compute_empire_hardware_economy_uses_tiered_capacity_and_safe_prices() {
        let source = include_str!("../ui/compute-empire.html");
        assert!(source.contains("const ingressCapacityAt=level=>"));
        assert!(source.contains("const ramCapacityAt=level=>"));
        assert!(source.contains("Math.pow(1+0.22*Math.max(0,level),1.65)"));
        assert!(source.contains("const ingressCapacity=()=>ingressCapacityAt(s.ingress)"));
        assert!(source.contains("ramCapacityAt(s.boardHardware[b].ram)*healthRate"));
        assert!(source.contains("return ingressCapacity()<researchLimit(\"ingress\")"));
        assert!(source.contains("selectedUtility().power<30"));
    }

    #[test]
    fn compute_empire_recruit_name_pools_are_gender_consistent() {
        let source = include_str!("../ui/compute-empire.html");
        for (name, expected) in [
            ("STAFF_FIRST_FEMALE", 200),
            ("STAFF_FIRST_MALE", 200),
            ("STAFF_LAST", 400),
        ] {
            let prefix = format!("const {name}=");
            let line = source
                .lines()
                .find(|line| line.starts_with(&prefix))
                .expect("Name pool declaration missing");
            let values: Vec<String> = serde_json::from_str(
                line.strip_prefix(&prefix).unwrap().trim_end_matches(';'),
            )
            .expect("Name pool must be a JSON array");
            assert_eq!(values.len(), expected, "{name} must have {expected} entries");
            let unique: std::collections::HashSet<&str> =
                values.iter().map(String::as_str).collect();
            assert_eq!(unique.len(), expected, "{name} must not contain duplicates");
        }
        assert!(source.contains("const gender=Math.random()<.5?\"Female\":\"Male\",name=employeeName(gender)"));
        assert!(source.contains("function employeeName(gender)"));
    }

    #[test]
    fn compute_empire_hardware_popovers_match_overflow_billing_pattern() {
        let source = include_str!("../ui/compute-empire.html");
        assert!(source.contains(".diagram-help-target:hover .diagram-help-bubble"));
        assert!(source.contains("id=\"overflowHelpTarget\""));
        assert!(source.contains("id=\"billingHelpTarget\""));
        assert!(source.contains("id=\"hardwareHoverAreas\""));
        for component in ["ingress", "ram", "cpu", "clock", "gpu", "power", "cooling"] {
            assert!(
                source.contains(&format!("hover(\"{component}\"")),
                "Missing styled hover popover for {component}"
            );
        }
        // Work-indicator overlays can sit between hardware controls and hover targets,
        // provided they do not intercept pointer events or cover hover help regions.
        let controls = source.find("<g id=\"hardwareControls\"></g>")
            .expect("Hardware controls layer missing");
        let wrenches = source.find("<g id=\"maintenanceWrenches\" pointer-events=\"none\"></g>")
            .expect("Non-interactive maintenance wrench layer missing");
        let hover_areas = source.find("<g id=\"hardwareHoverAreas\"></g>")
            .expect("Hardware hover layer missing");
        assert!(
            controls < wrenches && wrenches < hover_areas,
            "Hover areas must remain above all dynamic hardware overlays"
        );
    }

    #[test]
    fn playable_compute_empire_matches_standalone_source() {
        // Arcade launches this JSON-escaped HTML copy from ui/index.html,
        // not ui/compute-empire.html directly. Keep both in sync.
        let index = include_str!("../ui/index.html");
        let declaration = index
            .lines()
            .find(|line| line.trim_start().starts_with("const embeddedComputeEmpire = "))
            .expect("Arcade embedded Compute Empire declaration must exist");
        let literal = declaration
            .trim()
            .strip_prefix("const embeddedComputeEmpire = ")
            .and_then(|line| line.strip_suffix(';'))
            .expect("embedded Compute Empire must be a JSON string declaration");
        let embedded: String =
            serde_json::from_str(literal).expect("embedded Compute Empire must decode");
        let source = include_str!("../ui/compute-empire.html");
        assert_eq!(
            embedded.replace("\r\n", "\n"),
            source.replace("\r\n", "\n"),
            "Embedded playable Compute Empire is stale; sync ui/index.html with ui/compute-empire.html"
        );
    }

    #[test]
    fn embedded_compute_empire_cannot_close_arcade_script_early() {
        // Browsers parse HTML script end tags even inside JavaScript strings.
        // A literal nested </script> exposes the rest as page text and breaks Play.
        let index = include_str!("../ui/index.html");
        assert_eq!(
            index.matches("</script>").count(),
            1,
            "Only Arcade's final script closing tag may be literal"
        );
        let declaration = index
            .lines()
            .find(|line| line.trim_start().starts_with("const embeddedComputeEmpire = "))
            .expect("Arcade embedded game declaration must exist");
        assert!(
            declaration.contains(r"\u003c/script>"),
            "Embedded game must HTML-escape its nested script closing tag"
        );
        assert!(
            !declaration.contains("</script>"),
            "Nested literal script end tag would truncate Arcade JavaScript"
        );
    }

    #[test]
    fn payload_limit_accepts_normal_score_data() {
        let value = json!({
            "version": 1,
            "scores": [{"playerName": "Papa", "scoreValue": 100, "achievedAt": 1}]
        });
        assert!(validate_payload(&value).is_ok());
    }
}
