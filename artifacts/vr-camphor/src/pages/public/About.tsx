import { PublicLayout } from "@/components/layout/PublicLayout";

export default function About() {
  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <h1 className="font-serif text-4xl font-bold text-primary mb-8 text-center">Our Story</h1>
        
        <div className="bg-card rounded-2xl overflow-hidden shadow-sm border border-border">
          <div className="aspect-video w-full bg-muted relative">
            <img src="/images/hero-banner.png" alt="VR Camphor Garland Works" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-primary/20 mix-blend-multiply" />
          </div>
          
          <div className="p-8 md:p-12 space-y-6 text-lg text-foreground/80 leading-relaxed">
            <p>
              Welcome to <strong>VR Camphor Garland Works</strong>. For generations, we have been crafting traditional marriage ornaments, exquisite camphor garlands, and sacred pooja items that add a divine touch to your most special occasions.
            </p>
            <p>
              Our journey began with a simple belief: the most auspicious moments in life deserve adornments crafted with pure devotion. Every camphor piece we select, every rose petal we weave, and every garland we assemble carries our legacy of craftsmanship and purity.
            </p>
            <p>
              We understand the cultural significance of traditional South Indian weddings. The aroma of our signature camphor garlands not only creates a divine atmosphere but is believed to purify the surroundings and bless the couple with prosperity.
            </p>
            <div className="my-10 border-l-4 border-accent pl-6 italic text-xl text-primary font-serif">
              "Preserving tradition through craftsmanship, one garland at a time."
            </div>
            <h3 className="text-2xl font-bold text-foreground mt-8 mb-4">Our Commitment</h3>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Purity:</strong> We source only the highest quality authentic camphor.</li>
              <li><strong>Craftsmanship:</strong> Every item is hand-woven by experienced artisans.</li>
              <li><strong>Tradition:</strong> Our designs stay true to cultural roots while embracing modern aesthetics.</li>
              <li><strong>Service:</strong> We treat every order as a blessing and ensure timely, careful delivery.</li>
            </ul>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}