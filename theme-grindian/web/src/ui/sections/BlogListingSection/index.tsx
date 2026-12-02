import { Suspense } from "react";

import sectionProps from "@/lib/sectionProps";

import BlogListingClient from "./client-lazy";
import { LISTING_HEADING, POSTS_PER_PAGE } from "./constants";
import PostCard from "./post-card";
import { BlogListingSectionProps } from "./types";

const ListingHeading = () => (
  <h2 className="font-heading text-36 leading-[1.08] font-normal tracking-tight text-foreground md:text-45">
    {LISTING_HEADING}
  </h2>
);

const BlogListingFallback = ({ posts }: { posts: BlogListingSectionProps["posts"] }) => {
  if (!posts || posts.length === 0) return null;

  return (
    <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <PostCard key={post._id} post={post} />
      ))}
    </div>
  );
};

const BlogListingSection = ({
  posts = [],
  total = 0,
  perPage,
  // Pulled out so `...props` (spread onto the DOM <section>) doesn't leak it as an invalid attribute.
  postsPerPage: _postsPerPage,
  ...props
}: BlogListingSectionProps) => (
  <section className="section pt-8 pb-8 md:pt-16 md:pb-12" {...sectionProps(props)}>
    <div data-reveal="">
      <ListingHeading />
    </div>
    <div data-reveal="" data-reveal-delay="pair">
      <Suspense fallback={<BlogListingFallback posts={posts} />}>
        <BlogListingClient
          posts={posts}
          total={total}
          perPage={perPage ?? POSTS_PER_PAGE}
        />
      </Suspense>
    </div>
  </section>
);

export default BlogListingSection;
