import type { DesignDataResponse } from "@/types/api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

export async function fetchDesignById(
  designId: string,
  userId: string
): Promise<DesignDataResponse> {
  const response = await fetch(`${API_BASE_URL}/api/designs/${designId}`, {
    headers: {
      "x-user-id": userId,
    },
  });

  if (!response.ok) {
    throw new Error(`Unable to fetch design ${designId}`);
  }

  return response.json() as Promise<DesignDataResponse>;
}
