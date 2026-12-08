import Image from "next/image";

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
      className={`block shrink-0 overflow-visible ${sizeClasses[size]} ${className}`}
    >
      <Image
        src="/billchaser-mascot.webp"
        alt=""
        width={192}
        height={160}
        priority
        className="h-full w-full object-contain drop-shadow-[0_0_8px_rgba(139,92,246,0.28)]"
      />
    </span>
  );
}
