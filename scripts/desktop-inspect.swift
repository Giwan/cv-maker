import AppKit
import Foundation
import Darwin

func physicalPath(_ path: String) -> String {
    guard let resolved = realpath(path, nil) else { return path }
    defer { free(resolved) }
    return String(cString: resolved)
}

func bundleInfo(_ url: URL) -> [String: Any] {
    let plist = NSDictionary(contentsOf: url.appendingPathComponent("Contents/Info.plist")) as? [String: Any] ?? [:]
    return [
        "path": url.path,
        "realPath": physicalPath(url.path),
        "displayName": FileManager.default.displayName(atPath: url.path),
        "name": plist["CFBundleName"] as? String ?? "",
        "identifier": plist["CFBundleIdentifier"] as? String ?? "",
        "executableName": plist["CFBundleExecutable"] as? String ?? "",
        "plistDisplayName": plist["CFBundleDisplayName"] as? String ?? ""
    ]
}

func isInside(_ path: String, _ root: String) -> Bool {
    return path == root || path.hasPrefix(root + "/")
}

func workingDirectory(_ pid: pid_t) -> String {
    let task = Process()
    let pipe = Pipe()
    task.executableURL = URL(fileURLWithPath: "/usr/sbin/lsof")
    task.arguments = ["-a", "-p", String(pid), "-d", "cwd", "-Fn"]
    task.standardOutput = pipe
    task.standardError = FileHandle.nullDevice
    do {
        try task.run()
        let data = pipe.fileHandleForReading.readDataToEndOfFile()
        task.waitUntilExit()
        let lines = String(data: data, encoding: .utf8)?.split(separator: "\n") ?? []
        return lines.first(where: { $0.hasPrefix("n") }).map { String($0.dropFirst()) } ?? ""
    } catch {
        return ""
    }
}

func belongsToProject(_ app: NSRunningApplication, _ root: String) -> Bool {
    guard !app.isTerminated, let bundle = app.bundleURL, bundle.pathExtension == "app" else { return false }
    let paths = [app.bundleURL?.path ?? "", app.executableURL?.path ?? ""]
    if paths.contains(where: { isInside(physicalPath($0), root) }) { return true }
    if paths.contains(where: { $0.contains("laufey_webview") }) {
        let directory = workingDirectory(app.processIdentifier)
        guard !directory.isEmpty else { return false }
        let cwd = physicalPath(directory)
        return cwd == root
    }
    return false
}

func windowCount(_ pid: pid_t) -> Int {
    let windows = CGWindowListCopyWindowInfo(.optionAll, kCGNullWindowID) as? [[String: Any]] ?? []
    return windows.filter {
        ($0[kCGWindowOwnerPID as String] as? Int) == Int(pid) &&
        ($0[kCGWindowLayer as String] as? Int) == 0
    }.count
}

func applicationInfo(_ app: NSRunningApplication) -> [String: Any] {
    let url = app.bundleURL ?? URL(fileURLWithPath: app.executableURL?.path ?? "/")
    var info = bundleInfo(url)
    info["pid"] = Int(app.processIdentifier)
    info["executablePath"] = app.executableURL?.path ?? ""
    info["processName"] = app.localizedName ?? ""
    info["windowCount"] = windowCount(app.processIdentifier)
    return info
}

let root = physicalPath(CommandLine.arguments[1])
let bundles = CommandLine.arguments.dropFirst(2).compactMap { path -> [String: Any]? in
    guard FileManager.default.fileExists(atPath: path) else { return nil }
    return bundleInfo(URL(fileURLWithPath: path))
}
let applications = NSWorkspace.shared.runningApplications
    .filter { belongsToProject($0, root) }
    .map(applicationInfo)
let data = try JSONSerialization.data(withJSONObject: ["bundles": bundles, "applications": applications], options: [.sortedKeys])
print(String(data: data, encoding: .utf8)!)
