"use client";
import Link from "next/link";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="text-5xl">🍙</div>
      <p className="font-hand text-xl">这一页好像打翻了</p>
      <p className="text-sm text-ink2">你的记录都还在，点一下重新试试</p>
      <button onClick={reset} className="h-11 rounded-full bg-tomato px-6 text-sm text-white">再试一次</button>
      <Link href="/" className="text-sm text-ink2">回到今日</Link>
    </div>
  );
}
