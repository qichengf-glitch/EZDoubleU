import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  /** Full export includes the “that's an easy dub.” tagline */
  variant?: "mark" | "full";
};

export function BrandLogo({ className, variant = "mark" }: BrandLogoProps) {
  const isFull = variant === "full";
  const src = isFull ? "/ezdoubleu-brand-logo.png?v=2" : "/ezdoubleu-brand-mark.png?v=2";

  return (
    <div
      className={cn(
        "flex w-full items-center justify-center overflow-visible pt-2",
        className,
      )}
    >
      <img
        src={src}
        alt="EZDoubleU — that's an easy dub."
        width={isFull ? 790 : 798}
        height={isFull ? 384 : 322}
        className="h-auto w-[80%] max-w-none object-contain"
        loading="eager"
        decoding="async"
      />
    </div>
  );
}
