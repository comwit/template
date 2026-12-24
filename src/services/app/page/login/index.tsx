"use client";
import { useState } from "react";
import Link from "next/link";
import { useUser } from "@/services/app/state/user";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { Alert } from "@/lib/components/ui/alert";
import { sampleShop } from "@/lib/shop-mode";
import { SampleNotice } from "@/services/app/_components/sample-notice";
export default function Login() {
  return sampleShop ? <SampleNotice title="로그인" /> : <AuthForm />;
}
function AuthForm() {
  const user = useUser((s) => ({ busy: s.isLoading, actions: s.actions }));
  const [error, setError] = useState("");
  return (
    <main className="shop-auth">
      <h1 className="shop-page-title">로그인</h1>
      <form
        className="space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          setError("");
          const data = new FormData(event.currentTarget);
          try {
            await user.actions.signIn({
              email: String(data.get("email")),
              password: String(data.get("password")),
            });
          } catch (error) {
            setError(
              error instanceof Error ? error.message : "다시 시도해주세요.",
            );
          }
        }}
      >
        <TextField label="이메일" required>
          <Input name="email" type="email" autoComplete="email" required />
        </TextField>
        <TextField label="비밀번호" required>
          <Input
            name="password"
            type="password"
            autoComplete="current-password"
            minLength={8}
            required
          />
        </TextField>
        {error && <Alert tone="destructive">{error}</Alert>}
        <Button type="submit" disabled={user.busy}>
          로그인
        </Button>
        <Link className="ml-4" href="/signup">
          회원가입
        </Link>
      </form>
    </main>
  );
}
