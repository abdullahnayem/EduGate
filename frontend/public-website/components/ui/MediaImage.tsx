import Image from "next/image";
import { mediaUrl } from "@/lib/api/shared";
import type { MediaRef } from "@/lib/api/types";

interface MediaImageProps {
  media: MediaRef | null | undefined;
  alt?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  fill?: boolean;
}

/** next/image for API media (relative /media URLs are made absolute). Renders nothing if there is no media. */
export function MediaImage({ media, alt, className, sizes, priority, fill }: MediaImageProps) {
  const src = mediaUrl(media);
  if (!media || !src) return null;
  const text = alt ?? media.alt ?? "";
  if (fill || !media.width || !media.height) {
    return <Image src={src} alt={text} fill sizes={sizes ?? "100vw"} className={className} priority={priority} />;
  }
  return <Image src={src} alt={text} width={media.width} height={media.height} sizes={sizes} className={className} priority={priority} />;
}
