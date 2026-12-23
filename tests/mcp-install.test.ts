import { describe, expect, test } from "bun:test";

import {
  buildClaudeCodeCommand,
  buildCodexConfig,
  buildCursorInstallLink,
  buildGeminiCommand,
  buildJsonConfig,
  buildVsCodeInstallLink,
} from "../src/features/mcp-install/model/install";

const url = "https://mcp.ezrnd.co.kr/mcp";
const serviceKey = "aB+c/d==";

function cursorConfig(link: string) {
  const config = new URL(link).searchParams.get("config") ?? "";
  return JSON.parse(atob(config));
}

function vsCodeConfig(link: string) {
  return JSON.parse(decodeURIComponent(link.split("?")[1]));
}

describe("mcp install links", () => {
  test("cursor link carries only the url without a key", () => {
    const link = buildCursorInstallLink({ url });
    expect(link.startsWith("cursor://anysphere.cursor-deeplink/mcp/install?name=opendata&config=")).toBe(true);
    expect(cursorConfig(link)).toEqual({ url });
  });

  test("cursor link round-trips a key with base64 special characters", () => {
    expect(cursorConfig(buildCursorInstallLink({ url, serviceKey }))).toEqual({
      url,
      headers: { "x-odp-service-key": serviceKey },
    });
  });

  test("vs code link is an http server config", () => {
    expect(vsCodeConfig(buildVsCodeInstallLink({ url }))).toEqual({
      name: "opendata",
      type: "http",
      url,
    });
    expect(vsCodeConfig(buildVsCodeInstallLink({ url, serviceKey })).headers).toEqual({
      "x-odp-service-key": serviceKey,
    });
  });
});

describe("mcp install commands", () => {
  test("blank key is treated as no key", () => {
    expect(buildClaudeCodeCommand({ url, serviceKey: "  " })).toBe(
      "claude mcp add --transport http opendata https://mcp.ezrnd.co.kr/mcp"
    );
    expect(buildJsonConfig({ url, serviceKey: "" })).not.toContain("headers");
  });

  test("key is passed as a quoted header", () => {
    expect(buildClaudeCodeCommand({ url, serviceKey: ` ${serviceKey} ` })).toBe(
      'claude mcp add --transport http opendata https://mcp.ezrnd.co.kr/mcp --header "x-odp-service-key: aB+c/d=="'
    );
    expect(buildGeminiCommand({ url, serviceKey })).toContain(
      '--header "x-odp-service-key: aB+c/d=="'
    );
  });

  test("shell metacharacters in a key are escaped", () => {
    expect(buildClaudeCodeCommand({ url, serviceKey: 'a"$(x)`' })).toContain(
      '"x-odp-service-key: a\\"\\$(x)\\`"'
    );
  });

  test("codex config adds headers only with a key", () => {
    expect(buildCodexConfig({ url })).toBe(
      '[mcp_servers.opendata]\nurl = "https://mcp.ezrnd.co.kr/mcp"'
    );
    expect(buildCodexConfig({ url, serviceKey })).toContain(
      'http_headers = { "x-odp-service-key" = "aB+c/d==" }'
    );
  });
});
