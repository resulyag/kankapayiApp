import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';

const PRIMARY_WIDTH = 800;
const PRIMARY_QUALITY = 0.35;
const SECONDARY_WIDTH = 640;
const SECONDARY_QUALITY = 0.25;
const MAX_BYTES = 1_500_000; // ~1.5MB

export const compressForUpload = async (uri: string): Promise<string> => {
    const primary = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: PRIMARY_WIDTH } }],
        { compress: PRIMARY_QUALITY, format: ImageManipulator.SaveFormat.JPEG }
    );

    const info = await FileSystem.getInfoAsync(primary.uri, { size: true });
    if (info.exists && info.size && info.size > MAX_BYTES) {
        const secondary = await ImageManipulator.manipulateAsync(
            uri,
            [{ resize: { width: SECONDARY_WIDTH } }],
            { compress: SECONDARY_QUALITY, format: ImageManipulator.SaveFormat.JPEG }
        );
        return secondary.uri;
    }

    return primary.uri;
};
