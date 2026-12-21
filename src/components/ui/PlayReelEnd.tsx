import { Check } from "lucide-react";

export function PlayReelEnd({ detail }: { detail: string }) {
  return (
    <div
      data-testid="play-reel-end"
      role="status"
      aria-label="End of Play cards"
      className="flex h-[136px] w-full shrink-0 snap-end snap-always items-start justify-center px-5 pb-4 pt-3"
    >
      <div className="flex w-full max-w-[360px] items-center gap-3 border-t border-white/10 pt-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-[#c4b5fd]">
          <Check size={17} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <div>
          <p className="m-0 text-[14px] font-extrabold leading-5 text-white">
            You’re all caught up
          </p>
          <p className="m-0 mt-0.5 text-[12px] font-medium leading-4 text-white/45">
            {detail}
          </p>
        </div>
      </div>
    </div>
  );
}
