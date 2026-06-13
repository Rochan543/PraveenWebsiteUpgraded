import { db, usersTable, categoriesTable, productsTable, promoCodesTable, carouselImagesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

async function seed() {
  console.log("Seeding database...");

  // Admin user
  const [existingAdmin] = await db.select().from(usersTable).where(eq(usersTable.email, "admin@vrcamphor.com"));
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash("admin@1234", 10);
    await db.insert(usersTable).values({
      name: "Admin",
      email: "admin@vrcamphor.com",
      passwordHash,
      role: "admin",
      phone: "9999999999",
    });
    console.log("Created admin: admin@vrcamphor.com / admin@1234");
  } else {
    console.log("Admin already exists");
  }

  // Demo user
  const [existingUser] = await db.select().from(usersTable).where(eq(usersTable.email, "demo@vrcamphor.com"));
  if (!existingUser) {
    const passwordHash = await bcrypt.hash("demo@1234", 10);
    await db.insert(usersTable).values({
      name: "Demo User",
      email: "demo@vrcamphor.com",
      passwordHash,
      role: "user",
      phone: "9876543210",
    });
    console.log("Created demo user: demo@vrcamphor.com / demo@1234");
  }

  // Demo delivery partner
  const [existingDP] = await db.select().from(usersTable).where(eq(usersTable.email, "delivery@vrcamphor.com"));
  if (!existingDP) {
    const passwordHash = await bcrypt.hash("delivery@1234", 10);
    await db.insert(usersTable).values({
      name: "Ramu Delivery",
      email: "delivery@vrcamphor.com",
      passwordHash,
      role: "delivery_partner",
      phone: "9123456780",
    });
    console.log("Created delivery partner: delivery@vrcamphor.com / delivery@1234");
  }

  // Categories
  const categoryData = [
    { name: "Camphor Garlands", slug: "camphor-garlands", description: "Traditional camphor garlands for weddings and pooja", imageUrl: null },
    { name: "Flower Garlands", slug: "flower-garlands", description: "Fresh and artificial flower garlands", imageUrl: null },
    { name: "Wedding Ornaments", slug: "wedding-ornaments", description: "Complete wedding ornament sets", imageUrl: null },
    { name: "Pooja Accessories", slug: "pooja-accessories", description: "Accessories for daily pooja and festivals", imageUrl: null },
    { name: "Gift Sets", slug: "gift-sets", description: "Curated gift sets for weddings and festivals", imageUrl: null },
  ];

  for (const cat of categoryData) {
    const [existing] = await db.select().from(categoriesTable).where(eq(categoriesTable.slug, cat.slug));
    if (!existing) {
      await db.insert(categoriesTable).values(cat);
      console.log(`Created category: ${cat.name}`);
    }
  }

  // Get category IDs
  const cats = await db.select().from(categoriesTable);
  const catMap = new Map(cats.map(c => [c.slug, c.id]));

  // Products
  const productData = [
    {
      name: "Pure Camphor Bridal Garland",
      description: "Handcrafted traditional camphor garland for the bride, crafted with pure camphor tablets and adorned with jasmine flowers. Perfect for South Indian weddings.",
      categoryId: catMap.get("camphor-garlands")!,
      price: "850",
      discountPrice: "699",
      stock: 50,
      images: [],
      showInShowcase: true,
      showInUserPanel: true,
      showInWholesale: true,
      onSale: true,
      discountPercent: "18",
      rating: "4.8",
    },
    {
      name: "Camphor & Rose Petal Garland",
      description: "Beautiful combination of camphor with fresh rose petals. A divine fragrance that fills the air with purity. Available in multiple colors.",
      categoryId: catMap.get("camphor-garlands")!,
      price: "650",
      discountPrice: "549",
      stock: 75,
      images: [],
      showInShowcase: true,
      showInUserPanel: true,
      showInWholesale: true,
      onSale: true,
      discountPercent: "15",
      rating: "4.6",
    },
    {
      name: "Double Jasmine Wedding Garland",
      description: "Premium double-strand jasmine garland for wedding ceremonies. Each garland is hand-strung with fresh jasmine from local farms.",
      categoryId: catMap.get("flower-garlands")!,
      price: "1200",
      stock: 30,
      images: [],
      showInShowcase: true,
      showInUserPanel: true,
      showInWholesale: false,
      onSale: false,
      rating: "4.9",
    },
    {
      name: "Complete Bridal Ornament Set",
      description: "Complete set of traditional South Indian bridal ornaments including maang tikka, nose ring, earrings, necklace, bangles, and anklets made with gold-plated brass.",
      categoryId: catMap.get("wedding-ornaments")!,
      price: "4500",
      discountPrice: "3799",
      stock: 20,
      images: [],
      showInShowcase: true,
      showInUserPanel: true,
      showInWholesale: true,
      onSale: true,
      discountPercent: "16",
      rating: "4.7",
    },
    {
      name: "Pooja Thali Set",
      description: "Beautifully decorated pooja thali with camphor, kumkum, turmeric, and decorative items. Perfect for all auspicious occasions.",
      categoryId: catMap.get("pooja-accessories")!,
      price: "399",
      stock: 100,
      images: [],
      showInShowcase: true,
      showInUserPanel: true,
      showInWholesale: false,
      onSale: false,
      rating: "4.5",
    },
    {
      name: "Wedding Gift Hamper - Premium",
      description: "Premium wedding gift hamper containing camphor garlands, flower bouquet, decorated camphor box, and traditional sweets box. Beautifully packaged.",
      categoryId: catMap.get("gift-sets")!,
      price: "2500",
      discountPrice: "1999",
      stock: 15,
      images: [],
      showInShowcase: true,
      showInUserPanel: true,
      showInWholesale: true,
      onSale: true,
      discountPercent: "20",
      rating: "4.8",
    },
    {
      name: "Marigold Entrance Garland (Per Meter)",
      description: "Bright orange marigold garlands for entrance decoration. Available per meter. Minimum order 5 meters. Popular for wedding halls and mandaps.",
      categoryId: catMap.get("flower-garlands")!,
      price: "150",
      stock: 200,
      images: [],
      showInShowcase: false,
      showInUserPanel: true,
      showInWholesale: true,
      onSale: false,
      rating: "4.4",
    },
    {
      name: "Camphor Tablet Box (100 tablets)",
      description: "Pure camphor tablets packed in a traditional wooden box. Used for aarti, purification and fragrance. 100% pure camphor sourced from Borneo.",
      categoryId: catMap.get("pooja-accessories")!,
      price: "299",
      discountPrice: "249",
      stock: 150,
      images: [],
      showInShowcase: false,
      showInUserPanel: true,
      showInWholesale: true,
      onSale: true,
      discountPercent: "17",
      rating: "4.6",
    },
  ];

  for (const prod of productData) {
    const [existing] = await db.select().from(productsTable).where(eq(productsTable.name, prod.name));
    if (!existing) {
      await db.insert(productsTable).values({
        ...prod,
        discountPrice: (prod as any).discountPrice ?? null,
        discountPercent: (prod as any).discountPercent ?? null,
        rating: (prod as any).rating ?? null,
      });
      console.log(`Created product: ${prod.name}`);
    }
  }

  // ── Promo codes ────────────────────────────────────────────────────────────
  const promoCodes = [
    {
      code: "WELCOME10",
      description: "10% off on your first order",
      discountType: "percentage" as const,
      discountValue: "10",
      minOrderValue: "200",
      usageLimit: null,
      expiryDate: null,
      applicableCategories: [] as number[],
      applicableProducts: [] as number[],
      isActive: true,
    },
    {
      code: "FLAT50",
      description: "Flat ₹50 off on orders above ₹500",
      discountType: "fixed" as const,
      discountValue: "50",
      minOrderValue: "500",
      usageLimit: 200,
      expiryDate: null,
      applicableCategories: [] as number[],
      applicableProducts: [] as number[],
      isActive: true,
    },
    {
      code: "VRC20",
      description: "20% off for wholesale buyers",
      discountType: "percentage" as const,
      discountValue: "20",
      minOrderValue: "1000",
      usageLimit: null,
      expiryDate: null,
      applicableCategories: [] as number[],
      applicableProducts: [] as number[],
      isActive: true,
    },
  ];

  for (const promo of promoCodes) {
    const [existing] = await db.select().from(promoCodesTable).where(eq(promoCodesTable.code, promo.code));
    if (!existing) {
      await db.insert(promoCodesTable).values(promo);
      console.log(`Created promo code: ${promo.code}`);
    }
  }

  // ── Carousel images ─────────────────────────────────────────────────────────
  const carousels = [
    { panel: "public", title: "VR Camphor Garlands", subtitle: "Pure & Fragrant", imageUrl: "https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=1200", sortOrder: 1, isActive: true },
    { panel: "public", title: "Wedding Decorations", subtitle: "Traditional & Elegant", imageUrl: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=1200", sortOrder: 2, isActive: true },
    { panel: "user", title: "Shop Our Collection", subtitle: "Fresh garlands daily", imageUrl: "https://images.unsplash.com/photo-1578897367676-8cf42a8ce78e?w=1200", sortOrder: 1, isActive: true },
    { panel: "user", title: "Use Code WELCOME10", subtitle: "10% off your first order", imageUrl: "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=1200", sortOrder: 2, isActive: true },
    { panel: "wholesale", title: "Wholesale Orders Welcome", subtitle: "Min order ₹1000 · Bulk discounts available", imageUrl: "https://images.unsplash.com/photo-1490750967868-88df5691cc43?w=1200", sortOrder: 1, isActive: true },
    { panel: "wholesale", title: "Use Code VRC20", subtitle: "20% off for wholesale buyers", imageUrl: "https://images.unsplash.com/photo-1464349095431-e9a21285b19f?w=1200", sortOrder: 2, isActive: true },
    { panel: "festival", title: "Navratri Special Collection", subtitle: "Marigold & Rose garlands", imageUrl: "https://images.unsplash.com/photo-1512389142860-9c449e58a543?w=1200", sortOrder: 1, isActive: true },
    { panel: "festival", title: "Diwali Rangoli Decorations", subtitle: "Light up your home", imageUrl: "https://images.unsplash.com/photo-1604423047088-b2da1e6d77e5?w=1200", sortOrder: 2, isActive: true },
    { panel: "flash_sale", title: "Flash Sale — Up to 40% Off", subtitle: "Limited time offer · Today only", imageUrl: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1200", sortOrder: 1, isActive: true },
    { panel: "flash_sale", title: "Bulk Order Deals", subtitle: "Extra 5% on orders above ₹2000", imageUrl: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200", sortOrder: 2, isActive: true },
  ];

  for (const carousel of carousels) {
    const [existing] = await db.select().from(carouselImagesTable)
      .where(eq(carouselImagesTable.imageUrl, carousel.imageUrl));
    if (!existing) {
      await db.insert(carouselImagesTable).values({ ...carousel, title: carousel.title ?? null, subtitle: carousel.subtitle ?? null, redirectLink: null });
      console.log(`Created carousel: ${carousel.panel} — ${carousel.title}`);
    }
  }

  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
