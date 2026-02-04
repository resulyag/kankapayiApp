import React, { useState } from 'react';
import { View, StyleSheet, Dimensions, Text, TouchableOpacity } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { Colors, BorderRadius, Spacing, Shadows } from '../constants/theme';
import { Coordinates } from '../types';
import { MapPin } from 'lucide-react-native';

interface LocationPickerProps {
    initialLocation?: Coordinates;
    onLocationSelect: (coords: Coordinates, city?: string, district?: string) => void;
}

export const LocationPicker: React.FC<LocationPickerProps> = ({ initialLocation, onLocationSelect }) => {
    const [selectedLocation, setSelectedLocation] = useState<Coordinates | null>(initialLocation || null);

    React.useEffect(() => {
        (async () => {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') return;

            let location = await Location.getCurrentPositionAsync({});
            if (!selectedLocation) {
                const coords = {
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                };
                setSelectedLocation(coords);
            }
        })();
    }, []);

    const handlePress = async (e: any) => {
        const coords = e.nativeEvent.coordinate;
        setSelectedLocation(coords);

        try {
            const [address] = await Location.reverseGeocodeAsync(coords);
            if (address) {
                // In Turkey: region is usually Province (İstanbul), 
                // city/subregion is usually District (Bağcılar)
                const city = address.region || address.city || '';
                const district = address.city !== address.region ? address.city || address.subregion : address.subregion || '';
                onLocationSelect(coords, city, district || '');
            } else {
                onLocationSelect(coords);
            }
        } catch (error) {
            onLocationSelect(coords);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.helpText}>Haritaya dokunarak tam konumu işaretleyin</Text>
            <View style={styles.mapContainer}>
                <MapView
                    style={styles.map}
                    initialRegion={{
                        latitude: selectedLocation?.latitude || 41.0082,
                        longitude: selectedLocation?.longitude || 28.9784,
                        latitudeDelta: 0.01,
                        longitudeDelta: 0.01,
                    }}
                    onPress={handlePress}
                >
                    {selectedLocation && (
                        <Marker coordinate={selectedLocation}>
                            <View style={styles.markerContainer}>
                                <MapPin size={32} color={Colors.primary} fill={Colors.white} />
                            </View>
                        </Marker>
                    )}
                </MapView>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginVertical: Spacing.md,
    },
    helpText: {
        fontSize: 12,
        color: Colors.gray[500],
        marginBottom: Spacing.sm,
        fontStyle: 'italic',
    },
    mapContainer: {
        height: 350,
        width: '100%',
        borderRadius: BorderRadius.lg,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: Colors.gray[200],
        ...Shadows.sm,
    },
    map: {
        ...StyleSheet.absoluteFillObject,
    },
    markerContainer: {
        alignItems: 'center',
        justifyContent: 'center',
    },
});
