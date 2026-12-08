"use client";

type BrandMarkProps = {
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeClasses: Record<NonNullable<BrandMarkProps["size"]>, string> = {
  sm: "h-10 w-10",
  md: "h-12 w-12",
  lg: "h-14 w-14",
};

export default function BrandMark({
  size = "md",
  className = "",
}: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={`block shrink-0 bg-white bg-contain bg-center bg-no-repeat ${sizeClasses[size]} ${className}`}
      style={{ backgroundImage: "url('/billchaser-mascot.webp')" }}
    />
  );
}
