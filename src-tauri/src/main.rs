#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::HashSet;
use std::process::Command;
use tauri::Emitter;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Shortcut, ShortcutState};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

const WHITELIST_EXES: &[&str] = &[
    "system",
    "system idle process",
    "registry",
    "smss.exe",
    "csrss.exe",
    "wininit.exe",
    "services.exe",
    "lsass.exe",
    "svchost.exe",
    "fontdrvhost.exe",
    "winlogon.exe",
    "dwm.exe",
    "explorer.exe",
    "sihost.exe",
    "taskhostw.exe",
    "ctfmon.exe",
    "runtimebroker.exe",
    "searchindexer.exe",
    "searchhost.exe",
    "spoolsv.exe",
    "audiodg.exe",
    "conhost.exe",
    "dllhost.exe",
    "wudfhost.exe",
    "dashost.exe",
    "wlanext.exe",
    "shellexperiencehost.exe",
    "shellhost.exe",
    "smartscreen.exe",
    "startmenuexperiencehost.exe",
    "textinputhost.exe",
    "securityhealthservice.exe",
    "securityhealthsystray.exe",
    "msmpeng.exe",
    "nissrv.exe",
    "mpdefendercoreservice.exe",
    "msedgewebview2.exe",
    "webview2.exe",
    "jamals-exam.exe",
    "jamals exam.exe",
    "livekit.exe",
    "tasklist.exe",
    "taskkill.exe",
    "cmd.exe",
    "clip.exe",
];

fn clear_os_clipboard() {
    #[cfg(target_os = "windows")]
    {
        let _ = Command::new("cmd")
            .args(["/C", "echo off | clip"])
            .creation_flags(CREATE_NO_WINDOW)
            .output();
    }
}

fn get_non_whitelisted_processes() -> Vec<String> {
    let mut found = Vec::new();
    #[cfg(target_os = "windows")]
    {
        let wl: HashSet<&str> = WHITELIST_EXES.iter().copied().collect();
        // Never classify an unknown process as killable based on tasklist name.
        // tasklist /FO CSV has neither trusted executable path nor owner.
        let user_apps: HashSet<&str> = ["notepad.exe", "chrome.exe", "msedge.exe", "firefox.exe",
            "telegram.exe", "discord.exe", "whatsapp.exe", "zoom.exe"].into_iter().collect();
        if let Ok(out) = Command::new("tasklist")
            .args(["/FO", "CSV", "/NH"])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
        {
            let text = String::from_utf8_lossy(&out.stdout);
            let mut seen = HashSet::new();
            for line in text.lines() {
                let trimmed = line.trim();
                if trimmed.is_empty() {
                    continue;
                }
                if let Some(first) = trimmed.split(',').next() {
                    let exe = first.trim_matches('"').trim();
                    let lower = exe.to_lowercase();
                    if user_apps.contains(lower.as_str()) && !wl.contains(lower.as_str()) && seen.insert(lower) {
                        found.push(exe.to_string());
                    }
                }
            }
        }
    }
    found
}

#[tauri::command]
fn list_non_whitelisted_apps() -> Vec<String> {
    get_non_whitelisted_processes()
}

#[tauri::command]
fn enforce_whitelist_apps() -> Vec<String> {
    // Emergency fail-safe: older taskkill /IM implementation could terminate Windows
    // shell/security processes by name without checking path or owner. A name-only
    // process list is insufficient to authorize termination. Log-only is the only
    // supported mode until a verified PID+path+owner policy exists.
    Vec::new()
}

#[tauri::command]
fn clear_clipboard() {
    clear_os_clipboard();
}

fn main() {
    let prt_scr = Shortcut::new(None, Code::PrintScreen);

    tauri::Builder::default()
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(move |app, shortcut, event| {
                    if shortcut == &prt_scr && event.state() == ShortcutState::Pressed {
                        clear_os_clipboard();
                        let _ = app.emit("printscreen-attempt", "PrintScreen");
                    }
                })
                .build(),
        )
        .setup(move |app| {
            let _ = app.global_shortcut().register(prt_scr);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_non_whitelisted_apps,
            enforce_whitelist_apps,
            clear_clipboard
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
