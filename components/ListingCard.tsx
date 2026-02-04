import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Listing } from '../types';
import { Colors, Spacing, BorderRadius, Shadows } from '../constants/theme';
import { MapPin, User, Calendar } from 'lucide-react-native';
import { useRouter } from 'expo-router';

interface ListingCardProps {
    listing: Listing;
}

export const ListingCard: React.FC<ListingCardProps> = ({ listing }) => {
    const router = useRouter();

    const handlePress = () => {
        router.push(`/listing/${listing.id}`);
    };

    const formatDate = (timestamp: number) => {
        const now = Date.now();
        const diff = now - timestamp;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        if (days === 0) return 'Bugün';
        if (days === 1) return 'Dün';
        return `${days} gün önce`;
    };

    return (
        <TouchableOpacity
            style={styles.container}
            onPress={handlePress}
            activeOpacity={0.9}
        >
            <View style={styles.imageContainer}>
                <Image source={{ uri: listing.images[0] }} style={styles.image} />
                <View style={styles.priceTag}>
                    <Text style={styles.priceText}>{listing.price.toLocaleString('tr-TR')} ₺</Text>
                </View>
            </View>

            <View style={styles.content}>
                <Text style={styles.title} numberOfLines={1}>{listing.title}</Text>

                <View style={styles.infoRow}>
                    <MapPin size={14} color={Colors.gray[500]} />
                    <Text style={styles.infoText} numberOfLines={1}>{listing.city}, {listing.location}</Text>
                </View>

                <View style={styles.footer}>
                    <View style={styles.ownerInfo}>
                        <View style={styles.avatarPlaceholder}>
                            {listing.ownerAvatar ? (
                                <Image source={{ uri: listing.ownerAvatar }} style={styles.avatar} />
                            ) : (
                                <User size={12} color={Colors.white} />
                            )}
                        </View>
                        <Text style={styles.ownerName}>{listing.ownerName}</Text>
                    </View>

                    <View style={styles.dateRow}>
                        <Calendar size={12} color={Colors.gray[400]} />
                        <Text style={styles.dateText}>{formatDate(listing.createdAt)}</Text>
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.lg,
        marginHorizontal: Spacing.md,
        marginBottom: Spacing.md,
        ...Shadows.md,
        overflow: 'hidden',
    },
    imageContainer: {
        height: 180,
        width: '100%',
        position: 'relative',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    priceTag: {
        position: 'absolute',
        bottom: Spacing.sm,
        right: Spacing.sm,
        backgroundColor: Colors.primary,
        paddingHorizontal: Spacing.md,
        paddingVertical: 6,
        borderRadius: BorderRadius.md,
    },
    priceText: {
        color: Colors.white,
        fontWeight: 'bold',
        fontSize: 16,
    },
    content: {
        padding: Spacing.md,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.black,
        marginBottom: Spacing.xs,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    infoText: {
        fontSize: 14,
        color: Colors.gray[500],
        marginLeft: 4,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: Spacing.sm,
        paddingTop: Spacing.sm,
        borderTopWidth: 1,
        borderTopColor: Colors.gray[100],
    },
    ownerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarPlaceholder: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: Colors.gray[300],
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
        overflow: 'hidden',
    },
    avatar: {
        width: '100%',
        height: '100%',
    },
    ownerName: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.gray[700],
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dateText: {
        fontSize: 11,
        color: Colors.gray[400],
        marginLeft: 4,
    },
});
