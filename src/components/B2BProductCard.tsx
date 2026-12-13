import { useState } from "react";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { type ShopifyProduct, formatPrice } from "@/lib/shopify";
import { PRODUCT_IMAGES } from "@/lib/productImages";
import { useCartStore } from "@/stores/cartStore";
import { cn } from "@/lib/utils";
import { DeliveryBadge } from "@/components/DeliveryBadge";
import { Grundpreis } from "@/components/Grundpreis";

// Karte im Konto-Shop: Listenpreis, Mengen-Eingabe, direkt bestellen.
export function B2BProductCard({
  product,
}: {
  product: ShopifyProduct;
}) {
  const addItem = useCartStore((s) => s.addItem);
  const [qty, setQty] = useState(1);
  const node = product.node;
  const img = node.images?.edges?.[0]?.node?.url || PRODUCT_IMAGES[node.handle] || "";
  const base = node.priceRange.minVariantPrice;
  const basePrice = parseFloat(base.amount);
  const cur = base.currencyCode;
  const variant = node.variants?.edges?.[0]?.node;
  const multiple = (node.variants?.edges?.length ?? 0) > 1;

  const lineTotal = basePrice * qty;

  const add = async () => {
    if (!variant) return;
    await addItem({
      product,
      variantId: variant.id,
      variantTitle: variant.title,
      price: variant.price,
      quantity: qty,
      selectedOptions: variant.selectedOptions ?? [],
    });
    toast.success("In den Warenkorb", { description: `${qty}× ${node.title}` });
    setQty(1);
  };

  return (
    <div className="h-full bg-card rounded-xl border border-border overflow-hidden flex flex-col hover:border-primary/50 transition-colors">
      <div className="aspect-square bg-white overflow-hidden">
        {img ? (
          <img src={img} alt={node.title} loading="lazy" className="w-full h-full object-contain p-2" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">Kein Bild</div>
        )}
      </div>

      <div className="p-3 flex flex-col flex-1 gap-2">
        <h3 lang="de" className="produkt-titel">{node.title}</h3>

        <DeliveryBadge node={node} variant={variant} available={variant?.availableForSale !== false} />

        <div className="mt-auto">
          <p className="text-xl font-display font-bold text-foreground">
            {multiple && <span className="text-xs font-medium text-muted-foreground">ab </span>}
            {formatPrice(String(basePrice), cur)}
          </p>
          <Grundpreis variant={variant} />
        </div>

        {variant?.availableForSale && !multiple ? (
          <div className="flex items-center gap-2 mt-1">
            <div className="flex items-center border border-border rounded-lg shrink-0">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-8 h-9 flex items-center justify-center hover:bg-secondary rounded-l-lg" aria-label="weniger">
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-7 text-center text-sm font-semibold">{qty}</span>
              <button onClick={() => setQty((q) => q + 1)} className="w-8 h-9 flex items-center justify-center hover:bg-secondary rounded-r-lg" aria-label="mehr">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <button onClick={add} className="btn-dark flex-1 text-xs min-h-[36px] px-2">
              <ShoppingCart className="w-4 h-4" /> {formatPrice(String(lineTotal), cur)}
            </button>
          </div>
        ) : (
          <a href={`/produkt/${node.handle}`} className={cn("btn-outline w-full text-xs min-h-[36px] mt-1")}>
            Varianten wählen
          </a>
        )}
      </div>
    </div>
  );
}
