import { Listing } from '../types';
import { supabase, SUPABASE_BUCKET, isSupabaseConfigured } from './supabaseClient';
import * as FileSystem from 'expo-file-system/legacy';
import { Buffer } from 'buffer';

const LISTINGS_TABLE = 'listings';
const REPORTS_TABLE = 'reports';
const MS_IN_DAY = 24 * 60 * 60 * 1000;

export const StorageService = {
    async getListings(): Promise<Listing[]> {
        try {
            const now = Date.now();
            const { data, error } = await supabase
                .from(LISTINGS_TABLE)
                .select('*')
                .or('is_active.is.null,is_active.eq.true')
                .or(`expires_at.is.null,expires_at.gte.${now}`)
                .order('created_at', { ascending: false });

            if (error) {
                throw error;
            }

            return (data ?? []).map(this.mapListingFromDb);
        } catch (error) {
            console.error('Error fetching listings from Supabase:', error);
            return [];
        }
    },

    async getListingsPage(limit = 200): Promise<Listing[]> {
        try {
            const now = Date.now();
            const { data, error } = await supabase
                .from(LISTINGS_TABLE)
                .select('*')
                .or('is_active.is.null,is_active.eq.true')
                .or(`expires_at.is.null,expires_at.gte.${now}`)
                .order('created_at', { ascending: false })
                .limit(limit);

            if (error) {
                throw error;
            }

            return (data ?? []).map(this.mapListingFromDb);
        } catch (error) {
            console.error('Error fetching listings page from Supabase:', error);
            return [];
        }
    },

    async getListingsByOwner(ownerId: string): Promise<Listing[]> {
        try {
            const now = Date.now();
            const { data, error } = await supabase
                .from(LISTINGS_TABLE)
                .select('*')
                .eq('owner_id', ownerId)
                .or('is_active.is.null,is_active.eq.true')
                .or(`expires_at.is.null,expires_at.gte.${now}`)
                .order('created_at', { ascending: false });

            if (error) {
                throw error;
            }

            return (data ?? []).map(this.mapListingFromDb);
        } catch (error) {
            console.error('Error fetching owner listings from Supabase:', error);
            return [];
        }
    },

    async searchListings(searchQuery: string): Promise<Listing[]> {
        try {
            const now = Date.now();
            const { data, error } = await supabase
                .from(LISTINGS_TABLE)
                .select('*')
                .or('is_active.is.null,is_active.eq.true')
                .or(`expires_at.is.null,expires_at.gte.${now}`)
                .order('created_at', { ascending: false });

            if (error) {
                throw error;
            }

            const listings = (data ?? []).map(this.mapListingFromDb);

            if (searchQuery) {
                const lowerQuery = searchQuery.toLowerCase();
                return listings.filter(l =>
                    l.title.toLowerCase().includes(lowerQuery) ||
                    l.city.toLowerCase().includes(lowerQuery) ||
                    l.location.toLowerCase().includes(lowerQuery)
                );
            }

            return listings;
        } catch (error) {
            console.error('Error searching listings in Supabase:', error);
            return [];
        }
    },

    async addListing(listing: Omit<Listing, 'id'>): Promise<string> {
        try {
            const now = Date.now();
            const { count, error: countError } = await supabase
                .from(LISTINGS_TABLE)
                .select('id', { count: 'exact', head: true })
                .eq('owner_id', listing.ownerId)
                .or('is_active.is.null,is_active.eq.true')
                .or(`expires_at.is.null,expires_at.gte.${now}`);

            if (countError) {
                throw countError;
            }

            if ((count ?? 0) >= 1) {
                throw new Error('LISTING_LIMIT_REACHED');
            }

            const expiresAt = Date.now() + 30 * MS_IN_DAY;
            const payload = this.mapListingToDb(listing);
            payload.expires_at = expiresAt;
            payload.is_active = true;
            const { data, error } = await supabase
                .from(LISTINGS_TABLE)
                .insert(payload)
                .select('id')
                .single();

            if (error || !data?.id) {
                throw error ?? new Error('Failed to create listing.');
            }

            return data.id;
        } catch (error) {
            if (!(error instanceof Error && error.message === 'LISTING_LIMIT_REACHED')) {
                console.error('Error adding listing to Supabase:', error);
            }
            throw error;
        }
    },

    async updateListing(id: string, updatedListing: Partial<Listing>): Promise<void> {
        try {
            const payload = this.mapListingToDb(updatedListing);
            const { error } = await supabase
                .from(LISTINGS_TABLE)
                .update(payload)
                .eq('id', id);

            if (error) {
                throw error;
            }
        } catch (error) {
            console.error('Error updating listing in Supabase:', error);
            throw error;
        }
    },

    async deleteListing(id: string): Promise<void> {
        try {
            const { error } = await supabase
                .from(LISTINGS_TABLE)
                .delete()
                .eq('id', id);

            if (error) {
                throw error;
            }
        } catch (error) {
            console.error('Error deleting listing in Supabase:', error);
            throw error;
        }
    },

    async uploadImage(uri: string, fileName: string): Promise<string> {
        if (!isSupabaseConfigured()) {
            throw new Error('Supabase config missing. Set expo.extra.supabase in app.json');
        }

        try {
            const fileInfo = await FileSystem.getInfoAsync(uri, { size: true });
            if (!fileInfo.exists) {
                throw new Error('Image file not found on device.');
            }

            const base64 = await FileSystem.readAsStringAsync(uri, {
                encoding: FileSystem.EncodingType.Base64,
            });

            const fileData = Buffer.from(base64, 'base64');
            const fullPath = `listings/${fileName}`;
            const contentType = 'image/jpeg';

            const { error: uploadError } = await supabase.storage
                .from(SUPABASE_BUCKET)
                .upload(fullPath, fileData, {
                    contentType,
                    upsert: false,
                });

            if (uploadError) {
                throw uploadError;
            }

            const { data: publicData } = supabase.storage
                .from(SUPABASE_BUCKET)
                .getPublicUrl(fullPath);

            if (!publicData?.publicUrl) {
                throw new Error('Failed to get public URL from Supabase.');
            }

            return publicData.publicUrl;
        } catch (error) {
            console.error('Image upload failed:', error);
            throw error;
        }
    },

    async reportListing(listingId: string, reporterId: string): Promise<number> {
        const { error } = await supabase
            .from(REPORTS_TABLE)
            .insert({
                listing_id: listingId,
                reporter_id: reporterId,
                created_at: Date.now(),
            });

        if (error) {
            throw error;
        }

        const { count, error: countError } = await supabase
            .from(REPORTS_TABLE)
            .select('id', { count: 'exact', head: true })
            .eq('listing_id', listingId);

        if (countError) {
            throw countError;
        }

        return count ?? 0;
    },

    async hideListing(listingId: string): Promise<void> {
        const { error } = await supabase
            .from(LISTINGS_TABLE)
            .update({ is_active: false })
            .eq('id', listingId);

        if (error) {
            throw error;
        }
    },

    mapListingFromDb(row: any): Listing {
        return {
            id: row.id,
            title: row.title ?? '',
            description: row.description ?? '',
            price: Number(row.price ?? 0),
            location: row.location ?? '',
            city: row.city ?? '',
            coordinates: row.coordinates ?? { latitude: 0, longitude: 0 },
            images: row.images ?? [],
            createdAt: Number(row.created_at ?? row.createdAt ?? Date.now()),
            expiresAt: Number(row.expires_at ?? row.expiresAt ?? 0),
            isActive: row.is_active ?? row.isActive ?? true,
            ownerId: row.owner_id ?? row.ownerId ?? '',
            ownerName: row.owner_name ?? row.ownerName ?? '',
            ownerPhone: row.owner_phone ?? row.ownerPhone ?? '',
            ownerEmail: row.owner_email ?? row.ownerEmail ?? '',
            ownerAvatar: row.owner_avatar ?? row.ownerAvatar ?? '',
            features: row.features ?? [],
            houseRules: row.house_rules ?? row.houseRules ?? [],
        };
    },

    mapListingToDb(listing: Partial<Listing>) {
        const payload: Record<string, any> = {};
        if (listing.title !== undefined) payload.title = listing.title;
        if (listing.description !== undefined) payload.description = listing.description;
        if (listing.price !== undefined) payload.price = listing.price;
        if (listing.location !== undefined) payload.location = listing.location;
        if (listing.city !== undefined) payload.city = listing.city;
        if (listing.coordinates !== undefined) payload.coordinates = listing.coordinates;
        if (listing.images !== undefined) payload.images = listing.images;
        if (listing.createdAt !== undefined) payload.created_at = listing.createdAt;
        if (listing.expiresAt !== undefined) payload.expires_at = listing.expiresAt;
        if (listing.isActive !== undefined) payload.is_active = listing.isActive;
        if (listing.ownerId !== undefined) payload.owner_id = listing.ownerId;
        if (listing.ownerName !== undefined) payload.owner_name = listing.ownerName;
        if (listing.ownerPhone !== undefined) payload.owner_phone = listing.ownerPhone;
        if (listing.ownerEmail !== undefined) payload.owner_email = listing.ownerEmail;
        if (listing.ownerAvatar !== undefined) payload.owner_avatar = listing.ownerAvatar;
        if (listing.features !== undefined) payload.features = listing.features;
        if (listing.houseRules !== undefined) payload.house_rules = listing.houseRules;
        return payload;
    },
};
