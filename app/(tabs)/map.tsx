import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions, Text, TouchableOpacity, Image, Modal, ScrollView, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import { StorageService } from '../../services/storage';
import { Listing } from '../../types';
import { Colors, BorderRadius, Shadows, Spacing } from '../../constants/theme';
import { useRouter, useFocusEffect } from 'expo-router';
import { MapPin, SlidersHorizontal, X } from 'lucide-react-native';
import * as Location from 'expo-location';
import { TURKISH_CITIES } from '../../constants/locations';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function MapScreen() {
    const [listings, setListings] = useState<Listing[]>([]);
    const [visibleListings, setVisibleListings] = useState<Listing[]>([]);
    const [region, setRegion] = useState({
        latitude: 41.0082,
        longitude: 28.9784,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
    });
    const [isMoving, setIsMoving] = useState(false);
    const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [isFilterModalVisible, setFilterModalVisible] = useState(false);
    const [selectedCity, setSelectedCity] = useState('Hepsi');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const POPULAR_CITIES = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Adana', 'Konya', 'Gaziantep'];
    const cityChips = ['Hepsi', ...POPULAR_CITIES, ...TURKISH_CITIES.map(c => c.name)]
        .filter((value, index, self) => self.indexOf(value) === index);
    const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
    const [useNearby, setUseNearby] = useState(true);
    const [radiusKm, setRadiusKm] = useState('10');
    const router = useRouter();
    const insets = useSafeAreaInsets();

    useEffect(() => {
        (async () => {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') return;

            let location = await Location.getCurrentPositionAsync({});
            setUserCoords({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
            });
            setRegion({
                ...region,
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
            });
        })();
    }, []);

    const distanceKm = (a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) => {
        const toRad = (v: number) => (v * Math.PI) / 180;
        const R = 6371;
        const dLat = toRad(b.latitude - a.latitude);
        const dLon = toRad(b.longitude - a.longitude);
        const lat1 = toRad(a.latitude);
        const lat2 = toRad(b.latitude);
        const h =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
        return 2 * R * Math.asin(Math.sqrt(h));
    };

    const loadListings = async () => {
        const data = await StorageService.getListings();
        setListings(data.filter(l => l.coordinates));
    };

    const filterByRegion = (items: Listing[], mapRegion: typeof region) => {
        const latMin = mapRegion.latitude - mapRegion.latitudeDelta / 2;
        const latMax = mapRegion.latitude + mapRegion.latitudeDelta / 2;
        const lngMin = mapRegion.longitude - mapRegion.longitudeDelta / 2;
        const lngMax = mapRegion.longitude + mapRegion.longitudeDelta / 2;
        return items.filter(l =>
            l.coordinates.latitude >= latMin &&
            l.coordinates.latitude <= latMax &&
            l.coordinates.longitude >= lngMin &&
            l.coordinates.longitude <= lngMax
        );
    };

    const applyFiltersToListings = (items: Listing[]) => {
        let filtered = items;
        if (selectedCity !== 'Hepsi') {
            filtered = filtered.filter(l => l.city === selectedCity);
        }
        if (minPrice) {
            filtered = filtered.filter(l => l.price >= parseFloat(minPrice));
        }
        if (maxPrice) {
            filtered = filtered.filter(l => l.price <= parseFloat(maxPrice));
        }
        if (useNearby && userCoords) {
            const radius = parseFloat(radiusKm) || 10;
            filtered = filtered.filter(l => l.coordinates && distanceKm(userCoords, l.coordinates) <= radius);
        }
        return filtered;
    };

    const updateVisibleListings = (mapRegion: typeof region) => {
        const filtered = applyFiltersToListings(listings);
        setVisibleListings(filterByRegion(filtered, mapRegion));
    };

    useFocusEffect(
        React.useCallback(() => {
            loadListings();
        }, [])
    );

    useEffect(() => {
        updateVisibleListings(region);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [listings, selectedCity, minPrice, maxPrice, useNearby, radiusKm, userCoords]);

    const applyFilters = () => {
        setFilterModalVisible(false);
        updateVisibleListings(region);
    };

    const resetFilters = () => {
        setSelectedCity('Hepsi');
        setMinPrice('');
        setMaxPrice('');
        setUseNearby(Boolean(userCoords));
        setRadiusKm('10');
        setFilterModalVisible(false);
        updateVisibleListings(region);
    };

    return (
        <View style={styles.container}>
            <MapView
                style={styles.map}
                region={region}
                onRegionChange={() => {
                    setIsMoving(true);
                    if (idleTimerRef.current) {
                        clearTimeout(idleTimerRef.current);
                    }
                }}
                onRegionChangeComplete={(nextRegion) => {
                    setRegion(nextRegion);
                    if (idleTimerRef.current) {
                        clearTimeout(idleTimerRef.current);
                    }
                    idleTimerRef.current = setTimeout(() => {
                        setIsMoving(false);
                        updateVisibleListings(nextRegion);
                    }, 300);
                }}
            >
                {visibleListings.map((listing) => (
                    <Marker
                        key={listing.id}
                        coordinate={listing.coordinates}
                        tracksViewChanges={false}
                    >
                        <View style={styles.priceMarker}>
                            <Text style={styles.priceMarkerText}>{listing.price.toLocaleString('tr-TR')} ₺</Text>
                            <View style={styles.priceMarkerArrow} />
                        </View>
                        <Callout onPress={() => router.push(`/listing/${listing.id}`)}>
                            <View style={styles.callout}>
                                <Text style={styles.calloutTitle}>{listing.title}</Text>
                                <Text style={styles.calloutPrice}>{listing.price.toLocaleString('tr-TR')} ₺</Text>
                            </View>
                        </Callout>
                    </Marker>
                ))}
            </MapView>

            <TouchableOpacity
                style={[styles.filterFab, { top: insets.top + Spacing.md }]}
                onPress={() => setFilterModalVisible(true)}
            >
                <SlidersHorizontal size={20} color={Colors.white} />
            </TouchableOpacity>

            <Modal
                visible={isFilterModalVisible}
                animationType="slide"
                transparent={true}
                statusBarTranslucent
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalOverlay}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Filtrele</Text>
                            <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                                <X size={24} color={Colors.black} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false}>
                            <Text style={styles.filterLabel}>Yakınımda</Text>
                            <View style={styles.toggleRow}>
                                <TouchableOpacity
                                    style={[styles.toggleButton, useNearby && styles.toggleButtonActive]}
                                    onPress={() => setUseNearby(true)}
                                >
                                    <Text style={[styles.toggleButtonText, useNearby && styles.toggleButtonTextActive]}>
                                        Açık
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.toggleButton, !useNearby && styles.toggleButtonActive]}
                                    onPress={() => setUseNearby(false)}
                                >
                                    <Text style={[styles.toggleButtonText, !useNearby && styles.toggleButtonTextActive]}>
                                        Kapalı
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            {useNearby && (
                                <>
                                    <Text style={styles.filterLabel}>Yarıçap (km)</Text>
                                    <TextInput
                                        style={styles.radiusInput}
                                        placeholder="Örn: 5"
                                        keyboardType="numeric"
                                        value={radiusKm}
                                        onChangeText={setRadiusKm}
                                    />
                                </>
                            )}

                            <Text style={styles.filterLabel}>Fiyat Aralığı (TL)</Text>
                            <View style={styles.priceRow}>
                                <TextInput
                                    style={styles.priceInput}
                                    placeholder="Min"
                                    keyboardType="numeric"
                                    value={minPrice}
                                    onChangeText={setMinPrice}
                                />
                                <View style={styles.priceSeparator} />
                                <TextInput
                                    style={styles.priceInput}
                                    placeholder="Max"
                                    keyboardType="numeric"
                                    value={maxPrice}
                                    onChangeText={setMaxPrice}
                                />
                            </View>

                            <Text style={styles.filterLabel}>Şehir</Text>
                            <View style={styles.cityGrid}>
                                {cityChips.map((city) => (
                                    <TouchableOpacity
                                        key={city}
                                        style={[styles.cityChip, selectedCity === city && styles.activeCityChip]}
                                        onPress={() => setSelectedCity(city)}
                                    >
                                        <Text style={[styles.cityChipText, selectedCity === city && styles.activeCityChipText]}>
                                            {city}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity style={styles.resetButton} onPress={resetFilters}>
                                <Text style={styles.resetButtonText}>Sıfırla</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.applyButton} onPress={applyFilters}>
                                <Text style={styles.applyButtonText}>Uygula</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    map: {
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
    },
    callout: {
        width: 150,
        padding: Spacing.xs,
    },
    calloutTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.black,
        marginBottom: 2,
    },
    calloutPrice: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.primary,
    },
    calloutType: {
        fontSize: 10,
        color: Colors.gray[500],
        marginTop: 2,
    },
    legend: {
        position: 'absolute',
        top: Spacing.md,
        left: Spacing.md,
        backgroundColor: Colors.white,
        padding: Spacing.sm,
        borderRadius: BorderRadius.md,
        ...Shadows.sm,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    legendText: {
        marginLeft: 4,
        fontSize: 12,
        fontWeight: '600',
        color: Colors.gray[700],
    },
    priceMarker: {
        backgroundColor: Colors.primary,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: BorderRadius.lg,
        borderWidth: 1,
        borderColor: Colors.white,
        alignItems: 'center',
        justifyContent: 'center',
        ...Shadows.sm,
    },
    priceMarkerText: {
        color: Colors.white,
        fontSize: 12,
        fontWeight: '800',
    },
    priceMarkerArrow: {
        width: 0,
        height: 0,
        backgroundColor: 'transparent',
        borderStyle: 'solid',
        borderLeftWidth: 3,
        borderRightWidth: 3,
        borderTopWidth: 5,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderTopColor: Colors.primary,
        position: 'absolute',
        bottom: -5,
    },
    filterFab: {
        position: 'absolute',
        right: Spacing.md,
        width: 48,
        height: 48,
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.md,
        justifyContent: 'center',
        alignItems: 'center',
        ...Shadows.sm,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'transparent',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: BorderRadius.xl,
        borderTopRightRadius: BorderRadius.xl,
        padding: Spacing.lg,
        height: '80%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.lg,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: Colors.black,
    },
    modalClose: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.gray[600],
    },
    toggleRow: {
        flexDirection: 'row',
        gap: Spacing.sm,
        marginBottom: Spacing.lg,
    },
    toggleButton: {
        flex: 1,
        height: 44,
        borderRadius: BorderRadius.md,
        borderWidth: 1,
        borderColor: Colors.gray[200],
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.gray[50],
    },
    toggleButtonActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    toggleButtonText: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.gray[600],
    },
    toggleButtonTextActive: {
        color: Colors.white,
    },
    radiusInput: {
        height: 50,
        backgroundColor: Colors.gray[50],
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.gray[200],
        marginBottom: Spacing.lg,
    },
    filterLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.gray[800],
        marginBottom: Spacing.md,
        marginTop: Spacing.sm,
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.lg,
    },
    priceInput: {
        flex: 1,
        height: 50,
        backgroundColor: Colors.gray[50],
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.gray[200],
    },
    priceSeparator: {
        width: 15,
        height: 1,
        backgroundColor: Colors.gray[300],
        marginHorizontal: Spacing.sm,
    },
    cityGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.sm,
        marginBottom: Spacing.lg,
    },
    cityChip: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.gray[50],
        borderWidth: 1,
        borderColor: Colors.gray[200],
    },
    activeCityChip: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    cityChipText: {
        fontSize: 14,
        color: Colors.gray[600],
    },
    activeCityChipText: {
        color: Colors.white,
        fontWeight: '600',
    },
    modalFooter: {
        flexDirection: 'row',
        gap: Spacing.md,
        paddingTop: Spacing.md,
        borderTopWidth: 1,
        borderTopColor: Colors.gray[100],
    },
    resetButton: {
        flex: 1,
        height: 56,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: BorderRadius.md,
        backgroundColor: Colors.gray[100],
    },
    resetButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.gray[600],
    },
    applyButton: {
        flex: 2,
        height: 56,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: BorderRadius.md,
        backgroundColor: Colors.primary,
    },
    applyButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.white,
    },
});

export default MapScreen;
