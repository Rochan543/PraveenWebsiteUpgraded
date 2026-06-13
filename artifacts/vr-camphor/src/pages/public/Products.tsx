import { useState, useEffect } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { useListProducts, getListProductsQueryKey, useListCategories } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Filter, X, Search as SearchIcon, SlidersHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

export default function Products() {
  const [location, setLocation] = useLocation();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  
  const searchParam = params.get("search") || "";
  const categoryParam = params.get("category");
  const sortParam = params.get("sort") || "newest";
  
  const [search, setSearch] = useState(searchParam);
  
  // Use state for query params to trigger refetches correctly
  const [queryParams, setQueryParams] = useState({
    search: searchParam,
    categoryId: categoryParam ? parseInt(categoryParam, 10) : undefined,
    sortBy: sortParam,
    limit: 20,
    page: 1
  });

  // Sync state with URL params
  useEffect(() => {
    setQueryParams(prev => ({
      ...prev,
      search: searchParam,
      categoryId: categoryParam ? parseInt(categoryParam, 10) : undefined,
      sortBy: sortParam
    }));
    setSearch(searchParam);
  }, [searchParam, categoryParam, sortParam]);

  const { data: productsData, isLoading: isLoadingProducts } = useListProducts(queryParams);

  const { data: categoriesData } = useListCategories();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrl({ search: search });
  };

  const updateUrl = (updates: Record<string, string | null>) => {
    const newParams = new URLSearchParams(searchString);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) {
        newParams.delete(key);
      } else {
        newParams.set(key, value);
      }
    });
    setLocation(`/products?${newParams.toString()}`);
  };

  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-primary md:text-4xl">Our Products</h1>
          <p className="mt-2 text-muted-foreground">Discover our auspicious collection of traditional items</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Desktop Sidebar Filter */}
          <aside className="hidden lg:block w-64 shrink-0 space-y-8">
            <div>
              <h3 className="font-serif text-lg font-bold border-b border-border pb-2 mb-4">Categories</h3>
              <ul className="space-y-2">
                <li>
                  <button 
                    onClick={() => updateUrl({ category: null })}
                    className={`text-sm hover:text-primary transition-colors ${!categoryParam ? 'font-bold text-primary' : 'text-muted-foreground'}`}
                  >
                    All Products
                  </button>
                </li>
                {categoriesData?.map(cat => (
                  <li key={cat.id}>
                    <button 
                      onClick={() => updateUrl({ category: cat.id.toString() })}
                      className={`text-sm hover:text-primary transition-colors ${categoryParam === cat.id.toString() ? 'font-bold text-primary' : 'text-muted-foreground'}`}
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1 space-y-6">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-muted/30 p-3 rounded-lg border border-border">
              {/* Mobile Filter */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm" className="lg:hidden flex items-center gap-2">
                      <Filter className="w-4 h-4" /> Filters
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left">
                    <SheetHeader>
                      <SheetTitle className="font-serif text-primary">Categories</SheetTitle>
                    </SheetHeader>
                    <div className="mt-6">
                      <ul className="space-y-4">
                        <li>
                          <button 
                            onClick={() => updateUrl({ category: null })}
                            className={`text-base hover:text-primary transition-colors ${!categoryParam ? 'font-bold text-primary' : 'text-muted-foreground'}`}
                          >
                            All Products
                          </button>
                        </li>
                        {categoriesData?.map(cat => (
                          <li key={cat.id}>
                            <button 
                              onClick={() => updateUrl({ category: cat.id.toString() })}
                              className={`text-base hover:text-primary transition-colors ${categoryParam === cat.id.toString() ? 'font-bold text-primary' : 'text-muted-foreground'}`}
                            >
                              {cat.name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </SheetContent>
                </Sheet>
                
                <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-64">
                  <Input 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search..." 
                    className="pr-8"
                  />
                  <Button type="submit" variant="ghost" size="icon" className="absolute right-0 top-0 h-full w-8 text-muted-foreground hover:text-primary">
                    <SearchIcon className="h-4 w-4" />
                  </Button>
                </form>
              </div>

              {/* Sort */}
              <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                <span className="text-sm text-muted-foreground whitespace-nowrap">Sort by:</span>
                <Select value={sortParam} onValueChange={(val) => updateUrl({ sort: val })}>
                  <SelectTrigger className="w-[140px] h-9">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest First</SelectItem>
                    <SelectItem value="price_asc">Price: Low to High</SelectItem>
                    <SelectItem value="price_desc">Price: High to Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Product Grid */}
            {isLoadingProducts ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="aspect-square w-full rounded-xl" />
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-4 w-1/3" />
                  </div>
                ))}
              </div>
            ) : productsData?.products && productsData.products.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {productsData.products.map((product) => (
                  <div key={product.id} className="group rounded-xl border border-border bg-card p-3 shadow-sm transition-all hover:shadow-md flex flex-col h-full">
                    <Link href={`/products/${product.id}`} className="flex-1 flex flex-col">
                      <div className="aspect-square overflow-hidden rounded-lg bg-muted mb-3 relative">
                        {product.images?.[0] ? (
                          <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" />
                        ) : (
                          <img src="/images/product-camphor.png" alt={product.name} className="h-full w-full object-cover" />
                        )}
                        {product.onSale && (
                          <div className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-[10px] font-bold px-2 py-1 rounded-sm uppercase tracking-wider shadow-sm">
                            Sale
                          </div>
                        )}
                      </div>
                      <div className="flex-1 flex flex-col">
                        {product.categoryName && (
                          <span className="text-[10px] font-medium uppercase text-muted-foreground mb-1">{product.categoryName}</span>
                        )}
                        <h3 className="font-medium text-sm md:text-base line-clamp-2 text-card-foreground group-hover:text-primary transition-colors flex-1">
                          {product.name}
                        </h3>
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="font-bold text-lg text-primary">₹{product.price}</span>
                          {product.discountPrice && (
                            <span className="text-xs text-muted-foreground line-through">₹{product.discountPrice}</span>
                          )}
                        </div>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center bg-muted/20 rounded-xl border border-dashed border-border">
                <SearchIcon className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
                <h3 className="text-xl font-serif font-bold text-foreground">No products found</h3>
                <p className="text-muted-foreground mt-2 max-w-md">Try adjusting your search or filter to find what you're looking for.</p>
                {(searchParam || categoryParam) && (
                  <Button variant="outline" className="mt-6" onClick={() => updateUrl({ search: null, category: null })}>
                    Clear Filters
                  </Button>
                )}
              </div>
            )}
            
            {/* Simple Pagination placeholder */}
            {productsData?.total && productsData.total > 20 && (
              <div className="flex justify-center mt-8">
                <Button variant="outline">Load More</Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}