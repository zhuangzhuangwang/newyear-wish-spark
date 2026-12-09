import { useEffect } from "react";

export function usePrivatePage(title: string) {
  useEffect(() => {
    document.title = `${title} · MomentWorld`;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    meta.content = "noindex,nofollow";
  }, [title]);
}
