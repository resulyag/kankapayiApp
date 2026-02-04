import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Trash2, Plus, Edit2 } from 'lucide-react-native';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { ListingCard } from '../../components/ListingCard';
import { StorageService } from '../../services/storage';
import { Listing } from '../../types';
import { useRouter } from 'expo-router';
import { getCurrentUserId } from '../../services/supabaseClient';

export default function MyListingsScreen() {
    const [listings, setListings] = useState<Listing[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const loadMyListings = async () => {
        try {
            const ownerId = await getCurrentUserId();
            const myData = await StorageService.getListingsByOwner(ownerId);
            setListings(myData);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadMyListings();
        }, [])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await loadMyListings();
        setRefreshing(false);
    };

    const handleDelete = (id: string) => {
        Alert.alert(
            'İlanı Sil',
            'Bu ilanı silmek istediğinize emin misiniz?',
            [
                { text: 'Vazgeç', style: 'cancel' },
                {
                    text: 'Sil',
                    style: 'destructive',
                    onPress: async () => {
                        await StorageService.deleteListing(id);
                        loadMyListings();
                    }
                }
            ]
        );
    };

    if (loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <FlatList
                data={listings}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <View style={styles.cardWrapper}>
                        <ListingCard listing={item} />
                        <View style={styles.actions}>
                            <TouchableOpacity
                                style={[styles.actionButton, styles.editButton]}
                                onPress={() => router.push(`/edit-listing/${item.id}`)}
                            >
                                <Edit2 size={20} color={Colors.primary} />
                                <Text style={styles.editText}>Düzenle</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.actionButton, styles.deleteButton]}
                                onPress={() => handleDelete(item.id)}
                            >
                                <Trash2 size={20} color={Colors.error} />
                                <Text style={styles.deleteText}>Sil</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
                }
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyStateTitle}>Henüz ilanınız yok</Text>
                        <Text style={styles.emptyStateSub}>Hemen bir ilan oluşturarak ev arkadaşı bulmaya başlayın.</Text>
                        <TouchableOpacity
                            style={styles.createButton}
                            onPress={() => router.push('/create-listing')}
                        >
                            <Plus size={20} color={Colors.white} />
                            <Text style={styles.createButtonText}>Yeni İlan Oluştur</Text>
                        </TouchableOpacity>
                    </View>
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        paddingBottom: 0,
        paddingTop: Spacing.md,
    },
    cardWrapper: {
        marginBottom: Spacing.md,
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingHorizontal: Spacing.md,
        marginTop: -Spacing.xs,
        marginBottom: Spacing.md,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Spacing.md,
        paddingVertical: 8,
        borderRadius: BorderRadius.md,
        backgroundColor: Colors.white,
        ...Shadows.sm,
    },
    deleteButton: {
        borderWidth: 1,
        borderColor: Colors.error + '20',
    },
    deleteText: {
        color: Colors.error,
        fontWeight: '600',
        marginLeft: 6,
        fontSize: 13,
    },
    editButton: {
        marginRight: Spacing.sm,
        borderColor: Colors.primary + '20',
        borderWidth: 1,
    },
    editText: {
        color: Colors.primary,
        fontWeight: '600',
        marginLeft: 6,
        fontSize: 13,
    },
    emptyState: {
        marginTop: Spacing.xxl * 2,
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
    },
    emptyStateTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: Colors.black,
        marginBottom: Spacing.sm,
    },
    emptyStateSub: {
        fontSize: 14,
        color: Colors.gray[500],
        textAlign: 'center',
        marginBottom: Spacing.xl,
    },
    createButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primary,
        paddingHorizontal: Spacing.lg,
        paddingVertical: 14,
        borderRadius: BorderRadius.md,
        ...Shadows.md,
    },
    createButtonText: {
        color: Colors.white,
        fontWeight: '700',
        fontSize: 15,
        marginLeft: 8,
    },
});
