import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TextInput,
    TouchableOpacity,
    RefreshControl,
    Modal,
    ScrollView,
    KeyboardAvoidingView,
    Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, SlidersHorizontal, Plus, X } from 'lucide-react-native';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { ListingCard } from '../../components/ListingCard';
import { StorageService } from '../../services/storage';
import { Listing } from '../../types';
import { useRouter, useFocusEffect } from 'expo-router';
import { TURKISH_CITIES } from '../../constants/locations';
import * as Location from 'expo-location';

export default function FeedScreen() {
    const router = useRouter();
    const [listings, setListings] = useState<Listing[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
    const [useNearby, setUseNearby] = useState(true);
    const [radiusKm, setRadiusKm] = useState('10');

    // Advanced Filters
    const [isFilterModalVisible, setFilterModalVisible] = useState(false);
    const [selectedCity, setSelectedCity] = useState('Hepsi');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const POPULAR_CITIES = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Adana', 'Konya', 'Gaziantep'];
    const cityChips = ['Hepsi', ...POPULAR_CITIES, ...TURKISH_CITIES.map(c => c.name)]
        .filter((value, index, self) => self.indexOf(value) === index);

    useEffect(() => {
        (async () => {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setUseNearby(false);
                return;
            }
            const location = await Location.getCurrentPositionAsync({});
            setUserCoords({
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
        setRefreshing(true);
        const data = await StorageService.getListingsPage(200);

        // Apply client-side filters for price and city
        let filtered = data;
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

        setListings(filtered);
        setRefreshing(false);
    };

    useFocusEffect(
        useCallback(() => {
            loadListings();
        }, [searchQuery, selectedCity, minPrice, maxPrice])
    );

    const applyFilters = () => {
        setFilterModalVisible(false);
        loadListings();
    };

    const resetFilters = () => {
        setSelectedCity('Hepsi');
        setMinPrice('');
        setMaxPrice('');
        setUseNearby(Boolean(userCoords));
        setRadiusKm('10');
        setFilterModalVisible(false);
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View style={styles.header}>
                <View style={styles.searchContainer}>
                    <Search size={20} color={Colors.gray[400]} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Şehir, semt ara..."
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                </View>
                <TouchableOpacity
                    style={styles.filterButton}
                    onPress={() => setFilterModalVisible(true)}
                >
                    <SlidersHorizontal size={20} color={Colors.white} />
                    {(selectedCity !== 'Hepsi' || minPrice || maxPrice) && <View style={styles.filterBadge} />}
                </TouchableOpacity>
            </View>


            <FlatList
                data={listings}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => <ListingCard listing={item} />}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={loadListings} colors={[Colors.primary]} />
                }
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyStateText}>İlan bulunamadı.</Text>
                    </View>
                }
            />

            {/* Filter Modal */}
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

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: 'row',
        padding: Spacing.md,
        alignItems: 'center',
    },
    searchContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        paddingHorizontal: Spacing.md,
        height: 48,
        borderRadius: BorderRadius.md,
        ...Shadows.sm,
    },
    searchInput: {
        flex: 1,
        marginLeft: Spacing.sm,
        fontSize: 14,
        color: Colors.black,
    },
    filterButton: {
        width: 48,
        height: 48,
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.md,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: Spacing.sm,
        ...Shadows.sm,
        position: 'relative',
    },
    filterBadge: {
        position: 'absolute',
        top: -4,
        right: -4,
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: Colors.secondary,
        borderWidth: 2,
        borderColor: Colors.white,
    },
    filterChips: {
        flexDirection: 'row',
        paddingHorizontal: Spacing.md,
        marginBottom: Spacing.md,
    },
    chip: {
        paddingHorizontal: Spacing.md,
        paddingVertical: 8,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.surface,
        marginRight: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.gray[200],
    },
    activeChip: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    chipText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.gray[600],
    },
    activeChipText: {
        color: Colors.white,
    },
    listContent: {
        paddingBottom: 0,
    },
    emptyState: {
        marginTop: Spacing.xxl,
        alignItems: 'center',
    },
    emptyStateText: {
        color: Colors.gray[500],
        fontSize: 16,
    },
    // Modal Styles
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
        height: '90%',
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
    filterLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.gray[800],
        marginBottom: Spacing.md,
        marginTop: Spacing.sm,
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
    priceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.xl,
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
