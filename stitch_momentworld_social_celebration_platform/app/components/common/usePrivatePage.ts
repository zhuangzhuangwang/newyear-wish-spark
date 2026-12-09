import { useEffect } from "react";

export function usePrivatePage(title: string) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${title} · MomentWorld`;
    const existingRobots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const previousRobotsContent = existingRobots?.content;
    const robots = existingRobots ?? document.createElement("meta");
    if (!existingRobots) {
      robots.name = "robots";
      document.head.appendChild(robots);
    }
    robots.content = "noindex,nofollow";

    return () => {
      document.title = previousTitle;
      if (existingRobots) robots.content = previousRobotsContent ?? "";
      else robots.remove();
    };
  }, [title]);
}
