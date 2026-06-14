export interface Product {
  id: string;
  merchantName: string;
  merchantProductId: string | null;
  productName: string;
  description: string | null;
  category: string | null;
  imageUrl: string | null;
  productUrl: string;
  affiliateUrl: string | null;
  currencyCode: string | null;
  priceAmount: string | null;
  clickCount: number;
  isExactMatch: boolean;
  isActive: boolean;
}

export interface Coordinates {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectedItem {
  id: string;
  itemLabel: string;
  confidenceScore: string | null;
  coordinates: Coordinates;
  xCoordinate: string;
  yCoordinate: string;
  width: string;
  height: string;
  createdAt: string;
  updatedAt: string;
  product: Product | null;
}

export interface DesignData {
  id: string;
  userId: string;
  roomType: string;
  designStyle: string;
  originalImageUrl: string;
  generatedImageUrl: string;
  prompt: string | null;
  createdAt: string;
  updatedAt: string;
  detectedItems: DetectedItem[];
}

export interface ApiErrorBlock {
  error: {
    code: string;
    message: string;
  };
}

export interface DesignDataResponse {
  data: DesignData;
}
