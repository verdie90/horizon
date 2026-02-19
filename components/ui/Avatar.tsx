import { cn, getInitials } from "@/lib/utils";
import Image from "next/image";

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizes = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
  xl: "w-16 h-16 text-lg",
};

const sizesPx = { xs: 24, sm: 32, md: 40, lg: 48, xl: 64 };

export function Avatar({ src, name, size = "md", className }: AvatarProps) {
  const initials = name ? getInitials(name) : "?";
  const colorHash = name
    ? ["bg-indigo-500", "bg-purple-500", "bg-pink-500", "bg-blue-500", "bg-green-500", "bg-orange-500"][
        name.charCodeAt(0) % 6
      ]
    : "bg-[var(--muted)]";

  if (src) {
    return (
      <div className={cn("relative rounded-full overflow-hidden shrink-0", sizes[size], className)}>
        <Image src={src} alt={name || "avatar"} width={sizesPx[size]} height={sizesPx[size]} className="object-cover" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-semibold text-white shrink-0",
        colorHash,
        sizes[size],
        className
      )}
    >
      {initials}
    </div>
  );
}
