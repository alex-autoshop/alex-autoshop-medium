import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { useCartStore } from "@/stores/cartStore";
import { formatPrice } from "@/lib/shopify";
import { bildAdresse } from "../../shared/katalog-regeln.js";
import { PRODUCT_IMAGES } from "@/lib/productImages";

export default function Warenkorb() {
  const items = useCartStore((s) => s.items);
  const openCart = useCartStore((s) => s.openCart);
  useEffect(() => { useCartStore.getState().preiseAuffrischen(); }, []);

  return (
    <div className="container py-8 sm:py-12 max-w-3xl">
      <Seo title="Warenkorb" description="Warenkorb bei Alex Autoshop." noindex />
      <h1 className="text-3xl sm:text-4xl mb-6">Warenkorb</h1>
      {items.length === 0 ? (
        <p className="text-muted-foreground mb-6">
          Der Warenkorb ist leer. <Link to="/shop" className="text-primary underline">Zum Shop</Link>
        </p>
      ) : (
        <ul className="space-y-4 mb-6">
          {items.map((item) => {
            const node = item.product.node;
            const bild = node.images?.edges?.[0]?.node?.url || PRODUCT_IMAGES[node.handle];
            return (
              <li key={item.uid} className="rounded-xl border border-border p-3">
                <div className="flex gap-3">
                  {bild && <img src={bildAdresse(bild, 128)} alt={node.title} width={64} height={64} className="w-16 h-16 object-contain bg-white rounded-lg" loading="lazy" />}
                  <div className="min-w-0">
                    <p lang="de" className="produkt-titel">{node.title}</p>
                    <p className="text-sm text-muted-foreground">{item.quantity} × {formatPrice(item.price.amount, item.price.currencyCode)}</p>
                    {item.attributes?.length ? (
                      <ul className="mt-1 space-y-0.5">
                        {item.attributes.map((angabe) => (
                          <li key={angabe.key} className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
                            <span className="font-medium text-foreground">{angabe.key}:</span> {angabe.value}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" onClick={openCart} className="btn-outline w-full mt-4 text-sm">
        Zur Kasse im Warenkorb
      </button>
    </div>
  );
}
