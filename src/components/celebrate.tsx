"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/store/app";

const COLORS = ["#F2705B", "#8FBF9F", "#FFD37E", "#B9A7E0"];

/** 打卡纸屑 + 里程碑庆祝（设置里可关闭纸屑） */
export function Celebrate({ show, title, onDone }: { show: boolean; title: string; onDone: () => void }) {
  const confetti = useApp((s) => s.settings.confetti);
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onDone} className="fixed inset-0 z-50 grid place-items-center bg-black/30">
          {confetti &&
            Array.from({ length: 36 }, (_, i) => (
              <motion.span
                key={i}
                className="absolute top-1/3 left-1/2 block size-2.5 rounded-sm"
                style={{ background: COLORS[i % 4] }}
                initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                animate={{ x: (Math.random() - 0.5) * 360, y: 200 + Math.random() * 300, rotate: Math.random() * 540, opacity: 0 }}
                transition={{ duration: 1.6, ease: "easeOut" }}
              />
            ))}
          <motion.div initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20 }} className="card mx-8 p-6 text-center">
            <div className="text-5xl">🎉</div>
            <div className="mt-2 font-hand text-2xl">{title}</div>
            <div className="mt-1 text-sm text-ink2">点一下继续</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
