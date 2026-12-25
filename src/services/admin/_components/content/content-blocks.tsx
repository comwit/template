"use client";
import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Package, Trash2, Type } from "lucide-react";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { ToolbarEditor } from "@/lib/components/ui/toolbar-editor";
import type { ContentBlock } from "@/lib/content";
import { ImageField } from "../image-field";
import { ProductPicker } from "./product-picker";

const LIMIT = 40;
const names = { text: "글", image: "사진", products: "상품 묶음" };

/** 이벤트와 매거진의 본문. 글, 사진, 상품 묶음을 위에서부터 잇는다. */
export function ContentBlocks({
  blocks,
  onChange,
}: {
  blocks: ContentBlock[];
  onChange(blocks: ContentBlock[]): void;
}) {
  // 글 상자는 자기 글을 스스로 들고 있어서, 순서를 바꿔도 같은 상자를 따라가게 번호를 붙인다.
  const [keys, setKeys] = useState(() => blocks.map((_, index) => index));

  const update = (index: number, block: ContentBlock) =>
    onChange(blocks.map((item, i) => (i === index ? block : item)));
  const swap = <T,>(items: T[], index: number, target: number) => {
    const moved = [...items];
    [moved[index], moved[target]] = [moved[target], moved[index]];
    return moved;
  };
  const move = (index: number, offset: number) => {
    setKeys(swap(keys, index, index + offset));
    onChange(swap(blocks, index, index + offset));
  };
  const remove = (index: number) => {
    setKeys(keys.filter((_, i) => i !== index));
    onChange(blocks.filter((_, i) => i !== index));
  };
  const add = (block: ContentBlock) => {
    setKeys([...keys, Math.max(-1, ...keys) + 1]);
    onChange([...blocks, block]);
  };
  const full = blocks.length >= LIMIT;

  return (
    <section aria-label="본문" className="space-y-3">
      <h3 className="text-title-md">본문</h3>
      {blocks.map((block, index) => (
        <div
          key={keys[index]}
          className="space-y-3 rounded-card border border-border p-3"
        >
          <div className="flex items-center gap-1">
            <p className="mr-auto text-label font-semibold">
              {names[block.type]}
            </p>
            <BlockButton
              label={`${index + 1}번째 칸 위로`}
              disabled={index === 0}
              onClick={() => move(index, -1)}
            >
              <ArrowUp />
            </BlockButton>
            <BlockButton
              label={`${index + 1}번째 칸 아래로`}
              disabled={index === blocks.length - 1}
              onClick={() => move(index, 1)}
            >
              <ArrowDown />
            </BlockButton>
            <BlockButton
              label={`${index + 1}번째 칸 지우기`}
              onClick={() => remove(index)}
            >
              <Trash2 />
            </BlockButton>
          </div>
          <BlockFields
            block={block}
            onChange={(value) => update(index, value)}
          />
        </div>
      ))}
      <div className="flex flex-wrap items-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={full}
          onClick={() => add({ type: "text", markdown: "" })}
        >
          <Type />글 넣기
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={full}
          onClick={() => add({ type: "products", productIds: [] })}
        >
          <Package />
          상품 묶음 넣기
        </Button>
        <div>
          <ImageField
            label="본문 사진 넣기"
            disabled={full}
            onImage={(image) => add({ type: "image", image, alt: "" })}
          />
        </div>
      </div>
    </section>
  );
}

function BlockFields({
  block,
  onChange,
}: {
  block: ContentBlock;
  onChange(block: ContentBlock): void;
}) {
  if (block.type === "text")
    return (
      <ToolbarEditor
        defaultValue={block.markdown}
        onChange={(markdown) => onChange({ ...block, markdown })}
        aria-label="본문 글"
      />
    );
  if (block.type === "products")
    return (
      <>
        <Input
          aria-label="상품 묶음 제목"
          placeholder="제목 (비워도 됩니다)"
          maxLength={80}
          value={block.title ?? ""}
          onChange={(event) =>
            onChange({ ...block, title: event.target.value })
          }
        />
        <ProductPicker
          label="묶은 상품"
          limit={24}
          selected={block.productIds}
          onChange={(productIds) => onChange({ ...block, productIds })}
        />
      </>
    );
  return (
    <div className="flex gap-3">
      <img
        src={block.image.thumb ?? block.image.url}
        width={block.image.width}
        height={block.image.height}
        alt=""
        className="h-28 w-auto max-w-44 rounded-control object-cover"
      />
      <div className="flex-1 space-y-2">
        <Input
          aria-label="사진 설명"
          placeholder="사진을 못 보는 손님에게 읽어 줄 설명"
          maxLength={160}
          value={block.alt}
          onChange={(event) => onChange({ ...block, alt: event.target.value })}
        />
        <Input
          aria-label="사진 아래 글"
          placeholder="사진 아래에 나올 글 (비워도 됩니다)"
          maxLength={160}
          value={block.caption ?? ""}
          onChange={(event) =>
            onChange({ ...block, caption: event.target.value })
          }
        />
      </div>
    </div>
  );
}

function BlockButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick(): void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      className="size-8"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
