/** The profile picture in a circle, or an empty grey circle when there is none. */
export function Avatar({ src, size, className = "" }: { src: string | null; size: number; className?: string }) {
  const style = { width: size, height: size };
  if (!src) return <span aria-hidden className={`inline-block shrink-0 rounded-full border border-gray-200 bg-gray-100 ${className}`} style={style} />;
  // A data URL from the profile: next/image adds nothing here.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={size} height={size} className={`shrink-0 rounded-full object-cover ${className}`} style={style} />;
}
