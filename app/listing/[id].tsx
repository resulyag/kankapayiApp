import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Image,
    ScrollView,
    TouchableOpacity,
    Dimensions,
    ActivityIndicator,
    Linking,
    Share,
    Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { MapPin, User, Calendar, Share2, ArrowLeft, Send, CheckCircle2, Phone, Mail } from 'lucide-react-native';
import MapView, { Marker } from 'react-native-maps';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { StorageService } from '../../services/storage';
import { getCurrentUserId } from '../../services/supabaseClient';
import { Listing } from '../../types';

const { width } = Dimensions.get('window');

function ListingDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const [listing, setListing] = useState<Listing | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadListing = async () => {
            try {
                const listings = await StorageService.getListings();
                const found = listings.find(l => l.id === id);
                if (found) {
                    setListing(found);
                }
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        loadListing();
    }, [id]);

    if (loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    if (!listing) {
        return (
            <View style={styles.centered}>
                <Text>İlan bulunamadı.</Text>
            </View>
        );
    }

    const handleShare = async () => {
        try {
            await Share.share({
                message: `${listing.title} - KankaPayi'nde buldum! ${listing.price} ₺`,
            });
        } catch (error) {
            console.error(error);
        }
    };

    const handleCall = () => {
        if (listing.ownerPhone) {
            Linking.openURL(`tel:${listing.ownerPhone}`);
        }
    };

    const handleEmail = () => {
        if (listing.ownerEmail) {
            Linking.openURL(`mailto:${listing.ownerEmail}`);
        }
    };

    const handleReport = () => {
        Alert.alert(
            'Şikayet Et',
            'Bu ilanı uygunsuz içerik olarak bildirmek istiyor musunuz?',
            [
                { text: 'Vazgeç', style: 'cancel' },
                {
                    text: 'Bildir',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const reporterId = await getCurrentUserId();
                            const reportCount = await StorageService.reportListing(listing.id, reporterId);
                            if (reportCount >= 3) {
                                await StorageService.hideListing(listing.id);
                            }
                            Alert.alert('Teşekkürler', 'Bildiriminiz alındı.');
                        } catch (error) {
                            console.error(error);
                            Alert.alert('Hata', 'Bildiriminiz alınamadı. Lütfen tekrar deneyin.');
                        }
                    },
                },
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.imageContainer}>
                    <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
                        {listing.images.map((img, index) => (
                            <Image key={index} source={{ uri: img }} style={styles.image} />
                        ))}
                    </ScrollView>
                    <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                        <ArrowLeft size={24} color={Colors.black} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
                        <Share2 size={24} color={Colors.black} />
                    </TouchableOpacity>
                    <View style={styles.imageCountBadge}>
                        <Text style={styles.imageCountText}>{listing.images.length} Fotoğraf</Text>
                    </View>
                </View>

                <View style={styles.content}>
                    <View style={styles.headerInfo}>
                        <View style={styles.dateRow}>
                            <Calendar size={12} color={Colors.gray[400]} />
                            <Text style={styles.dateText}>{new Date(listing.createdAt).toLocaleDateString('tr-TR')}</Text>
                        </View>
                    </View>

                    <Text style={styles.title}>{listing.title}</Text>

                    <View style={styles.priceContainer}>
                        <Text style={styles.price}>{listing.price.toLocaleString('tr-TR')} ₺</Text>
                        <Text style={styles.priceSub}>/ aylık</Text>
                    </View>

                    <View style={styles.infoRow}>
                        <MapPin size={18} color={Colors.primary} />
                        <Text style={styles.locationText}>{listing.city}, {listing.location}</Text>
                    </View>

                    <View style={styles.divider} />

                    <Text style={styles.sectionTitle}>Açıklama</Text>
                    <Text style={styles.description}>{listing.description}</Text>

                    <View style={styles.divider} />

                    <Text style={styles.sectionTitle}>Özellikler</Text>
                    <View style={styles.featuresContainer}>
                        {listing.features.map((feature, index) => (
                            <View key={index} style={styles.featureItem}>
                                <CheckCircle2 size={16} color={Colors.success} />
                                <Text style={styles.featureText}>{feature}</Text>
                            </View>
                        ))}
                    </View>

                    <View style={styles.divider} />

                    {listing.coordinates && (
                        <>
                            <Text style={styles.sectionTitle}>Konum</Text>
                            <View style={styles.mapContainer}>
                                <MapView
                                    style={styles.map}
                                    scrollEnabled={true}
                                    zoomEnabled={true}
                                    initialRegion={{
                                        ...listing.coordinates,
                                        latitudeDelta: 0.01,
                                        longitudeDelta: 0.01,
                                    }}
                                >
                                    <Marker coordinate={listing.coordinates} />
                                </MapView>
                            </View>
                            <View style={styles.divider} />
                        </>
                    )}

                    <Text style={styles.sectionTitle}>İletişim</Text>
                    <View style={styles.ownerCard}>
                        <View style={styles.ownerInfo}>
                            <View style={styles.avatarPlaceholder}>
                                {listing.ownerAvatar ? (
                                    <Image source={{ uri: listing.ownerAvatar }} style={styles.avatar} />
                                ) : (
                                    <User size={24} color={Colors.white} />
                                )}
                            </View>
                            <View>
                                <Text style={styles.ownerName}>{listing.ownerName}</Text>
                                <Text style={styles.ownerSub}>İlan Sahibi</Text>
                            </View>
                        </View>

                        <View style={styles.contactButtons}>
                            {listing.ownerPhone && (
                                <TouchableOpacity style={[styles.contactButton, styles.callButton]} onPress={handleCall}>
                                    <Phone size={20} color={Colors.white} />
                                    <Text style={styles.contactButtonText}>Ara</Text>
                                </TouchableOpacity>
                            )}
                            {listing.ownerEmail && (
                                <TouchableOpacity style={[styles.contactButton, styles.mailButton]} onPress={handleEmail}>
                                    <Mail size={20} color={Colors.primary} />
                                </TouchableOpacity>
                            )}
                        </View>
                        <TouchableOpacity style={styles.reportButton} onPress={handleReport}>
                            <Text style={styles.reportButtonText}>Şikayet Et</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageContainer: {
        height: 350,
        width: '100%',
        position: 'relative',
    },
    image: {
        width: width,
        height: 350,
    },
    backButton: {
        position: 'absolute',
        top: Spacing.md,
        left: Spacing.md,
        backgroundColor: Colors.white,
        padding: Spacing.sm,
        borderRadius: BorderRadius.full,
        ...Shadows.md,
    },
    shareButton: {
        position: 'absolute',
        top: Spacing.md,
        right: Spacing.md,
        backgroundColor: Colors.white,
        padding: Spacing.sm,
        borderRadius: BorderRadius.full,
        ...Shadows.md,
    },
    imageCountBadge: {
        position: 'absolute',
        bottom: Spacing.lg + 20,
        right: Spacing.md,
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: BorderRadius.full,
    },
    imageCountText: {
        color: Colors.white,
        fontSize: 12,
        fontWeight: '700',
    },
    content: {
        padding: Spacing.lg,
        marginTop: -Spacing.xl,
        backgroundColor: Colors.white,
        borderTopLeftRadius: BorderRadius.xl,
        borderTopRightRadius: BorderRadius.xl,
        minHeight: 500,
    },
    headerInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dateText: {
        fontSize: 12,
        color: Colors.gray[400],
        marginLeft: 4,
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.black,
        marginBottom: Spacing.sm,
    },
    priceContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginBottom: Spacing.md,
    },
    price: {
        fontSize: 28,
        fontWeight: '800',
        color: Colors.primary,
    },
    priceSub: {
        fontSize: 16,
        color: Colors.gray[500],
        marginLeft: 4,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    locationText: {
        fontSize: 16,
        color: Colors.gray[600],
        marginLeft: 8,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.gray[100],
        marginVertical: Spacing.lg,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.black,
        marginBottom: Spacing.md,
    },
    description: {
        fontSize: 15,
        lineHeight: 24,
        color: Colors.gray[700],
    },
    featuresContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    featureItem: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '50%',
        marginBottom: Spacing.sm,
    },
    featureText: {
        fontSize: 14,
        color: Colors.gray[600],
        marginLeft: 8,
    },
    mapContainer: {
        height: 350,
        width: '100%',
        borderRadius: BorderRadius.lg,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: Colors.gray[100],
    },
    map: {
        ...StyleSheet.absoluteFillObject,
    },
    ownerCard: {
        padding: Spacing.md,
        backgroundColor: Colors.gray[50],
        borderRadius: BorderRadius.lg,
        marginBottom: Spacing.xl,
    },
    ownerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    avatarPlaceholder: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    avatar: {
        width: '100%',
        height: '100%',
        borderRadius: 24,
    },
    ownerName: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.black,
    },
    ownerSub: {
        fontSize: 12,
        color: Colors.gray[500],
    },
    contactButtons: {
        flexDirection: 'row',
        gap: Spacing.sm,
    },
    contactButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 50,
        borderRadius: BorderRadius.md,
        ...Shadows.sm,
    },
    callButton: {
        flex: 1,
        backgroundColor: Colors.primary,
    },
    mailButton: {
        width: 50,
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.primary,
    },
    contactButtonText: {
        color: Colors.white,
        fontWeight: '700',
        marginLeft: 8,
    },
    reportButton: {
        marginTop: Spacing.sm,
        height: 44,
        borderRadius: BorderRadius.md,
        borderWidth: 1,
        borderColor: Colors.error + '40',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.white,
    },
    reportButtonText: {
        color: Colors.error,
        fontWeight: '700',
        fontSize: 14,
    },
});

export default ListingDetailScreen;
