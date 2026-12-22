import { hue } from "@/lib/db";
export default function Cover({ id, title, has }: { id: string; title: string; has: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return has ? <img className="cover" src={`/api/cover/${id}`} alt={`Cover of ${title}`} style={{ objectFit: "cover", width: "100%", padding: 0 }} />
    : <div className="cover" style={{ background: `hsl(${hue(title)} 30% 28%)` }}>{title}</div>;
}
