"use server";

import { createClient } from "@/utils/supabase/server";
import { scrapeProduct } from "@/lib/firecrawl";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/");
  redirect("/");
}

export async function addProduct(formData) {
  const url = formData.get("url");
  if (!url) {
    return { error: "Please enter a valid product URL." };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: "You need to sign in to track products." };
    }

    const scraped = await scrapeProduct(url);
    if (!scraped.productName || !scraped.currentPrice) {
      return { error: "Couldn't extract product details from this link." };
    }

    const latestPrice = parseFloat(scraped.currentPrice);
    const currency = scraped.currencyCode || "INR";

    // Grab existing price first so we only log a new history point if the price actually changed
    const { data: existingProduct } = await supabase
      .from("products")
      .select("id, current_price")
      .eq("user_id", user.id)
      .eq("url", url)
      .single();

    const alreadyTracked = Boolean(existingProduct);

    // Uses the (user_id, url) unique constraint so re-submitting a URL refreshes it instead of duplicating
    const { data: product, error } = await supabase
      .from("products")
      .upsert(
        {
          user_id: user.id,
          url,
          name: scraped.productName,
          current_price: latestPrice,
          currency,
          image_url: scraped.productImageUrl,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "user_id,url",
          ignoreDuplicates: false,
        }
      )
      .select()
      .single();

    if (error) throw error;

    const priceChanged =
      !alreadyTracked ||
      parseFloat(existingProduct.current_price) !== latestPrice;

    if (priceChanged) {
      await supabase.from("price_history").insert({
        product_id: product.id,
        price: latestPrice,
        currency,
      });
    }

    revalidatePath("/");

    return {
      success: true,
      product,
      message: alreadyTracked
        ? "Price refreshed for this product."
        : "Product added to your tracker.",
    };
  } catch (error) {
    console.error("addProduct failed:", error);
    return { error: error.message || "Something went wrong while adding the product." };
  }
}

export async function deleteProduct(productId) {
  try {
    const supabase = await createClient();

    // RLS enforces user ownership; linked price_history rows are cleared via ON DELETE CASCADE
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", productId);

    if (error) throw error;

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    return { error: error.message };
  }
}

export async function getProducts() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("getProducts failed:", error);
    return [];
  }
}

export async function getPriceHistory(productId) {
  try {
    const supabase = await createClient();

    // Sorted oldest -> newest so the chart plots chronologically left-to-right
    const { data, error } = await supabase
      .from("price_history")
      .select("*")
      .eq("product_id", productId)
      .order("checked_at", { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("getPriceHistory failed:", error);
    return [];
  }
}