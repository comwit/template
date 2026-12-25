"use client";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/lib/components/ui/select";
import { Switch } from "@/lib/components/ui/switch";
import { TextField } from "@/lib/components/ui/text-field";
import {
  homeSection,
  sectionTypes,
  type SectionType,
  type StorefrontSection,
} from "@/lib/storefront";
import { AdminSection } from "@/services/admin/_components";
import {
  PhotoField,
  ProductPicker,
} from "@/services/admin/_components/content";
import { ItemActions, replaceAt } from "./item-actions";

const names: Record<SectionType, string> = {
  banners: "큰 배너",
  categories: "카테고리",
  products: "상품 진열",
  events: "이벤트",
  articles: "매거진",
  reviews: "대표 리뷰",
};
const sources: Record<StorefrontSection["source"], string> = {
  manual: "직접 고르기",
  new: "신상품 저절로",
  best: "최근 30일 많이 팔린 순",
};

/** 홈 구역의 순서, 켜고 끄기, 제목, 상품 묶음. */
export function SectionsEditor({
  sections,
  onChange,
}: {
  sections: StorefrontSection[];
  onChange(sections: StorefrontSection[]): void;
}) {
  const missing = sectionTypes.filter(
    (type) =>
      type === "products" || !sections.some((section) => section.type === type),
  );
  return (
    <AdminSection
      title="홈 구성"
      description="위에서부터 이 순서로 나옵니다. 보여 줄 내용이 없는 구역은 저절로 숨습니다."
    >
      <ol className="space-y-3">
        {sections.map((section, index) => {
          const name =
            names[section.type] + (section.title ? ` ${section.title}` : "");
          const update = (change: Partial<StorefrontSection>) =>
            onChange(replaceAt(sections, index, change));
          return (
            <li
              key={index}
              className="space-y-3 rounded-card border border-border p-4"
            >
              <div className="flex items-center gap-3">
                <Switch
                  checked={section.enabled}
                  onCheckedChange={(enabled) => update({ enabled })}
                  aria-label={`${name} 켜기`}
                />
                <b className="text-body-sm">{names[section.type]}</b>
                <ItemActions
                  name={name}
                  items={sections}
                  index={index}
                  onChange={onChange}
                />
              </div>
              {!["banners", "categories"].includes(section.type) && (
                <TextField label="제목">
                  <Input
                    value={section.title}
                    maxLength={80}
                    placeholder="비우면 기본 제목이 나옵니다"
                    onChange={(event) => update({ title: event.target.value })}
                  />
                </TextField>
              )}
              {section.type === "products" && (
                <ProductFields section={section} onChange={update} />
              )}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap gap-2">
        {missing.map((type) => (
          <Button
            key={type}
            size="sm"
            variant="outline"
            disabled={sections.length >= 20}
            onClick={() => onChange([...sections, homeSection(type)])}
          >
            {names[type]} 추가
          </Button>
        ))}
      </div>
    </AdminSection>
  );
}

function ProductFields({
  section,
  onChange,
}: {
  section: StorefrontSection;
  onChange(change: Partial<StorefrontSection>): void;
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="상품을 채우는 방법">
          <Select
            value={section.source}
            onValueChange={(source) =>
              onChange({ source: source as StorefrontSection["source"] })
            }
          >
            <SelectTrigger className="w-full" aria-label="상품을 채우는 방법">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(sources).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </TextField>
        <TextField label="보여 줄 수">
          <Input
            type="number"
            min={1}
            max={24}
            value={section.limit}
            onChange={(event) =>
              onChange({ limit: Number(event.target.value) })
            }
          />
        </TextField>
      </div>
      <PhotoField
        label="큰 사진"
        helperText="상품 옆에 크게 놓입니다. 비우면 상품만 나옵니다."
        image={section.image ?? null}
        onChange={(image) => onChange({ image: image ?? undefined })}
      />
      {section.source === "manual" && (
        <ProductPicker
          label="진열할 상품"
          limit={24}
          selected={section.productIds}
          onChange={(productIds) => onChange({ productIds })}
        />
      )}
    </>
  );
}
