"use client";

type BrandMarkProps = {
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeClasses: Record<NonNullable<BrandMarkProps["size"]>, string> = {
  sm: "h-10 w-10 rounded-xl shadow-[0_0_24px_rgba(139,92,246,0.35)]",
  md: "h-12 w-12 rounded-[14px] shadow-lg shadow-violet-500/25",
  lg: "h-14 w-14 rounded-2xl shadow-[0_0_35px_rgba(139,32,245,0.4)]",
};

export default function BrandMark({
  size = "md",
  className = "",
}: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={`block shrink-0 bg-cover bg-center ${sizeClasses[size]} ${className}`}
      style={{ backgroundImage: "url('/billchaser-mascot.webp')" }}
    />
  );
}
