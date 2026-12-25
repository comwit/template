"use client";
import { Trash2 } from "lucide-react";
import { Button } from "@/lib/components/ui/button";
import type { ImageAsset } from "@/lib/image";
import { ImageField } from "../image-field";

/** 사진 한 장. 올린 사진을 보여 주고 바꾸거나 지운다. */
export function PhotoField({
  label,
  helperText,
  image,
  onChange,
}: {
  label: string;
  helperText?: string;
  image: ImageAsset | null;
  /** 지우면 null. */
  onChange(image: ImageAsset | null): void;
}) {
  return (
    <div className="flex items-start gap-4">
      {image && (
        <img
          src={image.thumb ?? image.url}
          width={image.width}
          height={image.height}
          alt=""
          className="h-24 w-auto max-w-40 rounded-control object-cover"
        />
      )}
      <div className="min-w-0 flex-1">
        <ImageField label={label} helperText={helperText} onImage={onChange} />
      </div>
      {image && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`${label} 지우기`}
          onClick={() => onChange(null)}
        >
          <Trash2 />
        </Button>
      )}
    </div>
  );
}
