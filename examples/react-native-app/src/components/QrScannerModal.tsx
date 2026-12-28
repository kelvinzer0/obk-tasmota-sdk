import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { colors, radii, spacing } from '../theme';
import { Button } from './ui';
import { FullScreenModal } from './common';

export function QrScannerModal({
  visible,
  onClose,
  onScanned,
}: {
  visible: boolean;
  onClose: () => void;
  onScanned: (data: string) => void;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const handledRef = useRef(false);
  const requestedRef = useRef(false);

  useEffect(() => {
    if (!visible) {
      handledRef.current = false;
      requestedRef.current = false;
      return;
    }
    if (permission && !permission.granted && permission.canAskAgain && !requestedRef.current) {
      requestedRef.current = true;
      void requestPermission();
    }
  }, [visible, permission, requestPermission]);

  return (
    <FullScreenModal
      visible={visible}
      title="Pindai QR Backup"
      subtitle="Arahkan kamera ke QR backup rumah dari tab Bagikan."
      onClose={onClose}
      scroll={false}
      contentStyle={styles.modalContent}
      footer={<Button label="Tutup" tone="secondary" onPress={onClose} />}
    >
      {!visible ? (
        <View style={styles.center} />
      ) : !permission ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.silver} />
          <Text style={styles.hint}>Menyiapkan kamera...</Text>
        </View>
      ) : !permission.granted ? (
        <View style={styles.center}>
          <Text style={styles.title}>Izin kamera diperlukan</Text>
          <Text style={styles.hint}>
            Kamera hanya dipakai untuk memindai QR backup rumah. Tidak ada gambar yang disimpan.
          </Text>
          {permission.canAskAgain ? (
            <Button
              label="Izinkan Kamera"
              tone="primary"
              onPress={() => void requestPermission()}
              style={styles.permissionButton}
            />
          ) : (
            <Text style={styles.hint}>Aktifkan izin kamera di Pengaturan aplikasi, lalu coba lagi.</Text>
          )}
        </View>
      ) : (
        <View style={styles.cameraWrap}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={
              handledRef.current
                ? undefined
                : ({ data }) => {
                    if (handledRef.current) return;
                    handledRef.current = true;
                    onScanned(data);
                  }
            }
          />
          <View pointerEvents="none" style={styles.overlay}>
            <View style={styles.frame} />
            <Text style={styles.overlayText}>Letakkan QR di dalam kotak</Text>
          </View>
        </View>
      )}
    </FullScreenModal>
  );
}

const styles = StyleSheet.create({
  modalContent: {
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  cameraWrap: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: colors.black,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  frame: {
    width: 240,
    height: 240,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.silverLight,
    backgroundColor: 'transparent',
  },
  overlayText: {
    color: colors.white,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    backgroundColor: colors.overlay,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  hint: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  permissionButton: {
    marginTop: spacing.sm,
    minWidth: 200,
  },
});
