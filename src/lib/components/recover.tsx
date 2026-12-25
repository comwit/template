"use client";
import { Component, type ReactNode } from "react";

/**
 * 안에서 그리다 실패하면 `fallback` 을 대신 그린다. 머리글의 메뉴처럼 없어도 화면을 쓸 수 있는 곳에 둔다.
 * 화면 전체의 오류는 `app/global-error.tsx` 가 맡는다.
 */
export class Recover extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
