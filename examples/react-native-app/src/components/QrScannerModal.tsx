import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { File } from 'expo-file-system';
import { colors, radii, spacing } from '../theme';
import { Button } from './ui';
import { FullScreenModal } from './common';
import { t } from '../i18n';
import { decodeQrFromBase64Jpeg } from '../qrDecode';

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
  const [cameraReady, setCameraReady] = useState(false);
  const cameraRef = useRef<CameraView | null>(null);
  const handledRef = useRef(false);
  const requestedRef = useRef(false);
  const busyRef = useRef(false);
  const onScannedRef = useRef(onScanned);
  onScannedRef.current = onScanned;

  useEffect(() => {
    if (!visible) {
      handledRef.current = false;
      requestedRef.current = false;
      setCameraReady(false);
      return;
    }
    if (permission && !permission.granted && permission.canAskAgain && !requestedRef.current) {
      requestedRef.current = true;
      void requestPermission();
    }
  }, [visible, permission, requestPermission]);

  useEffect(() => {
    if (!visible || !permission?.granted || !cameraReady) return;
    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout> | null = null;

    function schedule() {
      if (cancelled || handledRef.current) return;
      timeout = setTimeout(() => void scan(), 400);
    }

    async function scan() {
      if (cancelled || handledRef.current) return;
      const camera = cameraRef.current;
      if (!camera || busyRef.current) {
        schedule();
        return;
      }
      busyRef.current = true;
      let photoUri: string | undefined;
      try {
        const photo = await camera.takePictureAsync({
          base64: true,
          quality: 0.6,
          exif: false,
          shutterSound: false,
        });
        photoUri = photo.uri;
        if (!cancelled && !handledRef.current && photo.base64) {
          const data = decodeQrFromBase64Jpeg(photo.base64);
          if (data) {
            handledRef.current = true;
            onScannedRef.current(data);
            return;
          }
        }
      } catch {
        // Keep trying while the camera warms up or the frame is temporarily unavailable.
      } finally {
        busyRef.current = false;
        if (photoUri) {
          try {
            new File(photoUri).delete();
          } catch {
            // Cache cleanup is best effort.
          }
        }
      }
      schedule();
    }

    schedule();
    return () => {
      cancelled = true;
      if (timeout) clearTimeout(timeout);
    };
  }, [visible, permission?.granted, cameraReady]);

  return (
    <FullScreenModal
      visible={visible}
      title={t('qr_scan_title')}
      subtitle={t('qr_scan_subtitle')}
      onClose={onClose}
      scroll={false}
      contentStyle={styles.modalContent}
      footer={<Button label={t('common_close')} tone="secondary" onPress={onClose} />}
    >
      {!visible ? (
        <View style={styles.center} />
      ) : !permission ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.silver} />
          <Text style={styles.hint}>{t('qr_camera_preparing')}</Text>
        </View>
      ) : !permission.granted ? (
        <View style={styles.center}>
          <Text style={styles.title}>{t('qr_camera_permission_title')}</Text>
          <Text style={styles.hint}>{t('qr_camera_permission_body')}</Text>
          {permission.canAskAgain ? (
            <Button
              label={t('qr_camera_allow')}
              tone="primary"
              onPress={() => void requestPermission()}
              style={styles.permissionButton}
            />
          ) : (
            <Text style={styles.hint}>{t('qr_camera_permission_settings')}</Text>
          )}
        </View>
      ) : (
        <View style={styles.cameraWrap}>
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            pictureSize="640x480"
            animateShutter={false}
            onCameraReady={() => setCameraReady(true)}
          />
          <View pointerEvents="none" style={styles.overlay}>
            <View style={styles.frame} />
            {cameraReady ? (
              <Text style={styles.overlayText}>{t('qr_camera_overlay')}</Text>
            ) : (
              <View style={styles.preparingRow}>
                <ActivityIndicator color={colors.silver} />
                <Text style={styles.overlayText}>{t('qr_camera_preparing')}</Text>
              </View>
            )}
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
  preparingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
