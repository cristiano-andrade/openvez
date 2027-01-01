//! Build and exercise the local Talk bindings and the optional board client.
use anyhow::{Context, Result, bail, ensure};
use serde::Deserialize;
use std::collections::{HashMap, HashSet};
use std::env;
use std::fs;
use std::path::Path;
use std::process::{Command, Stdio};

const HTTP: &str = "http-typescript";
const CONTRACT: &str = "contracts/http/v1/openapi.json";

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Manifest {
    schema_version: u32,
    generators: HashMap<String, String>,
    targets: Vec<Target>,
    unverified: Vec<String>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Target {
    name: String,
    generator: String,
    support: String,
}

impl Manifest {
    fn read() -> Result<Self> {
        let data: Self = serde_json::from_str(include_str!("../../bindings/targets.json"))?;
        ensure!(data.schema_version == 1, "unsupported SDK manifest version");
        let mut names = HashSet::new();
        for target in &data.targets {
            let name = target.name.as_str();
            ensure!(names.insert(name), "duplicate SDK target {name}");
            let generator = match name {
                "swift" | "kotlin" | "python" | "ruby" => "uniffi-bindgen",
                "javascript" => "wasm-bindgen",
                HTTP => "openapi-generator-cli",
                _ => bail!("unknown SDK target {name}"),
            };
            ensure!(
                target.generator == generator && data.generators.contains_key(generator),
                "expected a pinned {generator} for {name}"
            );
            ensure!(
                matches!(target.support.as_str(), "supported" | "experimental"),
                "unknown support level for {name}"
            );
        }
        ensure!(!names.is_empty(), "no SDK targets");
        Ok(data)
    }
}

fn run(command: &mut Command) -> Result<()> {
    let status = command
        .status()
        .with_context(|| format!("starting {command:?}"))?;
    ensure!(status.success(), "{command:?} exited with {status}");
    Ok(())
}

fn check_generator(name: &str, version: &str) -> Result<()> {
    let output = Command::new(name)
        .arg("--version")
        .output()
        .with_context(|| format!("install {name} {version}"))?;
    let actual = String::from_utf8(output.stdout)?;
    ensure!(
        output.status.success() && actual.trim() == format!("{name} {version}"),
        "expected {name} {version}, got {}",
        actual.trim()
    );
    Ok(())
}

fn generate(target: &Target, build: &Path, out: &Path) -> Result<()> {
    fs::create_dir(out)?;
    if target.name == HTTP {
        return run(Command::new("bindings/http/generator.sh")
            .arg("generate")
            .arg(out)
            .env("CARGO_TARGET_DIR", build));
    }
    let mut command = Command::new(&target.generator);
    if target.name == "javascript" {
        command
            .args(["--target", "web", "--out-name", "openvez_talk", "--out-dir"])
            .arg(out)
            .arg(build.join("wasm32-unknown-unknown/release/openvez_wasm.wasm"));
    } else {
        command
            .args([
                "generate",
                "--metadata-no-deps",
                "--no-format",
                "--language",
            ])
            .arg(&target.name)
            .arg("--out-dir")
            .arg(out)
            .arg(build.join("debug/libopenvez_uniffi.so"));
    }
    run(&mut command)?;
    ensure!(
        fs::read_dir(out)?.next().is_some(),
        "generator produced no bindings"
    );
    Ok(())
}

fn compare(left: &Path, right: &Path) -> Result<()> {
    let output = Command::new("diff")
        .args(["-qr", "--no-dereference"])
        .arg(left)
        .arg(right)
        .output()
        .context("starting diff")?;
    ensure!(
        output.status.success(),
        "generated bindings differ: {}{}",
        String::from_utf8_lossy(&output.stdout),
        String::from_utf8_lossy(&output.stderr)
    );
    Ok(())
}

// Replace only the selected target, after the new output is complete.
fn retain(stage: &Path, source: &Path, destination: &Path) -> Result<()> {
    if destination.try_exists()? {
        fs::rename(destination, stage.join("previous"))?;
    }
    fs::rename(source, destination)?;
    println!("Wrote {}", destination.display());
    Ok(())
}

fn test(target: &Target, package: &Path, traces: &Path) -> Result<()> {
    if target.name == HTTP {
        return run(Command::new("python3")
            .args(["-B", "apps/board-api/tests/http_client.py"])
            .arg(package));
    }
    let fixture: serde_json::Value = serde_json::from_slice(&fs::read(traces)?)?;
    let cases = fixture["cases"]
        .as_array()
        .context("missing conversations")?;
    let mut steps = 0;
    for case in cases {
        let rows = case["steps"].as_array().context("missing steps")?;
        ensure!(!rows.is_empty(), "empty conversation");
        steps += rows.len();
    }
    ensure!(steps > 0, "empty fixture");
    let counts = format!("{} conversations, {steps} steps", cases.len());
    println!("Checking {counts}");
    let result = Command::new("bindings/test.sh")
        .arg(&target.name)
        .arg(package)
        .arg(traces)
        .stderr(Stdio::inherit())
        .output()?;
    let log = String::from_utf8_lossy(&result.stdout);
    print!("{log}");
    ensure!(
        result.status.success(),
        "installed client failed ({})",
        result.status
    );
    ensure!(
        log.contains(&format!("passed {counts}")),
        "missing client result, expected 'passed {counts}'"
    );
    Ok(())
}

fn build_local_binding(target: &Target, version: &str) -> Result<()> {
    check_generator(&target.generator, version)?;
    let mut cargo = Command::new("cargo");
    cargo.args(["build", "--frozen", "-p"]);
    if target.name == "javascript" {
        cargo.args([
            "openvez-wasm",
            "--release",
            "--target",
            "wasm32-unknown-unknown",
        ]);
    } else {
        cargo.arg("openvez-uniffi");
    }
    run(&mut cargo)
}

fn execute(
    target: &Target,
    version: &str,
    action: &str,
    build: &Path,
    traces: &Path,
) -> Result<()> {
    if target.name != HTTP {
        build_local_binding(target, version)?;
    }
    let sdk = build.join("sdk").join(&target.name);
    fs::create_dir_all(&sdk)?;
    let stage = tempfile::tempdir_in(&sdk)?;
    let first = stage.path().join("first");
    let second = stage.path().join("second");
    generate(target, build, &first)?;
    generate(target, build, &second)?;
    compare(&first, &second).context("generation is not deterministic")?;

    if target.name == HTTP {
        let contract = first.join("openapi.json");
        if action == "generate" {
            fs::copy(contract, CONTRACT)?;
        } else {
            ensure!(
                fs::read(contract)? == fs::read(CONTRACT)?,
                "stale {CONTRACT}, review changes then run cargo xtask sdk generate {HTTP}"
            );
        }
    }

    let saved = sdk.join("generated");
    if action == "generate" {
        return retain(stage.path(), &first, &saved);
    }
    if saved.try_exists()? {
        compare(&first, &saved).with_context(|| {
            format!(
                "stale bindings, review changes then run cargo xtask sdk generate {}",
                target.name
            )
        })?;
    }

    let package = stage.path().join("package");
    fs::create_dir(&package)?;
    run(Command::new("bindings/package.sh")
        .arg(&target.name)
        .arg(&first)
        .arg(&package)
        .env("CARGO_TARGET_DIR", build))?;
    if action == "package" {
        return retain(stage.path(), &package, &sdk.join("package"));
    }
    test(target, &package, traces)
}

fn main() -> Result<()> {
    let args: Vec<_> = env::args().skip(1).collect();
    let usage = "cargo xtask sdk <generate|test|package> <--all|target> [--traces FILE]";
    let [sdk, action, selection, extra @ ..] = args.as_slice() else {
        bail!(usage)
    };
    ensure!(
        sdk == "sdk" && matches!(action.as_str(), "generate" | "test" | "package"),
        usage
    );
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).parent().unwrap();
    let traces = match extra {
        [] => root.join("docs/architecture/examples/transitions.json"),
        [flag, file] if action == "test" && flag == "--traces" && selection != HTTP => {
            fs::canonicalize(file)?
        }
        _ => bail!(usage),
    };
    env::set_current_dir(root)?;
    let build = root.join(env::var_os("CARGO_TARGET_DIR").unwrap_or_else(|| "target".into()));
    let manifest = Manifest::read()?;
    let targets: Vec<_> = manifest
        .targets
        .iter()
        .filter(|t| selection == "--all" || &t.name == selection)
        .collect();
    ensure!(!targets.is_empty(), "unknown SDK target {selection}");
    ensure!(
        cfg!(all(
            target_arch = "x86_64",
            target_os = "linux",
            target_env = "gnu"
        )),
        "unsupported host {}-{}, expected x86_64-linux-gnu",
        env::consts::ARCH,
        env::consts::OS
    );
    println!("Unverified: {}", manifest.unverified.join(", "));
    let mut failures = 0;
    for target in targets {
        let label = format!(
            "{} | {} | x86_64-linux-gnu | {action}",
            target.name, target.support
        );
        let version = &manifest.generators[&target.generator];
        println!("[{label}] {} {version}", target.generator);
        match execute(target, version, action, &build, &traces) {
            Ok(()) => println!("[{label}] OK"),
            Err(error) => {
                failures += 1;
                eprintln!("[{label}] FAILED: {error:#}");
            }
        }
    }
    ensure!(failures == 0, "{failures} SDK target(s) failed");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn missing_generator_fails_before_building() {
        let stage = tempfile::tempdir().unwrap();
        let absent = stage.path().join("absent");
        assert!(check_generator(absent.to_str().unwrap(), "0.1.0").is_err());
    }

    #[test]
    #[cfg(target_os = "linux")]
    fn detects_modified_missing_and_extra_generated_files() -> Result<()> {
        let stage = tempfile::tempdir()?;
        let first = stage.path().join("first");
        let copy = stage.path().join("copy");
        for dir in [&first, &copy] {
            fs::create_dir_all(dir.join("nested"))?;
            fs::write(dir.join("nested/client"), b"original")?;
        }
        compare(&first, &copy)?;
        fs::write(copy.join("nested/client"), b"modified")?;
        assert!(compare(&first, &copy).is_err());
        fs::remove_file(copy.join("nested/client"))?;
        assert!(compare(&first, &copy).is_err());
        assert!(compare(&copy, &first).is_err());
        Ok(())
    }
}
