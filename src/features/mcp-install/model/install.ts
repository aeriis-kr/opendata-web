/*
 * Copyright 2025 Team Aeris
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
export const MCP_SERVER_NAME = "opendata";
export const MCP_SERVICE_KEY_HEADER = "x-odp-service-key";
export const MCP_URL =
  process.env.NEXT_PUBLIC_MCP_URL?.trim() || "https://mcp.ezrnd.co.kr/mcp";

export type McpInstallInput = {
  url: string;
  serviceKey?: string;
};

function serviceKeyHeaders(serviceKey?: string) {
  const key = serviceKey?.trim();
  return key ? { [MCP_SERVICE_KEY_HEADER]: key } : undefined;
}

function shellQuote(value: string) {
  return `"${value.replace(/[\\"$`]/g, "\\$&")}"`;
}

function toBase64(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function buildCursorInstallLink({ url, serviceKey }: McpInstallInput) {
  const headers = serviceKeyHeaders(serviceKey);
  const config = toBase64(JSON.stringify(headers ? { url, headers } : { url }));
  return `cursor://anysphere.cursor-deeplink/mcp/install?name=${MCP_SERVER_NAME}&config=${encodeURIComponent(config)}`;
}

export function buildVsCodeInstallLink({ url, serviceKey }: McpInstallInput) {
  const headers = serviceKeyHeaders(serviceKey);
  const config = {
    name: MCP_SERVER_NAME,
    type: "http",
    url,
    ...(headers ? { headers } : {}),
  };
  return `vscode:mcp/install?${encodeURIComponent(JSON.stringify(config))}`;
}

export function buildClaudeCodeCommand({ url, serviceKey }: McpInstallInput) {
  const key = serviceKey?.trim();
  const base = `claude mcp add --transport http ${MCP_SERVER_NAME} ${url}`;
  return key
    ? `${base} --header ${shellQuote(`${MCP_SERVICE_KEY_HEADER}: ${key}`)}`
    : base;
}

export function buildClaudeWebCommand({ url }: McpInstallInput) {
  return `claude mcp add --web ${MCP_SERVER_NAME} ${url}`;
}

export function buildCodexCommand({ url }: McpInstallInput) {
  return `codex mcp add ${MCP_SERVER_NAME} --url ${url}`;
}

export function buildCodexConfig({ url, serviceKey }: McpInstallInput) {
  const key = serviceKey?.trim();
  const lines = [`[mcp_servers.${MCP_SERVER_NAME}]`, `url = ${JSON.stringify(url)}`];
  if (key) {
    lines.push(
      `http_headers = { ${JSON.stringify(MCP_SERVICE_KEY_HEADER)} = ${JSON.stringify(key)} }`
    );
  }
  return lines.join("\n");
}

export function buildGeminiCommand({ url, serviceKey }: McpInstallInput) {
  const key = serviceKey?.trim();
  const base = `gemini mcp add --transport http ${MCP_SERVER_NAME} ${url}`;
  return key
    ? `${base} --header ${shellQuote(`${MCP_SERVICE_KEY_HEADER}: ${key}`)}`
    : base;
}

export function buildJsonConfig({ url, serviceKey }: McpInstallInput) {
  const headers = serviceKeyHeaders(serviceKey);
  return JSON.stringify(
    {
      mcpServers: {
        [MCP_SERVER_NAME]: headers ? { url, headers } : { url },
      },
    },
    null,
    2
  );
}
