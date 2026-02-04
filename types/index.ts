
export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  location: string; // District/Neighborhood name
  city: string;
  coordinates: Coordinates;
  images: string[];
  createdAt: number;
  expiresAt?: number;
  isActive?: boolean;
  ownerId: string; // Unique ID for the creator (can be device ID or random string stored locally)
  ownerName: string;
  ownerPhone?: string;
  ownerEmail?: string;
  ownerAvatar?: string;
  features: string[];
  houseRules: string[];
}

export interface CityData {
  name: string;
  districts?: string[];
}
