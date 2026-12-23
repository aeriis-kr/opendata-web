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

import { InstallGuide } from "@/features/mcp-install";

export function InstallView() {
  return (
    <div className="w-full h-full max-w-[var(--content-max-width)] mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-xl md:text-2xl font-bold text-foreground">
          MCP 설치
        </h1>
        <p className="text-sm md:text-base text-muted-foreground">
          사용하는 AI 클라이언트를 고르고 안내에 따라 OpenData MCP를 추가하세요.
        </p>
      </div>
      <InstallGuide />
    </div>
  );
}
