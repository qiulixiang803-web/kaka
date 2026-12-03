import Link from "next/link";
export default function NotFound() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="text-5xl">🥢</div>
      <p className="font-hand text-xl">这一页还没写出来</p>
      <Link href="/" className="h-11 rounded-full bg-tomato px-6 leading-[44px] text-sm text-white">回到今日</Link>
    </div>
  );
}
