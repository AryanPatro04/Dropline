import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { scrapeProduct } from "@/lib/firecrawl";
import { sendPriceDropAlert } from "@/lib/email";

// Health-check endpoint to quickly verify the route is live in a browser
export async function GET() {
  return NextResponse.json({
    message: "Price check endpoint is working. Use POST to trigger.",
  });
}

// Scheduled cron job hits this POST route to re-scrape all tracked products
export async function POST(request) {
  try {
    // 1. Verify Bearer token so unauthorized callers can't trigger scraping & burn API credits
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Use Service Role key (NOT anon key) to bypass RLS:
    //    - Lets the cron job read products across ALL users (no logged-in session exists here)
    //    - Required for calling supabase.auth.admin.getUserById() below
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // 3. Fetch every tracked product from the database
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("*");

    if (productsError) throw productsError;

    console.log(`Found ${products.length} products to check`);

    // Track batch metrics to return in the JSON response for monitoring/debugging
    const results = {
      total: products.length,
      updated: 0,
      failed: 0,
      priceChanges: 0,
      alertsSent: 0,
    };

    // 4. Process each product sequentially; inner try/catch isolates failures
    //    so one broken URL doesn't crash the entire cron batch
    for (const product of products) {
      try {
        const productData = await scrapeProduct(product.url);

        // Skip updating if the scraper couldn't extract a valid price
        if (!productData?.currentPrice) {
          results.failed++;
          continue;
        }

        // Convert to numbers for accurate equality and "<" comparisons
        const newPrice = parseFloat(productData.currentPrice);
        const oldPrice = parseFloat(product.current_price);

        // Update latest product metadata; fallback to existing DB values if a field is missing
        await supabase
          .from("products")
          .update({
            current_price: newPrice,
            currency: productData.currencyCode || product.currency,
            name: productData.productName || product.name,
            image_url: productData.productImageUrl || product.image_url,
            updated_at: new Date().toISOString(),
          })
          .eq("id", product.id);

        // Only log to price_history when the price actually changes (prevents duplicate chart points)
        if (oldPrice !== newPrice) {
          await supabase.from("price_history").insert({
            product_id: product.id,
            price: newPrice,
            currency: productData.currencyCode || product.currency,
          });

          results.priceChanges++;

          // Trigger email alert strictly on a price drop
          if (newPrice < oldPrice) {
            // Look up owner's email from Supabase Auth using the Admin API
            const {
              data: { user },
            } = await supabase.auth.admin.getUserById(product.user_id);

            if (user?.email) {
              const emailResult = await sendPriceDropAlert(
                user.email,
                product,
                oldPrice,
                newPrice
              );

              if (emailResult.success) {
                results.alertsSent++;
              }
            }
          }
        }

        results.updated++;
      } catch (error) {
        console.error(`Error checking product ${product.id}:`, error);
        results.failed++;
      }
    }

    return NextResponse.json({
      success: true,
      message: "Price check completed",
      results,
    });
  } catch (error) {
    // Catches fatal errors (e.g., DB connection failure) and returns HTTP 500
    console.error("Cron job error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}