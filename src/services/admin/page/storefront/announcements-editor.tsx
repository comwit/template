"use client";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { Switch } from "@/lib/components/ui/switch";
import { TextField } from "@/lib/components/ui/text-field";
import type { StorefrontDocument } from "@/lib/storefront";
import { AdminSection } from "@/services/admin/_components";
import { PeriodField } from "@/services/admin/_components/content";
import { ItemActions, replaceAt } from "./item-actions";

type Items = StorefrontDocument["announcements"];

/** 모든 화면 맨 위에 나오는 한 줄. */
export function AnnouncementsEditor({
  items,
  onChange,
}: {
  items: Items;
  onChange(items: Items): void;
}) {
  return (
    <AdminSection
      title="띠 안내"
      description="맨 위 한 줄입니다. 여러 개면 차례로 바뀌고, 없으면 자리도 사라집니다."
      action={
        <Button
          size="sm"
          variant="outline"
          disabled={items.length >= 5}
          onClick={() =>
            onChange([
              ...items,
              {
                text: "",
                href: "",
                startsAt: null,
                endsAt: null,
                enabled: true,
              },
            ])
          }
        >
          띠 추가
        </Button>
      }
    >
      {items.map((item, index) => {
        const name = `띠 ${index + 1}`;
        const update = (change: Partial<Items[number]>) =>
          onChange(replaceAt(items, index, change));
        return (
          <section
            key={index}
            aria-label={name}
            className="space-y-3 rounded-card border border-border p-4"
          >
            <div className="flex items-center gap-3">
              <Switch
                checked={item.enabled}
                onCheckedChange={(enabled) => update({ enabled })}
                aria-label={`${name} 켜기`}
              />
              <b className="text-body-sm">{name}</b>
              <ItemActions
                name={name}
                items={items}
                index={index}
                onChange={onChange}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="문구" required>
                <Input
                  value={item.text}
                  maxLength={80}
                  onChange={(event) => update({ text: event.target.value })}
                />
              </TextField>
              <TextField
                label="누르면 갈 주소"
                helperText="/events 처럼 이 쇼핑몰 안의 주소. 비워도 됩니다."
              >
                <Input
                  value={item.href}
                  onChange={(event) => update({ href: event.target.value })}
                />
              </TextField>
            </div>
            <PeriodField
              startsAt={item.startsAt}
              endsAt={item.endsAt}
              onChange={update}
            />
          </section>
        );
      })}
    </AdminSection>
  );
}
