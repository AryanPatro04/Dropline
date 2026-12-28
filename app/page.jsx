import { getProducts } from "@/app/actions";
import ProductCard from "@/components/ProductCard";
import Image from "next/image";
import { Bell, Rabbit, Shield, TrendingDown } from "lucide-react";
import AddProductForm from "@/components/AddProductForm";
import AuthButton from "@/components/AuthButton";
import { createClient } from "@/utils/supabase/server";

// Server Component (default in Next.js App Router) — can be async and fetch data directly on the server
export default async function Home() {
  // Check if a user is currently logged in using server-side Supabase cookies
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Only query the database if someone is signed in; guests just get an empty list
  const products = user ? await getProducts() : [];

  // Static data for the 3 landing-page feature cards (kept in an array so we can .map() cleanly)
  const FEATURES = [
    {
      icon: Rabbit,
      title: "Lightning Fast",
      description:
        "Dropline extracts prices in seconds, handling JavaScript and dynamic content.",
    },
    {
      icon: Shield,
      title: "Always Reliable",
      description:
        "Works across all major e\u2011commerce sites with built\u2011in anti\u2011bot protection.",
    },
    {
      icon: Bell,
      title: "Smart Alerts",
      description:
        "Get notified instantly via email when prices drop below your tracked rate.",
    },
  ];

  return (
    <main className="min-h-screen bg-linear-to-br from-orange-50 via-white to-orange-50">
      {/* Sticky header with slight blur so logo & auth button stay reachable while scrolling */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center w-full">
          <div className="flex items-center gap-3">
            <Image
              src={"/Dropline_logo.svg"}
              alt="DropLine Logo"
              width={600}
              height={200}
              className="h-11 w-auto"
              loading="eager"
            />
          </div>

          {/* Pass user so AuthButton knows whether to render Sign In or Sign Out */}
          <AuthButton user={user} />
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-orange-100 text-orange-700 px-5 py-1.5 rounded-full text-sm font-medium mb-6">
            <span className="w-2 h-2 rounded-full bg-orange-500" />
            Automated Daily Checks · Email Alerts
          </div>

          <h2 className="text-5xl font-bold text-gray-900 mb-4 tracking-tight">
            Never Miss a Price Drop
          </h2>

          <p className="text-xl text-gray-600 mb-12 max-w-2xl mx-auto text-balance">
            Track prices from any e{"\u2011"}commerce site. Get instant alerts
            when prices drop. Save money effortlessly.
          </p>

          {/* URL input form — receives user so guests get the sign-in modal instead of submitting */}
          <AddProductForm user={user} />

          {/* Show feature highlights only when there are no tracked products on screen */}
          {products.length === 0 && (
            <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto mt-16">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="bg-white px-5 py-6 rounded-xl border border-gray-200 flex flex-col items-center"
                >
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-orange-500" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
                  <p className="text-sm text-gray-600 text-balance leading-relaxed">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Tracked Products Grid — rendered only when logged in and at least 1 product exists */}
      {user && products.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 pb-20">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-bold text-gray-900">
              Your Tracked Products
            </h3>
            <span className="text-sm text-gray-500">
              {products.length}{" "}
              {products.length === 1 ? "product" : "products"}
            </span>
          </div>

          {/* items-start stops opening a chart on one card from stretching the card beside it */}
          <div className="grid gap-6 md:grid-cols-2 items-start">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Empty State — shown only to signed-in users who haven't tracked anything yet */}
      {user && products.length === 0 && (
        <section className="max-w-2xl mx-auto px-4 pb-20 text-center">
          <div className="bg-white rounded-xl border-2 border-dashed border-gray-300 p-12">
            <TrendingDown className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No products yet
            </h3>
            <p className="text-gray-600">
              Add your first product above to start tracking prices!
            </p>
          </div>
        </section>
      )}
    </main>
  );
}