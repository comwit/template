"use client";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import type { ImageAsset } from "@/lib/image";
import { useImageUpload } from "./use-image-upload";

/** 파일을 고르면 바로 올리고 결과를 넘겨준다. */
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
    <TextField label={label} helperText={busy ? "업로드 중…" : helperText}>
      <Input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        disabled={disabled || busy}
        onChange={async (event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          const image = file ? await upload(file) : null;
          input.value = "";
          if (image) onImage(image);
        }}
      />
    </TextField>
  );
}
