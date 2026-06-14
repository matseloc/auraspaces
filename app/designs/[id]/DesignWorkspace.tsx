"use client";

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MutableRefObject,
  type MouseEvent,
  type TouchEvent,
} from "react";

import { useAuthAndPayment } from "@/contexts/AuthAndPaymentContext";
import type { DesignData, Product } from "@/types/api";

type WorkspacePin = DesignData["detectedItems"][number];

function clampSliderPosition(value: number) {
  return Math.min(100, Math.max(0, value));
}

function getPercentFromClientX(clientX: number, element: HTMLDivElement) {
  const bounds = element.getBoundingClientRect();
  const relativeX = clientX - bounds.left;

  return clampSliderPosition((relativeX / bounds.width) * 100);
}

export function DesignWorkspace({ design }: { design: DesignData }) {
  const { isPremiumUser, openSubscriptionPrompt } = useAuthAndPayment();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [sliderPosition, setSliderPosition] = useState(48);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState(
    design.detectedItems[0]?.id ?? ""
  );
  const selectedCardRef = useRef<HTMLDivElement | null>(null);

  const foregroundClipPath = useMemo(
    () => `polygon(0 0, ${sliderPosition}% 0, ${sliderPosition}% 100%, 0 100%)`,
    [sliderPosition]
  );

  const updateSliderPosition = useCallback((clientX: number) => {
    if (!wrapperRef.current) {
      return;
    }

    setSliderPosition(getPercentFromClientX(clientX, wrapperRef.current));
  }, []);

  const handleMouseMove = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (!isDragging) {
        return;
      }

      updateSliderPosition(event.clientX);
    },
    [isDragging, updateSliderPosition]
  );

  const handleTouchMove = useCallback(
    (event: TouchEvent<HTMLDivElement>) => {
      const touch = event.touches[0];

      if (!touch) {
        return;
      }

      updateSliderPosition(touch.clientX);
    },
    [updateSliderPosition]
  );

  const handleMouseDown = useCallback((event: MouseEvent<HTMLDivElement>) => {
    setIsDragging(true);
    updateSliderPosition(event.clientX);
  }, [updateSliderPosition]);

  const handleTouchStart = useCallback(
    (event: TouchEvent<HTMLDivElement>) => {
      const touch = event.touches[0];

      if (!touch) {
        return;
      }

      setIsDragging(true);
      updateSliderPosition(touch.clientX);
    },
    [updateSliderPosition]
  );

  const endDrag = useCallback(() => {
    setIsDragging(false);
  }, []);

  const focusCatalogItem = useCallback((itemId: string) => {
    setSelectedItemId(itemId);

    window.requestAnimationFrame(() => {
      selectedCardRef.current?.scrollIntoView({
        block: "center",
        behavior: "smooth",
      });
    });
  }, []);

  const handleBuyProduct = useCallback(
    (item: WorkspacePin, product: Product) => {
      const vendorUrl = product.affiliateUrl ?? product.productUrl;

      if (!isPremiumUser) {
        openSubscriptionPrompt();
        return;
      }

      console.info("affiliate_product_click", {
        designId: design.id,
        itemId: item.id,
        productId: product.id,
        merchantName: product.merchantName,
        isExactMatch: product.isExactMatch,
      });

      window.open(vendorUrl, "_blank", "noopener,noreferrer");
    },
    [design.id, isPremiumUser, openSubscriptionPrompt]
  );

  return (
    <main className="min-h-screen bg-neutral-950 p-3 text-white sm:p-5 lg:p-8">
      <div className="grid min-h-[calc(100vh-1.5rem)] gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-5">
        <section
          ref={wrapperRef}
          className="relative h-[64vh] min-h-[520px] w-full touch-none select-none overflow-hidden rounded-lg border border-white/10 bg-neutral-900 shadow-2xl lg:h-[calc(100vh-4rem)]"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={endDrag}
          onMouseLeave={endDrag}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={endDrag}
        >
          <RoomLayer
            imageUrl={design.generatedImageUrl}
            label="AI-arranged room"
            className="z-0"
          />

          <RoomLayer
            imageUrl={design.originalImageUrl}
            label="Original room photo"
            className="z-10"
            style={{ clipPath: foregroundClipPath }}
          />

          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-24 items-start justify-between bg-gradient-to-b from-black/70 to-transparent p-4 sm:p-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/60">
                AuraSpaces
              </p>
              <h1 className="mt-1 text-xl font-semibold text-white sm:text-2xl">
                {design.roomType} / {design.designStyle}
              </h1>
            </div>
            <div className="rounded-full border border-white/15 bg-black/35 px-3 py-1 text-sm text-white/80 backdrop-blur">
              {Math.round(sliderPosition)}%
            </div>
          </div>

          <div
            className="pointer-events-none absolute inset-y-0 z-30 w-px bg-white shadow-[0_0_28px_rgba(255,255,255,0.8)]"
            style={{ left: `${sliderPosition}%` }}
          >
            <div className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/50 bg-black/45 text-sm font-semibold text-white shadow-xl backdrop-blur">
              ||
            </div>
          </div>

          <div className="absolute inset-0 z-40">
            {design.detectedItems.map((item) => (
              <PinButton
                key={item.id}
                item={item}
                hidden={item.coordinates.x <= sliderPosition}
                selected={item.id === selectedItemId}
                onSelect={focusCatalogItem}
              />
            ))}
          </div>
        </section>

        <CatalogSidebar
          items={design.detectedItems}
          selectedItemId={selectedItemId}
          selectedCardRef={selectedCardRef}
          onSelect={focusCatalogItem}
          onBuyProduct={handleBuyProduct}
        />
      </div>
    </main>
  );
}

function RoomLayer({
  imageUrl,
  label,
  className = "",
  style,
}: {
  imageUrl: string;
  label: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      aria-label={label}
      className={`absolute inset-0 bg-cover bg-center ${className}`}
      style={{
        backgroundImage: `url(${imageUrl})`,
        ...style,
      }}
    />
  );
}

function PinButton({
  item,
  hidden,
  selected,
  onSelect,
}: {
  item: WorkspacePin;
  hidden: boolean;
  selected: boolean;
  onSelect: (itemId: string) => void;
}) {
  return (
    <button
      type="button"
      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-lg shadow-black/30 transition duration-200 ease-out focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-neutral-950 ${
        hidden
          ? "pointer-events-none scale-95 opacity-0"
          : "pointer-events-auto scale-100 opacity-100"
      } ${
        selected
          ? "border-white bg-white text-neutral-950"
          : "border-white/40 bg-emerald-400 text-neutral-950 hover:bg-emerald-300"
      }`}
      style={{
        left: `${item.coordinates.x}%`,
        top: `${item.coordinates.y}%`,
      }}
      aria-hidden={hidden}
      tabIndex={hidden ? -1 : 0}
      onMouseDown={(event) => event.stopPropagation()}
      onTouchStart={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(item.id);
      }}
    >
      {item.itemLabel}
    </button>
  );
}

function CatalogSidebar({
  items,
  selectedItemId,
  selectedCardRef,
  onSelect,
  onBuyProduct,
}: {
  items: WorkspacePin[];
  selectedItemId: string;
  selectedCardRef: MutableRefObject<HTMLDivElement | null>;
  onSelect: (itemId: string) => void;
  onBuyProduct: (item: WorkspacePin, product: Product) => void;
}) {
  return (
    <aside className="flex max-h-[calc(100vh-1.5rem)] flex-col overflow-hidden rounded-lg border border-white/10 bg-white text-neutral-950 shadow-2xl lg:max-h-[calc(100vh-4rem)]">
      <div className="border-b border-neutral-200 p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
          Shoppable matches
        </p>
        <h2 className="mt-1 text-xl font-semibold">Catalog</h2>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {items.map((item) => (
          <ProductCard
            key={item.id}
            item={item}
            selected={item.id === selectedItemId}
            cardRef={item.id === selectedItemId ? selectedCardRef : undefined}
            onSelect={onSelect}
            onBuyProduct={onBuyProduct}
          />
        ))}
      </div>
    </aside>
  );
}

function ProductCard({
  item,
  selected,
  cardRef,
  onSelect,
  onBuyProduct,
}: {
  item: WorkspacePin;
  selected: boolean;
  cardRef?: MutableRefObject<HTMLDivElement | null>;
  onSelect: (itemId: string) => void;
  onBuyProduct: (item: WorkspacePin, product: Product) => void;
}) {
  const product = item.product;
  const price = formatPrice(product);

  return (
    <article
      ref={cardRef}
      className={`rounded-lg border p-3 transition ${
        selected
          ? "border-emerald-500 bg-emerald-50 shadow-sm"
          : "border-neutral-200 bg-white hover:border-neutral-300"
      }`}
      onClick={() => onSelect(item.id)}
    >
      <div className="flex gap-3">
        <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-md bg-neutral-100">
          {product?.imageUrl ? (
            <div
              className="h-full w-full bg-cover bg-center"
              style={{ backgroundImage: `url(${product.imageUrl})` }}
              aria-label={`${product.productName} thumbnail`}
            />
          ) : (
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">
              {item.itemLabel.slice(0, 2)}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-neutral-950">
                {product?.productName ?? item.itemLabel}
              </h3>
              <p className="mt-1 text-xs text-neutral-500">
                {product?.merchantName ?? "No retailer match yet"}
              </p>
            </div>
            <span className="rounded-full bg-neutral-950 px-2 py-1 text-xs font-semibold text-white">
              {price}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <Metric label="Clicks" value={String(product?.clickCount ?? 0)} />
            <Metric label="Match" value={product?.isExactMatch ? "Exact" : "Fallback"} />
            <Metric label="Pin X" value={`${Math.round(item.coordinates.x)}%`} />
          </div>
        </div>
      </div>

      <button
        type="button"
        className="mt-3 w-full rounded-md bg-neutral-950 px-3 py-2 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500"
        disabled={!product}
        onClick={(event) => {
          event.stopPropagation();
          if (product) {
            onBuyProduct(item, product);
          }
        }}
      >
        Buy Product
      </button>
    </article>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-white/70 p-2 ring-1 ring-neutral-200">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400">
        {label}
      </p>
      <p className="mt-1 truncate font-semibold text-neutral-800">{value}</p>
    </div>
  );
}

function formatPrice(product: Product | null) {
  if (!product?.priceAmount) {
    return "TBD";
  }

  const amount = Number(product.priceAmount);

  if (!Number.isFinite(amount)) {
    return product.priceAmount;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: product.currencyCode ?? "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}
