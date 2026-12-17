import { MusicApp } from "@/components/MusicApp";
import { getHomeFeed } from "@/lib/homeData";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialHomeData = await getHomeFeed("All", 20).catch(() => undefined);
  return <MusicApp initialHomeData={initialHomeData} />;
}
