"use client";

type BrandMarkProps = {
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeClasses: Record<NonNullable<BrandMarkProps["size"]>, string> = {
  sm: "h-10 w-10 rounded-xl",
  md: "h-12 w-12 rounded-[14px]",
  lg: "h-14 w-14 rounded-2xl",
};

export default function BrandMark({
  size = "md",
  className = "",
}: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={`block shrink-0 overflow-hidden border border-white/90 bg-white bg-cover bg-center bg-no-repeat shadow-[0_0_22px_rgba(139,92,246,0.22)] ${sizeClasses[size]} ${className}`}
      style={{ backgroundImage: "url('/billchaser-mascot.webp')" }}
    />
  );
}
