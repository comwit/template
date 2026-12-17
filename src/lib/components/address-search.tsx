"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/lib/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/lib/components/ui/dialog";
import { formatPostcode, loadPostcode } from "@/lib/postcode";

type Place = { postalCode: string; address: string };
/**
 * 다음 주소 검색. 팝업은 휴대폰에서 막히기 쉬워 화면 안의 창에 넣는다.
 * 불러오지 못하면 고객이 주소를 직접 적을 수 있다.
 */
export function AddressSearch({ onSelect }: { onSelect(value: Place): void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <Search className="size-4" aria-hidden="true" />
        주소 검색
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>주소 검색</DialogTitle>
            <DialogDescription className="sr-only">
              도로명, 건물 이름, 지번으로 주소를 찾습니다.
            </DialogDescription>
          </DialogHeader>
          <PostcodeFrame
            onSelect={(value) => {
              setOpen(false);
              onSelect(value);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
/** 창이 열릴 때 검색 화면을 넣고, 닫히면 자리와 함께 사라진다. */
function PostcodeFrame({ onSelect }: { onSelect(value: Place): void }) {
  const frame = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const select = useEffectEvent(onSelect);
  useEffect(() => {
    let closed = false;
    loadPostcode().then(
      (Postcode) => {
        if (closed || !frame.current) return;
        // 같은 자리에 두 번 넣지 않도록 비우고 시작한다.
        frame.current.replaceChildren();
        new Postcode({
          width: "100%",
          height: "100%",
          oncomplete: (result) => select(formatPostcode(result)),
        }).embed(frame.current);
        setStatus("ready");
      },
      () => {
        if (!closed) setStatus("failed");
      },
    );
    return () => {
      closed = true;
    };
  }, []);
  return (
    <>
      {status === "loading" ? (
        <p role="status">주소 검색을 불러오는 중입니다.</p>
      ) : null}
      {status === "failed" ? (
        <p role="alert">
          주소 검색을 불러오지 못했습니다. 창을 닫고 주소를 직접 적어 주세요.
        </p>
      ) : null}
      <div
        ref={frame}
        hidden={status === "failed"}
        className="h-[min(28rem,65dvh)] w-full overflow-hidden rounded-control"
      />
    </>
  );
}
