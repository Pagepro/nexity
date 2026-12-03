import { PostDetailQueryResult } from "@/types/sanity.types";
import PostCard from "@/ui/sections/BlogListingSection/post-card";

type OtherArticle = NonNullable<NonNullable<PostDetailQueryResult>["otherPosts"]>[number];

interface OtherArticlesProps {
  items: OtherArticle[];
}

export const OtherArticles = ({ items }: OtherArticlesProps) => {
  if (!items.length) return null;

  return (
    <section className="section py-12 md:py-24">
      <div className="flex flex-col items-center gap-12">
        <h2
          data-reveal=""
          className="max-w-xl text-center font-heading text-36 leading-[1.08] font-normal tracking-tight text-balance text-foreground md:text-45"
        >
          Other articles
        </h2>

        <div className="grid w-full gap-8 md:grid-cols-3">
          {items.map((post, index) => (
            <div
              key={post._id}
              data-reveal="card"
              data-reveal-delay={index > 0 ? String(Math.min(index, 4)) : undefined}
              className="h-full"
            >
              <PostCard post={post} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
