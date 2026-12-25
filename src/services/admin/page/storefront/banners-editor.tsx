"use client";
import { Input } from "@/lib/components/ui/input";
import { Switch } from "@/lib/components/ui/switch";
import { TextField } from "@/lib/components/ui/text-field";
import type { StorefrontDocument } from "@/lib/storefront";
import { AdminSection, ImageField } from "@/services/admin/_components";
import { ItemActions, replaceAt } from "./item-actions";

type Banners = StorefrontDocument["banners"];
/** 제목을 비우면 사진만 나온다. 글자가 들어간 사진이면 비워 둔다. */
const TEXTS = [
  ["title", "제목", 60],
  ["text", "짧은 설명", 120],
] as const;

export function BannersEditor({
  banners,
  onChange,
}: {
  banners: Banners;
  onChange(banners: Banners): void;
}) {
  return (
    <AdminSection
      title="배너"
      description="켜 둔 배너가 위에서부터 차례로 나옵니다."
    >
      {banners.map((banner, index) => {
        const name = `배너 ${index + 1}`;
        const update = (change: Partial<Banners[number]>) =>
          onChange(replaceAt(banners, index, change));
        return (
          <section
            key={banner.image.url + index}
            aria-label={name}
            className="space-y-3 rounded-card border border-border p-4"
          >
            <div className="flex items-center gap-3">
              <Switch
                checked={banner.enabled}
                onCheckedChange={(enabled) => update({ enabled })}
                aria-label={`${name} 켜기`}
              />
              <b className="text-body-sm">{name}</b>
              <ItemActions
                name={name}
                items={banners}
                index={index}
                onChange={onChange}
              />
            </div>
            <img
              src={banner.image.thumb ?? banner.image.url}
              width={banner.image.width}
              height={banner.image.height}
              alt={banner.alt}
              className="max-h-40 w-full rounded-control object-cover"
            />
            <TextField label="사진 설명" required>
              <Input
                value={banner.alt}
                maxLength={160}
                onChange={(event) => update({ alt: event.target.value })}
              />
            </TextField>
            <div className="grid gap-3 sm:grid-cols-2">
              {TEXTS.map(([key, label, maxLength]) => (
                <TextField key={key} label={label}>
                  <Input
                    value={banner[key] ?? ""}
                    maxLength={maxLength}
                    onChange={(event) => update({ [key]: event.target.value })}
                  />
                </TextField>
              ))}
            </div>
            <TextField label="바탕색" helperText="문구 자리의 바탕입니다.">
              <Input
                bare
                type="color"
                className="size-9 cursor-pointer rounded-control"
                value={banner.color ?? "#f3f3f3"}
                onChange={(event) => update({ color: event.target.value })}
              />
            </TextField>
            <TextField label="누르면 갈 주소" required>
              <Input
                value={banner.href}
                onChange={(event) => update({ href: event.target.value })}
              />
            </TextField>
          </section>
        );
      })}
      <ImageField
        label="배너 추가"
        helperText="최대 12장입니다. 사진을 올리고 설명을 적은 뒤 켜주세요."
        disabled={banners.length >= 12}
        onImage={(image) =>
          onChange([
            ...banners,
            { image, alt: "", href: "/products", enabled: false },
          ])
        }
      />
    </AdminSection>
  );
}
