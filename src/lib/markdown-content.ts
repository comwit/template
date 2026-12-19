import type { ToolbarItem } from "@/lib/components/ui/toolbar-editor";

// 강의 소개·레슨 자료·공지·질문·댓글은 모두 마크다운 문자열로 저장한다.
// 편집은 ToolbarEditor, 표시는 MarkdownViewer 가 맡는다. HTML 로 저장하거나 그리지 않는다.

/** 질문·댓글·답변처럼 짧은 글에 쓰는 도구 모음. 제목·표·이미지는 뺀다. */
export const QNA_TOOLBAR: ToolbarItem[] = [
  "bold",
  "italic",
  "strike",
  "bulletList",
  "orderedList",
  "blockquote",
  "codeBlock",
  "link",
];

/**
 * 페이지의 섹션 제목 아래에 놓이는 본문용 MarkdownViewer 클래스.
 * 본문 안의 제목이 섹션 제목보다 커지지 않도록 한 단계씩 낮춘다.
 */
export const sectionMarkdown =
  "[&_h1]:text-title-lg [&_h2]:text-title-md [&_h3]:text-title-sm";

/** 보이는 내용이 없는 마크다운인지. 빈 문단은 빈 줄이나 `&nbsp;` 로 저장된다. */
export const isBlankMarkdown = (markdown: string) =>
  !markdown.replace(/&nbsp;/g, " ").trim();
