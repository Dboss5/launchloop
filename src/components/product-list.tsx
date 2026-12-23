import { getViewer } from "@/lib/auth";
import { teamIds, votedIds, type ProductCardData } from "@/lib/queries";
import { ProductCard } from "./product-card";

type Props = { products: (ProductCardData & { recentVotes?: number })[]; ranked?: boolean; showScore?: boolean; offset?: number };

export async function ProductList({ products, ranked, showScore, offset = 0 }: Props) {
  const viewer = await getViewer();
  const [voted, team] = await Promise.all([votedIds(viewer?.id, products.map((p) => p.id)), teamIds()]);
  return (
    <ol className="space-y-2.5">
      {products.map((p, i) => (
        <ProductCard
          key={p.id}
          product={p}
          rank={ranked ? offset + i + 1 : undefined}
          recentVotes={p.recentVotes}
          showScore={showScore}
          voted={voted.has(p.id)}
          viewerId={viewer?.id}
          fromTeam={team.has(p.ownerId)}
        />
      ))}
    </ol>
  );
}
