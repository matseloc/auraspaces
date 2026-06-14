import type { DesignData } from "@/types/api";

import { DesignWorkspace } from "./DesignWorkspace";

const mockDesign: DesignData = {
  id: "b1d866be-f5c0-4a2b-9374-b3056a02b49f",
  userId: "00000000-0000-4000-8000-000000000001",
  roomType: "Living Room",
  designStyle: "Warm Minimalist",
  originalImageUrl:
    "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=85",
  generatedImageUrl:
    "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1800&q=85",
  prompt: "Brighten the living room, add warm neutral furniture, and keep circulation open.",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  detectedItems: [
    {
      id: "4cfc7e48-14bb-4a91-897a-f6f66a19893d",
      itemLabel: "Lounge chair",
      confidenceScore: "0.9420",
      coordinates: { x: 23, y: 63, width: 12, height: 22 },
      xCoordinate: "23.000",
      yCoordinate: "63.000",
      width: "12.000",
      height: "22.000",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      product: {
        id: "7b8822ef-ec83-40cc-b2e8-5fdc1a60221f",
        merchantName: "North & Home",
        merchantProductId: "NH-CHAIR-114",
        productName: "Low Profile Linen Lounge Chair",
        description: "A neutral lounge chair with a compact footprint.",
        category: "Chair",
        imageUrl: null,
        productUrl: "https://example.com/products/lounge-chair",
        affiliateUrl: "https://example.com/affiliate/lounge-chair",
        currencyCode: "USD",
        priceAmount: "489.00",
        clickCount: 128,
        isExactMatch: true,
        isActive: true,
      },
    },
    {
      id: "c58b664a-2d2e-46ab-9f49-045ae60443cf",
      itemLabel: "Coffee table",
      confidenceScore: "0.9180",
      coordinates: { x: 53, y: 72, width: 20, height: 12 },
      xCoordinate: "53.000",
      yCoordinate: "72.000",
      width: "20.000",
      height: "12.000",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      product: {
        id: "cf64083f-04a9-43a0-908a-cb4e6aa146d4",
        merchantName: "Oak & Loom",
        merchantProductId: "OL-TABLE-882",
        productName: "Rounded Oak Coffee Table",
        description: "Soft-edge oak table sized for compact living rooms.",
        category: "Table",
        imageUrl: null,
        productUrl: "https://example.com/products/oak-coffee-table",
        affiliateUrl: "https://example.com/affiliate/oak-coffee-table",
        currencyCode: "USD",
        priceAmount: "329.00",
        clickCount: 84,
        isExactMatch: false,
        isActive: true,
      },
    },
    {
      id: "2e5af7c7-c16a-4e07-9863-ea1df784c586",
      itemLabel: "Floor lamp",
      confidenceScore: "0.8870",
      coordinates: { x: 76, y: 39, width: 8, height: 34 },
      xCoordinate: "76.000",
      yCoordinate: "39.000",
      width: "8.000",
      height: "34.000",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      product: {
        id: "fe5a80b7-53c4-4be0-9bfb-67a82b80c2f6",
        merchantName: "Form Light Co.",
        merchantProductId: "FL-FLOOR-219",
        productName: "Arc Floor Lamp in Matte Brass",
        description: "A slim arched lamp with warm directional light.",
        category: "Lighting",
        imageUrl: null,
        productUrl: "https://example.com/products/arc-floor-lamp",
        affiliateUrl: "https://example.com/affiliate/arc-floor-lamp",
        currencyCode: "USD",
        priceAmount: "219.00",
        clickCount: 61,
        isExactMatch: true,
        isActive: true,
      },
    },
  ],
};

export default async function DesignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <DesignWorkspace design={{ ...mockDesign, id }} />;
}
