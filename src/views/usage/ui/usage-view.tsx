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
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/shared/ui/button";

type Shot = { src: string; alt: string };

const STEPS: { title: string; items: React.ReactNode[]; shots: Shot[] }[] = [
  {
    title: "1. 공공데이터포털 접속·로그인",
    items: [
      <>
        <a
          href="https://www.data.go.kr"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline underline-offset-4"
        >
          공공데이터포털(data.go.kr)
        </a>
        에 접속합니다.
      </>,
      "오른쪽 위 로그인을 눌러 로그인합니다. 계정이 없으면 회원가입을 먼저 합니다.",
    ],
    shots: [
      { src: "01-portal", alt: "공공데이터포털 첫 화면" },
      { src: "02-login", alt: "공공데이터포털 로그인 화면" },
    ],
  },
  {
    title: "2. 사용할 데이터 검색",
    items: [
      "검색창에 쓰려는 데이터나 기관 이름을 입력합니다. (예: 기상청)",
      "검색 결과에서 오픈 API 탭을 고르고 원하는 데이터를 엽니다.",
    ],
    shots: [
      { src: "03-search", alt: "공공데이터포털 검색창에 기상청을 입력한 화면" },
      { src: "04-search-result", alt: "검색 결과의 오픈 API 탭" },
    ],
  },
  {
    title: "3. 활용신청",
    items: [
      "오픈API 상세 화면에서 활용신청을 누릅니다.",
      "활용목적을 고르고 내용을 적은 뒤, 이용허락범위에 동의하고 활용신청을 누릅니다.",
      "쓰려는 데이터마다 활용신청이 필요합니다. 승인 여부는 마이페이지의 활용신청 현황에서 확인합니다.",
    ],
    shots: [
      { src: "05-api-detail", alt: "오픈API 상세 화면의 활용신청 버튼" },
      { src: "06-apply-purpose", alt: "활용목적 입력 화면" },
      { src: "07-apply-submit", alt: "이용허락범위 동의와 활용신청 버튼" },
      { src: "08-apply-status", alt: "마이페이지의 활용신청 현황" },
    ],
  },
  {
    title: "4. 발급된 인증키 확인",
    items: [
      "마이페이지 → 데이터 활용 → Open API → 인증키 발급현황으로 이동합니다.",
      "표의 인증키 값을 복사합니다. Encoding과 Decoding 두 가지가 보이면 Decoding 키를 씁니다.",
      "인증키는 비밀번호처럼 다뤄 주세요. 화면 캡처나 문서에 그대로 남기지 않습니다.",
    ],
    shots: [
      { src: "09-key-menu", alt: "마이페이지의 인증키 발급현황 메뉴" },
      { src: "10-key-list", alt: "인증키 발급현황 화면 (인증키는 가림)" },
    ],
  },
];

const EXAMPLES = [
  "OpenData MCP의 기능을 설명해줘",
  "범죄 발생 통계 서비스를 만들고 싶은데 활용할 수 있는 데이터가 있는지 검색해줘",
  "기상청 단기예보 API로 내일 서울 날씨를 조회해줘",
];

const TOOLS = [
  { name: "search_api", description: "키워드로 공공데이터포털 API를 검색합니다." },
  { name: "get_std_docs", description: "검색한 API의 표준 문서를 가져옵니다." },
  {
    name: "fetch_data",
    description: "문서를 바탕으로 API를 호출해 실제 데이터를 가져옵니다. 인증키가 필요합니다.",
  },
];

const HEADING_CLASS = "text-base md:text-lg font-semibold text-foreground";
const LIST_CLASS =
  "ml-5 space-y-1 text-sm md:text-base text-muted-foreground";

export function UsageView() {
  return (
    <div className="w-full h-full max-w-[var(--content-max-width)] mx-auto space-y-10">
      <div className="space-y-2">
        <h1 className="text-xl md:text-2xl font-bold text-foreground">
          사용 방법
        </h1>
        <p className="text-sm md:text-base text-muted-foreground">
          공공데이터포털에서 인증키를 발급받고, 사용하는 AI 클라이언트에 OpenData
          MCP를 추가하면 됩니다.
        </p>
      </div>

      {STEPS.map((step) => (
        <section key={step.title} className="space-y-4">
          <h2 className={HEADING_CLASS}>{step.title}</h2>
          <ol className={`list-decimal ${LIST_CLASS}`}>
            {step.items.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ol>
          <div className="grid gap-4 md:grid-cols-2">
            {step.shots.map((shot) => (
              <Image
                key={shot.src}
                src={`/img/usage/${shot.src}.webp`}
                alt={shot.alt}
                width={1400}
                height={852}
                className="w-full h-auto"
              />
            ))}
          </div>
        </section>
      ))}

      <section className="space-y-4">
        <h2 className={HEADING_CLASS}>5. MCP 설치</h2>
        <p className="text-sm md:text-base text-muted-foreground">
          설치 페이지에서 사용하는 클라이언트를 고르고, 발급받은 인증키를 넣어
          추가합니다.
        </p>
        <Button asChild>
          <Link href="/install">MCP 설치 페이지로 이동</Link>
        </Button>
      </section>

      <section className="space-y-4">
        <h2 className={HEADING_CLASS}>6. 사용 예시</h2>
        <p className="text-sm md:text-base text-muted-foreground">
          연결한 뒤 평소처럼 질문하면 됩니다.
        </p>
        <ul className={`list-disc ${LIST_CLASS}`}>
          {EXAMPLES.map((example) => (
            <li key={example}>{example}</li>
          ))}
        </ul>
        <p className="text-sm md:text-base text-muted-foreground">
          AI는 아래 도구를 차례로 사용해 답합니다.
        </p>
        <ul className={`list-disc ${LIST_CLASS}`}>
          {TOOLS.map((tool) => (
            <li key={tool.name}>
              <code className="text-foreground">{tool.name}</code>:{" "}
              {tool.description}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
