import { PublicLayout } from "@/components/layout/PublicLayout";
import { useListCategories } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";

export default function Categories() {
  const { data: categories, isLoading } = useListCategories();

  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-primary">Shop by Category</h1>
          <p className="text-muted-foreground mt-1 text-sm">Explore our traditional collection</p>
        </div>

        {/* Mobile: horizontal scroll chips */}
        <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none mb-8 sm:hidden">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8 w-24 rounded-full shrink-0" />)
            : categories?.map((cat) => (
              <Link key={cat.id} href={`/products?category=${cat.id}`}
                className="shrink-0 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-medium hover:bg-primary hover:text-primary-foreground transition-colors">
                {cat.name}
              </Link>
            ))}
        </div>

        {/* All: grid with Meesho-style compact cards */}
        {isLoading ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <Skeleton className="h-20 w-20 rounded-full" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Compact circular cards — Meesho-style */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4 mb-10">
              {categories?.map((category) => (
                <Link
                  key={category.id}
                  href={`/products?category=${category.id}`}
                  className="flex flex-col items-center gap-2 group"
                >
                  <div className="h-20 w-20 rounded-full overflow-hidden bg-primary/10 border-2 border-transparent group-hover:border-primary transition-all shadow-sm">
                    {category.imageUrl ? (
                      <img src={category.imageUrl} alt={category.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center bg-primary/10">
                        <span className="font-serif text-2xl text-primary font-bold">{category.name.charAt(0)}</span>
                      </div>
                    )}
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-medium group-hover:text-primary transition-colors leading-tight">{category.name}</p>
                    {category.productCount !== undefined && (
                      <p className="text-[10px] text-muted-foreground">{category.productCount} items</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>

            {/* Also show full banner cards below */}
            <h2 className="font-serif text-2xl font-bold text-foreground mb-5">All Collections</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {categories?.map((category) => (
                <Link
                  key={`banner-${category.id}`}
                  href={`/products?category=${category.id}`}
                  className="group relative block overflow-hidden rounded-2xl bg-card shadow-sm hover:shadow-lg transition-all border border-border/50"
                >
                  <div className="aspect-[5/2] bg-muted overflow-hidden">
                    {category.imageUrl ? (
                      <img src={category.imageUrl} alt={category.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-primary/5">
                        <span className="font-serif text-5xl text-primary opacity-30">{category.name.charAt(0)}</span>
                      </div>
                    )}
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-transparent" />
                  <div className="absolute inset-0 flex flex-col justify-center p-5">
                    <h3 className="font-serif font-bold text-white text-xl">{category.name}</h3>
                    {category.productCount !== undefined && (
                      <span className="text-white/70 text-xs mt-1">{category.productCount} products</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </PublicLayout>
  );
}
