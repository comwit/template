"use client";
import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { Textarea } from "@/lib/components/ui/textarea";
import { TextField } from "@/lib/components/ui/text-field";
import type { ProductDetail, ProductInput } from "@/lib/commerce";
import { ImageField } from "@/services/admin/_components";

type Table = ProductDetail["table"];
const tableToText = ({ columns, rows }: Table) =>
  [columns, ...rows]
    .filter((row) => row.length)
    .map((row) => row.join("\t"))
    .join("\n");
/** 엑셀에서 붙여 넣은 탭이 있으면 탭으로, 없으면 쉼표로 나눈다(1,000 같은 숫자를 지킨다). */
const textToTable = (text: string): Pick<Table, "columns" | "rows"> => {
  const separator = text.includes("\t") ? "\t" : ",";
  const [columns = [], ...rows] = text
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => line.split(separator).map((cell) => cell.trim()));
  return { columns, rows };
};
const replace = <T,>(items: T[], index: number, patch: Partial<T>) =>
  items.map((item, i) => (i === index ? { ...item, ...patch } : item));
const without = <T,>(items: T[], index: number) =>
  items.filter((_, i) => i !== index);
function swap<T>(items: T[], index: number, other: number) {
  const next = [...items];
  [next[index], next[other]] = [next[other], next[index]];
  return next;
}

/** 상세페이지 본문: 큰 사진과 글, 옵션별 사진, 상품 정보, 표, 안내. 비운 칸은 화면에 나오지 않는다. */
export function DetailEditor({
  draft,
  onChange,
}: {
  draft: ProductInput;
  onChange(draft: ProductInput): void;
}) {
  const { scenes, swatches, facts, table, notice } = draft.detail;
  const [tableText, setTableText] = useState(() => tableToText(table));
  const update = (patch: Partial<ProductDetail>) =>
    onChange({ ...draft, detail: { ...draft.detail, ...patch } });
  const optionValues = [
    ...new Set(
      draft.skus.flatMap((sku) => sku.options.map((option) => option.value)),
    ),
  ].filter((value) => value && !swatches.some((s) => s.value === value));

  return (
    <div className="space-y-8">
      <Group title="큰 사진과 글">
        {scenes.map((scene, index) => (
          <div key={scene.image.url + index} className="flex gap-4">
            <img
              src={scene.image.thumb ?? scene.image.url}
              width={scene.image.width}
              height={scene.image.height}
              alt=""
              className="h-28 w-auto rounded-control"
            />
            <div className="flex-1 space-y-2">
              <Input
                aria-label={`사진 ${index + 1} 제목`}
                placeholder="제목"
                maxLength={60}
                value={scene.title}
                onChange={(event) =>
                  update({
                    scenes: replace(scenes, index, {
                      title: event.target.value,
                    }),
                  })
                }
              />
              <Textarea
                aria-label={`사진 ${index + 1} 글`}
                placeholder="한두 문장"
                rows={2}
                maxLength={300}
                value={scene.text}
                onChange={(event) =>
                  update({
                    scenes: replace(scenes, index, {
                      text: event.target.value,
                    }),
                  })
                }
              />
            </div>
            <div className="flex flex-col">
              <IconButton
                label={`사진 ${index + 1} 위로`}
                disabled={index === 0}
                onClick={() =>
                  update({ scenes: swap(scenes, index, index - 1) })
                }
              >
                <ArrowUp />
              </IconButton>
              <IconButton
                label={`사진 ${index + 1} 아래로`}
                disabled={index === scenes.length - 1}
                onClick={() =>
                  update({ scenes: swap(scenes, index, index + 1) })
                }
              >
                <ArrowDown />
              </IconButton>
              <IconButton
                label={`사진 ${index + 1} 제거`}
                onClick={() => update({ scenes: without(scenes, index) })}
              >
                <Trash2 />
              </IconButton>
            </div>
          </div>
        ))}
        <ImageField
          label="사진 추가"
          helperText="위에서부터 순서대로 나옵니다. 최대 12장입니다."
          disabled={scenes.length >= 12}
          onImage={(image) =>
            update({ scenes: [...scenes, { image, title: "", text: "" }] })
          }
        />
      </Group>

      <Group title="옵션별 색과 사진">
        {swatches.map((swatch, index) => (
          <div key={swatch.value} className="flex flex-wrap items-center gap-2">
            <Input
              bare
              type="color"
              aria-label={`${swatch.value} 색`}
              className="size-9 cursor-pointer rounded-control"
              value={swatch.color ?? "#ffffff"}
              onChange={(event) =>
                update({
                  swatches: replace(swatches, index, {
                    color: event.target.value,
                  }),
                })
              }
            />
            <span className="min-w-20 text-body">{swatch.value}</span>
            {draft.images.map((image, photo) => (
              <Button
                key={image.url}
                type="button"
                variant="plain"
                size="none"
                aria-label={`${swatch.value}에 상품 이미지 ${photo + 1} 연결`}
                aria-pressed={swatch.image === image.url}
                className="rounded-control border-2 border-transparent opacity-50 aria-pressed:border-primary aria-pressed:opacity-100"
                onClick={() =>
                  update({
                    swatches: replace(swatches, index, {
                      image:
                        swatch.image === image.url ? undefined : image.url,
                    }),
                  })
                }
              >
                <img
                  src={image.thumb ?? image.url}
                  alt=""
                  className="size-10 rounded-control object-cover"
                />
              </Button>
            ))}
            <IconButton
              label={`${swatch.value} 제거`}
              onClick={() => update({ swatches: without(swatches, index) })}
            >
              <Trash2 />
            </IconButton>
          </div>
        ))}
        {optionValues.length > 0 && swatches.length < 20 ? (
          <div className="flex flex-wrap gap-2">
            {optionValues.map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => update({ swatches: [...swatches, { value }] })}
              >
                {value} 추가
              </Button>
            ))}
          </div>
        ) : null}
        <p className="text-body-sm text-muted-foreground">
          SKU 옵션 값을 고르면 그 옵션을 선택했을 때 연결한 사진이 나옵니다.
        </p>
      </Group>

      <Group title="상품 정보">
        {facts.map((fact, index) => (
          <div key={index} className="grid grid-cols-[1fr_2fr_auto] gap-3">
            <Input
              aria-label={`정보 ${index + 1} 이름`}
              placeholder="소재"
              maxLength={30}
              value={fact.name}
              onChange={(event) =>
                update({
                  facts: replace(facts, index, { name: event.target.value }),
                })
              }
              required
            />
            <Input
              aria-label={`정보 ${index + 1} 내용`}
              placeholder="면 100%"
              maxLength={200}
              value={fact.value}
              onChange={(event) =>
                update({
                  facts: replace(facts, index, { value: event.target.value }),
                })
              }
              required
            />
            <IconButton
              label={`정보 ${index + 1} 제거`}
              onClick={() => update({ facts: without(facts, index) })}
            >
              <Trash2 />
            </IconButton>
          </div>
        ))}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={facts.length >= 20}
          onClick={() => update({ facts: [...facts, { name: "", value: "" }] })}
        >
          정보 추가
        </Button>
      </Group>

      <Group title="표">
        <TextField label="표 제목">
          <Input
            placeholder="크기"
            maxLength={40}
            value={table.title}
            onChange={(event) =>
              update({ table: { ...table, title: event.target.value } })
            }
          />
        </TextField>
        <TextField
          label="표 내용"
          helperText="첫 줄은 항목 이름, 다음 줄부터 값입니다. 엑셀에서 복사해 붙여 넣거나 쉼표로 나눠 적으세요."
        >
          <Textarea
            rows={5}
            placeholder={"구분, 가로, 세로\n작은 것, 20cm, 30cm"}
            value={tableText}
            onChange={(event) => {
              setTableText(event.target.value);
              update({ table: { ...table, ...textToTable(event.target.value) } });
            }}
          />
        </TextField>
      </Group>

      <TextField label="맨 아래 안내" helperText="비우면 나오지 않습니다.">
        <Input
          value={notice}
          maxLength={300}
          onChange={(event) => update({ notice: event.target.value })}
        />
      </TextField>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-title-md">{title}</h3>
      {children}
    </section>
  );
}

function IconButton({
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
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
