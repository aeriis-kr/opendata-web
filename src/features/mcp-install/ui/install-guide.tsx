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
"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import {
  MCP_SERVICE_KEY_HEADER,
  MCP_URL,
  buildClaudeCodeCommand,
  buildClaudeWebCommand,
  buildCodexCommand,
  buildCodexConfig,
  buildCursorInstallLink,
  buildGeminiCommand,
  buildJsonConfig,
  buildVsCodeInstallLink,
} from "../model/install";
import { CopyBlock } from "./copy-block";

const CLIENTS = [
  { value: "claude", label: "Claude" },
  { value: "chatgpt", label: "ChatGPT" },
  { value: "claude-code", label: "Claude Code" },
  { value: "cursor", label: "Cursor" },
  { value: "vscode", label: "VS Code" },
  { value: "codex", label: "Codex CLI" },
  { value: "gemini", label: "Gemini CLI" },
];

const STEPS_CLASS =
  "list-decimal ml-5 space-y-1 text-sm md:text-base text-muted-foreground";

export function InstallGuide() {
  const [serviceKey, setServiceKey] = useState("");
  const input = { url: MCP_URL, serviceKey };
  const hasKey = serviceKey.trim().length > 0;

  return (
    <div className="space-y-6 text-foreground">
      <Alert>
        <Info />
        <AlertTitle>Smithery로 연결해 쓰던 분께</AlertTitle>
        <AlertDescription>
          Smithery 호스팅이 종료되어 기존 연결은 동작하지 않습니다. 기존 연결을
          지우고 아래 주소로 다시 추가해 주세요.
        </AlertDescription>
      </Alert>

      <CopyBlock label="MCP 서버 주소" value={MCP_URL} />

      <div className="space-y-2">
        <Label htmlFor="mcp-service-key">
          공공데이터포털 인증키 (선택)
        </Label>
        <Input
          id="mcp-service-key"
          type="password"
          autoComplete="off"
          placeholder="디코딩(Decoding)된 인증키"
          value={serviceKey}
          onChange={(event) => setServiceKey(event.target.value)}
        />
        <p className="text-sm text-muted-foreground">
          입력한 키는 이 브라우저 안에서 아래 링크와 명령어를 만드는 데만 쓰이고
          서버로 전송되지 않습니다. 키가 없어도 API 검색과 문서 조회는 되고,
          실제 데이터 호출에는 키가 필요합니다. 키를 넣은 설치 버튼을 누르면
          브라우저 기록에 주소가 남을 수 있으니, 꺼려지면 비워 두고 설치한 뒤
          클라이언트 설정에서 <code>{MCP_SERVICE_KEY_HEADER}</code> 헤더를
          추가하세요.
        </p>
      </div>

      <Tabs defaultValue="claude" className="gap-4">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 p-1 bg-muted/50 rounded-lg">
          {CLIENTS.map((client) => (
            <TabsTrigger
              key={client.value}
              value={client.value}
              className="flex-none h-8 px-3 rounded-md data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm"
            >
              {client.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="claude" className="space-y-4">
          <ol className={STEPS_CLASS}>
            <li>Claude 웹 또는 데스크톱 앱에서 설정 → 커넥터를 엽니다.</li>
            <li>
              &quot;사용자 지정 커넥터 추가&quot;를 누르고 이름에 OpenData, 주소에
              위의 MCP 서버 주소를 붙여 넣습니다.
            </li>
            <li>
              &quot;요청 헤더&quot; 항목이 보이면 이름{" "}
              <code>{MCP_SERVICE_KEY_HEADER}</code>, 값에 인증키를 넣습니다.
            </li>
          </ol>
          <p className="text-sm text-muted-foreground">
            요청 헤더 항목은 계정에 따라 보이지 않을 수 있습니다. 그 경우 인증키가
            필요한 데이터 호출은 할 수 없습니다. 사용자 지정 커넥터는 요금제에
            따라 제한될 수 있습니다.
          </p>
          <CopyBlock
            label="Claude Code가 설치돼 있다면 (claude.ai 커넥터로 추가)"
            value={buildClaudeWebCommand(input)}
          />
        </TabsContent>

        <TabsContent value="chatgpt" className="space-y-4">
          <ol className={STEPS_CLASS}>
            <li>ChatGPT 설정의 앱·커넥터 메뉴에서 개발자 모드를 켭니다.</li>
            <li>
              사용자 지정 MCP 서버(커넥터)를 추가하고 주소에 위의 MCP 서버 주소를
              붙여 넣습니다.
            </li>
            <li>인증은 &quot;인증 없음&quot;을 고릅니다.</li>
          </ol>
          <p className="text-sm text-muted-foreground">
            ChatGPT는 요청 헤더를 직접 넣을 수 없어 인증키를 전달하지 못합니다.
            API 검색과 문서 조회만 쓸 수 있습니다. 메뉴 이름과 사용 조건은
            요금제와 버전에 따라 다를 수 있습니다.
          </p>
        </TabsContent>

        <TabsContent value="claude-code" className="space-y-4">
          <CopyBlock
            label="터미널에서 실행"
            value={buildClaudeCodeCommand(input)}
          />
          <p className="text-sm text-muted-foreground">
            추가한 뒤 Claude Code 안에서 <code>/mcp</code>로 연결 상태를 확인할
            수 있습니다.
          </p>
        </TabsContent>

        <TabsContent value="cursor" className="space-y-4">
          <Button asChild>
            <a href={buildCursorInstallLink(input)}>Cursor에 추가</a>
          </Button>
          <p className="text-sm text-muted-foreground">
            버튼을 누르면 Cursor가 열리고 설치 확인 창이 뜹니다. 창이 뜨지 않으면
            아래 내용을 <code>~/.cursor/mcp.json</code>에 넣으세요.
          </p>
          <CopyBlock label="mcp.json" value={buildJsonConfig(input)} />
        </TabsContent>

        <TabsContent value="vscode" className="space-y-4">
          <Button asChild>
            <a href={buildVsCodeInstallLink(input)}>VS Code에 추가</a>
          </Button>
          <p className="text-sm text-muted-foreground">
            버튼을 누르면 VS Code가 열리고 설치 확인 창이 뜹니다. 창이 뜨지 않으면
            명령 팔레트에서 &quot;MCP: Add Server&quot;를 실행해 HTTP를 고르고 위의
            MCP 서버 주소를 붙여 넣으세요.
          </p>
        </TabsContent>

        <TabsContent value="codex" className="space-y-4">
          <CopyBlock label="터미널에서 실행" value={buildCodexCommand(input)} />
          {hasKey ? (
            <CopyBlock
              label="인증키를 쓰려면 ~/.codex/config.toml에 추가"
              value={buildCodexConfig(input)}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              인증키를 위에 입력하면 <code>~/.codex/config.toml</code>에 넣을
              설정을 보여 줍니다. 명령어로는 헤더를 넣을 수 없습니다.
            </p>
          )}
        </TabsContent>

        <TabsContent value="gemini" className="space-y-4">
          <CopyBlock
            label="터미널에서 실행"
            value={buildGeminiCommand(input)}
          />
          <p className="text-sm text-muted-foreground">
            추가한 뒤 Gemini CLI 안에서 <code>/mcp</code>로 연결 상태를 확인할 수
            있습니다.
          </p>
        </TabsContent>
      </Tabs>
    </div>
  );
}
