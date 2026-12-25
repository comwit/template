"use client";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { IconAction } from "@/services/admin/_components/commerce";

/** 배열에서 한 칸을 바꾸거나 옮긴다. */
export const replaceAt = <T,>(items: T[], index: number, change: Partial<T>) =>
  items.map((item, i) => (i === index ? { ...item, ...change } : item));
const swap = <T,>(items: T[], index: number, target: number) => {
  const moved = [...items];
  [moved[index], moved[target]] = [moved[target], moved[index]];
  return moved;
};

/** 순서를 바꾸고 지우는 단추. */
export function ItemActions<T>({
  name,
  items,
  index,
  removable = true,
  onChange,
}: {
  name: string;
  items: T[];
  index: number;
  removable?: boolean;
  onChange(items: T[]): void;
}) {
  return (
    <div className="ml-auto flex shrink-0">
      <IconAction
        icon={ArrowUp}
        label={`${name} 위로`}
        disabled={index === 0}
        onClick={() => onChange(swap(items, index, index - 1))}
      />
      <IconAction
        icon={ArrowDown}
        label={`${name} 아래로`}
        disabled={index === items.length - 1}
        onClick={() => onChange(swap(items, index, index + 1))}
      />
      {removable && (
        <IconAction
          icon={Trash2}
          label={`${name} 지우기`}
          onClick={() => onChange(items.filter((_, i) => i !== index))}
        />
      )}
    </div>
  );
}
