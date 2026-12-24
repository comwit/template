"use client";
import { ImagePlus } from "lucide-react";
import type { ImageAsset } from "@/lib/image";
import { FileButton } from "./file-button";
import { useImageUpload } from "./use-image-upload";

/** 단추로 사진을 고르면 바로 올리고 결과를 넘겨준다. */
export function ImageField({
  label,
  helperText,
  disabled,
  onImage,
}: {
  label: string;
  helperText?: string;
  disabled?: boolean;
  onImage(image: ImageAsset): void;
}) {
  const { busy, upload } = useImageUpload();
  return (
    <FileButton
      label={label}
      text="사진 고르기"
      helperText={helperText}
      accept="image/png,image/jpeg,image/webp"
      disabled={disabled}
      busy={busy}
      icon={<ImagePlus aria-hidden="true" />}
      onFile={async (file) => {
        const image = await upload(file);
        if (image) onImage(image);
      }}
    />
  );
}
