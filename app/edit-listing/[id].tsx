import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, Image, ActivityIndicator, Alert, Modal, FlatList } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
    Camera,
    Save,
    Plus,
    X,
    ChevronRight,
    ChevronLeft,
    CheckCircle2,
    Phone,
    Mail,
    User as UserIcon,
    MapPin,
    Search
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import { StorageService } from '../../services/storage';
import { Listing, Coordinates } from '../../types';
import { TURKISH_CITIES } from '../../constants/locations';
import { LocationPicker } from '../../components/LocationPicker';
import { compressForUpload } from '../../services/imageCompression';

function EditListingScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);

    // Form State
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');

    const [selectedCity, setSelectedCity] = useState('');
    const [selectedDistrict, setSelectedDistrict] = useState('');
    const [coordinates, setCoordinates] = useState<Coordinates | null>(null);

    const [images, setImages] = useState<string[]>([]);
    const [featureInput, setFeatureInput] = useState('');
    const [features, setFeatures] = useState<string[]>([]);

    const [ownerName, setOwnerName] = useState('');
    const [ownerPhone, setOwnerPhone] = useState('');
    const [ownerEmail, setOwnerEmail] = useState('');

    const [isCityModalVisible, setCityModalVisible] = useState(false);
    const [citySearchQuery, setCitySearchQuery] = useState('');

    useEffect(() => {
        const loadListing = async () => {
            if (!id) return;
            try {
                const listings = await StorageService.getListings();
                const data = listings.find(l => l.id === id);
                if (data) {
                    setTitle(data.title);
                    setDescription(data.description);
                    setPrice(data.price.toString());
                    setSelectedCity(data.city);
                    setSelectedDistrict(data.location);
                    setCoordinates(data.coordinates);
                    setImages(data.images);
                    setFeatures(data.features || []);
                    setOwnerName(data.ownerName);
                    setOwnerPhone(data.ownerPhone || '');
                    setOwnerEmail(data.ownerEmail || '');
                }
            } catch (error) {
                console.error(error);
                Alert.alert('Hata', 'İlan bilgileri yüklenemedi.');
            } finally {
                setFetching(false);
            }
        };
        loadListing();
    }, [id]);

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: true,
            quality: 0.7,
        });

        if (!result.canceled) {
            setImages([...images, ...result.assets.map(asset => asset.uri)]);
        }
    };

    const removeImage = (index: number) => {
        const newImages = [...images];
        newImages.splice(index, 1);
        setImages(newImages);
    };

    const handleAddFeature = () => {
        if (featureInput.trim()) {
            setFeatures([...features, featureInput.trim()]);
            setFeatureInput('');
        }
    };

    const handleSave = async () => {
        if (!ownerName || !ownerPhone) {
            Alert.alert('Hata', 'Lütfen iletişim bilgilerinizi doldurun.');
            return;
        }

        setLoading(true);
        try {
            // 1. Handle images (only upload new ones)
            const uploadedImageUrls = await Promise.all(
                images.map(async (uri, index) => {
                    if (uri.startsWith('http')) return uri; // Already uploaded

                    const compressedUri = await compressForUpload(uri);

                    // Pass URI directly to native upload
                    return StorageService.uploadImage(compressedUri, `${Date.now()}_${index}.jpg`);
                })
            );

            // 2. Prepare listing object
            const updatedListing: Partial<Listing> = {
                title,
                description,
                price: parseFloat(price),
                location: selectedDistrict,
                city: selectedCity,
                coordinates: coordinates || { latitude: 0, longitude: 0 },
                images: uploadedImageUrls,
                ownerName,
                ownerPhone,
                ownerEmail,
                features,
            };

            // 3. Update in Firestore
            await StorageService.updateListing(id, updatedListing);

            Alert.alert('Başarılı', 'İlanınız başarıyla güncellendi!', [
                { text: 'Tamam', onPress: () => router.push('/(tabs)/my-listings') }
            ]);
        } catch (error) {
            console.error(error);
            Alert.alert('Hata', 'İlan güncellenirken bir sorun oluştu.');
        } finally {
            setLoading(false);
        }
    };

    const handleLocationSelect = (coords: Coordinates, city?: string, district?: string) => {
        setCoordinates(coords);
        if (city) setSelectedCity(city);
        if (district) setSelectedDistrict(district);
    };

    const nextStep = () => {
        if (step === 1 && (!title || !price)) {
            Alert.alert('Hata', 'Lütfen başlık ve fiyat girin.');
            return;
        }
        if (step === 2 && !coordinates) {
            Alert.alert('Hata', 'Lütfen haritadan konum seçin.');
            return;
        }
        setStep(step + 1);
    };

    const renderStep = () => {
        switch (step) {
            case 1:
                return (
                    <View style={styles.stepContainer}>
                        <Text style={styles.sectionTitle}>Temel Bilgiler</Text>
                        <Text style={styles.label}>İlan Başlığı *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Örn: Kadıköy'de Ferah Oda"
                            value={title}
                            onChangeText={setTitle}
                        />

                        <Text style={styles.label}>Açıklama *</Text>
                        <TextInput
                            style={[styles.input, styles.textArea]}
                            placeholder="Evinizden ve aradığınız kriterlerden bahsedin..."
                            multiline
                            numberOfLines={4}
                            value={description}
                            onChangeText={setDescription}
                        />

                        <Text style={styles.label}>Aylık Fiyat (TL) *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Örn: 10000"
                            keyboardType="numeric"
                            value={price}
                            onChangeText={setPrice}
                        />
                    </View>
                );
            case 2:
                return (
                    <View style={styles.stepContainer}>
                        <Text style={styles.sectionTitle}>Konum Bilgisi</Text>
                        <Text style={styles.sectionDescription}>Evin konumunu haritadan seçin. Şehir ve bölge otomatik algılanacaktır ama aşağıdan kontrol edip düzeltebilirsiniz.</Text>

                        <LocationPicker
                            initialLocation={coordinates || undefined}
                            onLocationSelect={handleLocationSelect}
                        />

                        <Text style={[styles.label, { marginTop: Spacing.md }]}>Şehir *</Text>
                        <TouchableOpacity
                            style={styles.cityPickerButton}
                            onPress={() => setCityModalVisible(true)}
                        >
                            <Text style={[styles.cityPickerButtonText, !selectedCity && { color: Colors.gray[400] }]}>
                                {selectedCity || 'Şehir Seçin'}
                            </Text>
                            <ChevronRight size={20} color={Colors.gray[400]} />
                        </TouchableOpacity>

                        <Text style={[styles.label, { marginTop: Spacing.sm }]}>Bölge / Semt</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Örn: Kadıköy, Beşiktaş..."
                            value={selectedDistrict}
                            onChangeText={setSelectedDistrict}
                        />

                        {selectedCity && (
                            <View style={styles.autoLocationInfo}>
                                <CheckCircle2 size={16} color={Colors.success} />
                                <Text style={styles.autoLocationText}>Seçilen: {selectedCity}, {selectedDistrict || 'Bölge seçilmedi'}</Text>
                            </View>
                        )}
                    </View>
                );
            case 3:
                return (
                    <View>
                        <Text style={styles.sectionTitle}>Fotoğraflar & Özellikler</Text>
                        <Text style={styles.label}>Fotoğraflar</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageScroll}>
                            <TouchableOpacity style={styles.addImageButton} onPress={pickImage}>
                                <Camera size={24} color={Colors.gray[400]} />
                                <Text style={styles.addImageText}>Ekle</Text>
                            </TouchableOpacity>
                            {images.map((uri, index) => (
                                <View key={index} style={styles.imagePreviewContainer}>
                                    <Image source={{ uri }} style={styles.imagePreview} />
                                    <TouchableOpacity style={styles.removeImageButton} onPress={() => removeImage(index)}>
                                        <X size={16} color={Colors.white} />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </ScrollView>

                        <Text style={styles.label}>Özellikler</Text>
                        <View style={styles.featureInputRow}>
                            <TextInput
                                style={[styles.input, { flex: 1, marginBottom: 0 }]}
                                placeholder="Örn: Wifi, Eşyalı"
                                value={featureInput}
                                onChangeText={setFeatureInput}
                            />
                            <TouchableOpacity style={styles.addButton} onPress={handleAddFeature}>
                                <Plus size={24} color={Colors.white} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.chipsContainer}>
                            {features.map((feature, index) => (
                                <View key={index} style={styles.chip}>
                                    <Text style={styles.chipText}>{feature}</Text>
                                    <TouchableOpacity onPress={() => {
                                        const nf = [...features];
                                        nf.splice(index, 1);
                                        setFeatures(nf);
                                    }}>
                                        <X size={14} color={Colors.gray[500]} style={{ marginLeft: 4 }} />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
                    </View>
                );
            case 4:
                return (
                    <View>
                        <Text style={styles.sectionTitle}>İletişim Bilgileri</Text>
                        <Text style={styles.label}>Adınız *</Text>
                        <View style={styles.inputWithIcon}>
                            <UserIcon size={18} color={Colors.gray[400]} />
                            <TextInput
                                style={styles.inputIcon}
                                placeholder="Ad Soyad"
                                value={ownerName}
                                onChangeText={setOwnerName}
                            />
                        </View>

                        <Text style={styles.label}>Telefon Numaranız *</Text>
                        <View style={styles.inputWithIcon}>
                            <Phone size={18} color={Colors.gray[400]} />
                            <TextInput
                                style={styles.inputIcon}
                                placeholder="05XX XXX XX XX"
                                keyboardType="phone-pad"
                                value={ownerPhone}
                                onChangeText={setOwnerPhone}
                            />
                        </View>

                        <Text style={styles.label}>Email Adresiniz (Opsiyonel)</Text>
                        <View style={styles.inputWithIcon}>
                            <Mail size={18} color={Colors.gray[400]} />
                            <TextInput
                                style={styles.inputIcon}
                                placeholder="ornek@mail.com"
                                keyboardType="email-address"
                                value={ownerEmail}
                                onChangeText={setOwnerEmail}
                            />
                        </View>

                        <View style={styles.finalNote}>
                            <CheckCircle2 size={24} color={Colors.success} />
                            <Text style={styles.finalNoteText}>
                                İlan güncellemeye hazır! Bilgileri kontrol ettiyseniz değişiklikleri kaydedebilirsiniz.
                            </Text>
                        </View>
                    </View>
                );
            default:
                return null;
        }
    };

    if (fetching) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={{ marginTop: 12 }}>İlan bilgileri getiriliyor...</Text>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => step > 1 ? setStep(step - 1) : router.back()}>
                        <ChevronLeft size={24} color={Colors.black} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>İlanı Düzenle ({step}/4)</Text>
                    <View style={{ width: 24 }} />
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    {renderStep()}
                </ScrollView>

                <View style={styles.footer}>
                    {step < 4 ? (
                        <TouchableOpacity style={styles.primaryButton} onPress={nextStep}>
                            <Text style={styles.primaryButtonText}>Devam Et</Text>
                            <ChevronRight size={20} color={Colors.white} />
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity
                            style={[styles.primaryButton, loading && styles.disabledButton]}
                            onPress={handleSave}
                            disabled={loading}
                        >
                            <Text style={styles.primaryButtonText}>{loading ? 'Güncelleniyor...' : 'Güncelle Kaydet'}</Text>
                            <Save size={20} color={Colors.white} />
                        </TouchableOpacity>
                    )}
                </View>

                {/* City Selection Modal */}
                <Modal
                    visible={isCityModalVisible}
                    animationType="slide"
                    transparent={false}
                >
                    <SafeAreaView style={styles.modalContainer}>
                        <View style={[styles.modalHeader, { paddingTop: Math.max(insets.top, Spacing.md) }]}>
                            <TouchableOpacity onPress={() => setCityModalVisible(false)}>
                                <ChevronLeft size={24} color={Colors.black} />
                            </TouchableOpacity>
                            <Text style={styles.modalHeaderTitle}>Şehir Seçin</Text>
                            <View style={{ width: 24 }} />
                        </View>

                        <View style={styles.modalSearchContainer}>
                            <Search size={20} color={Colors.gray[400]} />
                            <TextInput
                                style={styles.modalSearchInput}
                                placeholder="Şehir ara (Örn: İstanbul)"
                                value={citySearchQuery}
                                onChangeText={setCitySearchQuery}
                                autoFocus
                            />
                        </View>

                        <FlatList
                            data={TURKISH_CITIES.filter(c => c.name.toLowerCase().includes(citySearchQuery.toLowerCase()))}
                            keyExtractor={(item) => item.name}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={styles.cityItem}
                                    onPress={() => {
                                        setSelectedCity(item.name);
                                        setCityModalVisible(false);
                                        setCitySearchQuery('');
                                    }}
                                >
                                    <Text style={[styles.cityItemText, selectedCity === item.name && styles.activeCityItemText]}>
                                        {item.name}
                                    </Text>
                                    {selectedCity === item.name && <CheckCircle2 size={20} color={Colors.success} />}
                                </TouchableOpacity>
                            )}
                            ItemSeparatorComponent={() => <View style={styles.modalDivider} />}
                        />
                    </SafeAreaView>
                </Modal>
            </KeyboardAvoidingView>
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
    stepContainer: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.gray[100],
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.black,
    },
    scrollContent: {
        padding: Spacing.lg,
    },
    sectionTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: Colors.black,
        marginBottom: Spacing.lg,
    },
    label: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.gray[700],
        marginBottom: Spacing.xs,
        marginTop: Spacing.md,
    },
    input: {
        backgroundColor: Colors.gray[50],
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        fontSize: 16,
        color: Colors.black,
        borderWidth: 1,
        borderColor: Colors.gray[200],
        marginBottom: Spacing.sm,
    },
    textArea: {
        height: 100,
        textAlignVertical: 'top',
    },
    imageScroll: {
        marginTop: Spacing.sm,
        marginBottom: Spacing.md,
    },
    addImageButton: {
        width: 80,
        height: 80,
        borderRadius: BorderRadius.md,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: Colors.gray[300],
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Spacing.sm,
    },
    addImageText: {
        fontSize: 10,
        color: Colors.gray[400],
        marginTop: 4,
    },
    imagePreviewContainer: {
        position: 'relative',
        marginRight: Spacing.sm,
    },
    imagePreview: {
        width: 80,
        height: 80,
        borderRadius: BorderRadius.md,
    },
    removeImageButton: {
        position: 'absolute',
        top: -4,
        right: -4,
        backgroundColor: Colors.error,
        borderRadius: 10,
        padding: 2,
    },
    featureInputRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    addButton: {
        width: 50,
        height: 50,
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.md,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: Spacing.sm,
    },
    chipsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: Spacing.sm,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.gray[100],
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: BorderRadius.full,
        marginRight: 8,
        marginBottom: 8,
    },
    chipText: {
        fontSize: 12,
        color: Colors.gray[700],
    },
    inputWithIcon: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.gray[50],
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.gray[200],
        height: 54,
        marginBottom: Spacing.md,
    },
    inputIcon: {
        flex: 1,
        marginLeft: Spacing.sm,
        fontSize: 16,
        color: Colors.black,
    },
    finalNote: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.success + '10',
        padding: Spacing.md,
        borderRadius: BorderRadius.lg,
        marginTop: Spacing.xl,
    },
    finalNoteText: {
        flex: 1,
        marginLeft: 12,
        fontSize: 13,
        color: Colors.success,
        fontWeight: '600',
    },
    autoLocationInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.gray[50],
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
        marginTop: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.gray[200],
    },
    autoLocationText: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.primary,
        marginLeft: 8,
    },
    sectionDescription: {
        fontSize: 14,
        color: Colors.gray[500],
        marginBottom: Spacing.md,
        lineHeight: 20,
    },
    footer: {
        padding: Spacing.lg,
        borderTopWidth: 1,
        borderTopColor: Colors.gray[100],
    },
    primaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.primary,
        paddingVertical: 16,
        borderRadius: BorderRadius.md,
        ...Shadows.md,
    },
    disabledButton: {
        backgroundColor: Colors.gray[300],
    },
    primaryButtonText: {
        color: Colors.white,
        fontSize: 18,
        fontWeight: '700',
        marginRight: 8,
    },
    citySelectorScroll: {
        marginBottom: Spacing.md,
    },
    citySelectorChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.gray[50],
        borderWidth: 1,
        borderColor: Colors.gray[200],
        marginRight: 8,
    },
    activeCitySelectorChip: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    citySelectorText: {
        fontSize: 14,
        color: Colors.gray[600],
    },
    activeCitySelectorText: {
        color: Colors.white,
        fontWeight: '600',
    },
    cityPickerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.gray[50],
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
        borderWidth: 1,
        borderColor: Colors.gray[200],
        marginBottom: Spacing.sm,
    },
    cityPickerButtonText: {
        fontSize: 16,
        color: Colors.black,
    },
    modalContainer: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.gray[100],
    },
    modalHeaderTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.black,
    },
    modalSearchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.gray[50],
        margin: Spacing.md,
        paddingHorizontal: Spacing.md,
        height: 50,
        borderRadius: BorderRadius.md,
        borderWidth: 1,
        borderColor: Colors.gray[200],
    },
    modalSearchInput: {
        flex: 1,
        marginLeft: Spacing.sm,
        fontSize: 16,
    },
    cityItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: Spacing.lg,
    },
    cityItemText: {
        fontSize: 16,
        color: Colors.black,
    },
    activeCityItemText: {
        color: Colors.primary,
        fontWeight: '700',
    },
    modalDivider: {
        height: 1,
        backgroundColor: Colors.gray[100],
        marginHorizontal: Spacing.md,
    },
});

export default EditListingScreen;
