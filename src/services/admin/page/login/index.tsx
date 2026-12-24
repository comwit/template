"use client";
import { sampleCourse } from "@/lib/course-mode";
import { ConnectGuide } from "./connect-guide";
import { LoginContent } from "./login-content";
export default function AdminLogin() {
  return sampleCourse ? <ConnectGuide /> : <LoginContent />;
}
