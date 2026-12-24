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
export default function Signup() {
  return sampleShop ? <SampleNotice title="회원가입" /> : <AuthForm />;
}
function AuthForm() {
  const user = useUser((s) => ({ busy: s.isLoading, actions: s.actions }));
  const [error, setError] = useState("");
  return (
    <main className="shop-auth">
      <h1 className="shop-page-title">회원가입</h1>
      <form
        className="space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          setError("");
          const data = new FormData(event.currentTarget);
          try {
            await user.actions.signUp({
              name: String(data.get("name")),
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
        <TextField label="이름" required>
          <Input name="name" autoComplete="name" required />
        </TextField>
        <TextField label="이메일" required>
          <Input name="email" type="email" autoComplete="email" required />
        </TextField>
        <TextField label="비밀번호" required>
          <Input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </TextField>
        {error && <Alert tone="destructive">{error}</Alert>}
        <Button type="submit" disabled={user.busy}>
          가입하기
        </Button>
        <Link className="ml-4" href="/login">
          로그인
        </Link>
      </form>
    </main>
  );
}
