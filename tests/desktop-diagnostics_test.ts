import {
  configDiagnostics,
  diagnosticsPassed,
  evaluateApplication,
  evaluateApplications,
  evaluateBundle,
  hasDesktopWindow,
  parseOwnedProcessIds,
  parseSnapshot,
  versionDiagnostic,
} from "../scripts/desktop-diagnostics.ts";
import {
  APP_IDENTIFIER,
  APP_NAME,
  TESTED_DENO_VERSION,
} from "../src/constants/app.ts";
import { DIAGNOSTIC_STATUS } from "../src/constants/desktop.ts";
import { joinPath } from "../src/paths.ts";
import { assert, assertEquals } from "./assert.ts";

const path = joinPath("project met spaties", "CV-Maker.app");
const bundle = {
  path,
  realPath: path,
  displayName: APP_NAME,
  name: APP_NAME,
  identifier: APP_IDENTIFIER,
  executableName: APP_NAME,
  plistDisplayName: APP_NAME,
};
const app = {
  ...bundle,
  pid: 42,
  processName: APP_NAME,
  windowCount: 1,
  executablePath: joinPath(path, "Contents", "MacOS", APP_NAME),
};

Deno.test("opruiming selecteert alleen executablepaden onder de unieke testroot", () => {
  const root = "/private/tmp/controle met spaties";
  const processes = [
    ` 42 ${root}/webview/build/CV-Maker.app/Contents/MacOS/CV-Maker`,
    ` 43 ${root}-ander/CV-Maker`,
    ` 44 /Applications/CV-Maker.app/Contents/MacOS/CV-Maker`,
    ` 45 /bin/test ${root}/voorbeeld`,
    "geen procesregel",
  ].join("\n");
  assertEquals(parseOwnedProcessIds(processes, root), [42]);
});

Deno.test("alleen procesregistratie bewijst nog geen desktopvenster", () => {
  assert(hasDesktopWindow(app));
  assert(!hasDesktopWindow({ ...app, windowCount: 0 }));
});

Deno.test("correcte identiteit met spaties in het pad slaagt", () => {
  assert(diagnosticsPassed(evaluateApplication(app, path)));
});

Deno.test("een correcte procesnaam maskeert geen aliaspad of verkeerde bestandsnaam", () => {
  const alias = {
    ...app,
    path: "laufey_webview.app",
    displayName: "laufey_webview",
  };
  const failures = evaluateApplication(alias, path).filter((row) =>
    row.status === DIAGNOSTIC_STATUS.fail
  );
  assertEquals(failures.map((row) => row.label), [
    "Geregistreerd bundelpad",
    "Bestandsweergavenaam",
  ]);
});

Deno.test("verkeerde fysieke bundel, id, executable en plistnaam falen", () => {
  for (
    const key of [
      "realPath",
      "identifier",
      "executableName",
      "name",
      "plistDisplayName",
    ] as const
  ) {
    assert(
      !diagnosticsPassed(
        evaluateBundle({ ...bundle, [key]: "verkeerd" }, path),
      ),
      key,
    );
  }
});

Deno.test("een verkeerde procesnaam of executablepad faalt", () => {
  for (const key of ["processName", "executablePath"] as const) {
    assert(
      !diagnosticsPassed(
        evaluateApplication({ ...app, [key]: "verkeerd" }, path),
      ),
      key,
    );
  }
});

Deno.test("productie mag de backend-executablenaam behouden", () => {
  assert(
    diagnosticsPassed(
      evaluateBundle(
        { ...bundle, executableName: "laufey_webview", plistDisplayName: "" },
        path,
        "laufey_webview",
      ),
    ),
  );
});

Deno.test("geen actieve instantie is niet gecontroleerd, nooit geslaagd", () => {
  const rows = evaluateApplications([], path);
  assertEquals(rows[0].status, DIAGNOSTIC_STATUS.skipped);
  assert(!diagnosticsPassed(rows));
});

Deno.test("alle instanties worden beoordeeld, ook een fout naast een goede", () => {
  assert(
    diagnosticsPassed(evaluateApplications([app, { ...app, pid: 43 }], path)),
  );
  const rows = evaluateApplications([app, {
    ...app,
    pid: 43,
    displayName: "laufey_webview",
  }], path);
  assert(!diagnosticsPassed(rows));
  assert(rows.some((row) => row.label.startsWith("PID 43:")));
});

Deno.test("parser accepteert een native rapport zonder naamvelden te verliezen", () => {
  const report = { bundles: [bundle], applications: [app] };
  assertEquals(parseSnapshot(JSON.stringify(report)), report);
});

Deno.test("parser weigert onvolledige rapporten en ongeldige PID's", () => {
  for (
    const value of [
      null,
      {},
      { bundles: [], applications: [{}] },
      { bundles: [{}], applications: [] },
      { bundles: [], applications: [{ ...app, pid: -1 }] },
      { bundles: [], applications: [{ ...app, pid: "42" }] },
    ]
  ) {
    let threw = false;
    try {
      parseSnapshot(JSON.stringify(value));
    } catch {
      threw = true;
    }
    assert(threw, JSON.stringify(value));
  }
});

Deno.test("lege native naamvelden geven afwijkingen in plaats van stilzwijgend succes", () => {
  const report = parseSnapshot(
    JSON.stringify({
      bundles: [{ ...bundle, name: "", plistDisplayName: "" }],
      applications: [],
    }),
  );
  assert(!diagnosticsPassed(evaluateBundle(report.bundles[0], path)));
});

Deno.test("ongeldige configuratie faalt en Deno-versieafwijking waarschuwt alleen", () => {
  assert(!diagnosticsPassed(configDiagnostics({})));
  assertEquals(
    versionDiagnostic(TESTED_DENO_VERSION).status,
    DIAGNOSTIC_STATUS.pass,
  );
  const warning = versionDiagnostic("andere versie");
  assertEquals(warning.status, DIAGNOSTIC_STATUS.warning);
  assert(diagnosticsPassed([warning]));
});

Deno.test("desktopconfiguratie blijft gelijk aan de centrale identiteit", async () => {
  const value = JSON.parse(
    await Deno.readTextFile(new URL("../deno.json", import.meta.url)),
  );
  assert(diagnosticsPassed(configDiagnostics(value)));
  for (const section of ["app", "output"]) {
    const changed = structuredClone(value);
    for (const key of Object.keys(changed.desktop[section])) {
      if (key === "icons") continue;
      const fixture = structuredClone(changed);
      fixture.desktop[section][key] = "verkeerd";
      assert(
        !diagnosticsPassed(configDiagnostics(fixture)),
        `${section}.${key}`,
      );
    }
  }
});
