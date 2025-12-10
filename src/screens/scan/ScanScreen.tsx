import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  Image,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Droplets,
  Camera,
  ImageIcon,
  Scan,
  Edit3,
  Info,
  CheckCircle2,
  Lightbulb,
  RefreshCw,
  X,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';

import { AppSizes } from '../../core/theme';
import { useColors } from '../../core/theme/useColors';
import { ProgressRing } from '../../components/ProgressRing';
import { BottleIcon } from '../../components/BottleIcon';
import { useChallengeStore } from '../../stores/challengeStore';
import { useEntryStore } from '../../stores/entryStore';
import { useBottleStore } from '../../stores/bottleStore';
import { bottlePresets, ScanResult } from '../../data/models';
import { analyzeBottleFill, formatFillLevel, getConfidenceLabel } from '../../core/utils/fillDetection';

const HYDRATION_PRESETS = [250, 500, 750, 1000];

export function ScanScreen() {
  const colors = useColors();
  const dailyProgress = useChallengeStore((s) => s.dailyProgress);
  const challenges = useChallengeStore((s) => s.challenges);
  const logEntry = useEntryStore((s) => s.logEntry);
  const isLogging = useEntryStore((s) => s.isLogging);
  const { volumeMl, presetId, hasBeenSet, setVolume, setCustomVolume, clearSettings } = useBottleStore();

  const [isScanMode, setIsScanMode] = useState(true);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [note, setNote] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customBottleVolume, setCustomBottleVolume] = useState('');
  
  const [scanAnimation] = useState(new Animated.Value(0));

  const progress = dailyProgress.length > 0 ? dailyProgress[0] : null;
  const challenge = challenges.length > 0 ? challenges[0] : null;

  useEffect(() => {
    if (scanResult) {
      Animated.spring(scanAnimation, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }).start();
    } else {
      scanAnimation.setValue(0);
    }
  }, [scanResult]);

  const handlePresetSelect = (amount: number) => {
    Haptics.selectionAsync();
    setSelectedAmount(amount);
    setCustomAmount('');
  };

  const handleBottlePresetSelect = async (preset: typeof bottlePresets[0]) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await setVolume(preset.volumeMl, preset.id);
    setShowCustomInput(false);
  };

  const handleCustomBottleSelect = () => {
    Haptics.selectionAsync();
    setShowCustomInput(true);
  };

  const handleCustomVolumeSubmit = async () => {
    const volume = parseInt(customBottleVolume, 10);
    if (volume > 0 && volume <= 5000) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await setCustomVolume(volume);
      setShowCustomInput(false);
      setCustomBottleVolume('');
    } else {
      Alert.alert('Invalid Volume', 'Please enter a volume between 1 and 5000 ml');
    }
  };

  const handleImagePick = async (useCamera: boolean) => {
    try {
      const result = useCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.8,
            allowsEditing: true,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.8,
            allowsEditing: true,
          });

      if (!result.canceled && result.assets[0]) {
        setSelectedImage(result.assets[0].uri);
        setScanResult(null);
        
        if (volumeMl) {
          await processImage(result.assets[0].uri);
        }
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const processImage = async (imageUri: string) => {
    if (!volumeMl) return;

    setIsScanning(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const result = await analyzeBottleFill(imageUri, volumeMl);
      setScanResult(result);
      setSelectedAmount(result.estimatedMl);
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Alert.alert('Scan Error', 'Failed to analyze the image. Please try again.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsScanning(false);
    }
  };

  const handleRescan = () => {
    if (selectedImage && volumeMl) {
      processImage(selectedImage);
    }
  };

  const handleSubmit = async () => {
    if (!challenge) return;
    
    const amount = selectedAmount || parseInt(customAmount, 10);
    if (!amount || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const success = await logEntry(
      challenge.id,
      amount,
      selectedImage ?? undefined,
      note || undefined
    );

    if (success) {
      Alert.alert('Success', `Logged ${amount} ml`);
      handleReset();
    }
  };

  const handleReset = () => {
    setSelectedAmount(null);
    setCustomAmount('');
    setNote('');
    setSelectedImage(null);
    setScanResult(null);
  };

  const handleChangeBottle = () => {
    Haptics.selectionAsync();
    clearSettings();
    setScanResult(null);
    setSelectedImage(null);
  };

  const canSubmit = (selectedAmount || parseInt(customAmount, 10) > 0) && !isLogging;
  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
            <Text style={styles.title}>Log Water</Text>
          {(selectedAmount || selectedImage) && (
            <TouchableOpacity onPress={handleReset}>
              <Text style={styles.resetText}>Reset</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Progress Card */}
        {progress && (
          <View style={styles.progressCard}>
            <ProgressRing
              progress={progress.percentage}
              size={48}
              strokeWidth={4}
              progressColor={colors.accent}
              backgroundColor={colors.accentMuted}
            />
            <View style={styles.progressInfo}>
              <Text style={styles.progressLabel}>Today's progress</Text>
              <View style={styles.progressValues}>
                <Text style={styles.progressCurrent}>{progress.currentAmount}</Text>
                <Text style={styles.progressGoal}> / {progress.dailyGoal} ml</Text>
              </View>
            </View>
            <Text style={styles.progressPercentage}>
              {Math.round(progress.percentage * 100)}%
            </Text>
          </View>
        )}

        {/* Mode Toggle */}
        <View style={styles.modeToggle}>
          <TouchableOpacity
            style={[styles.modeButton, isScanMode && styles.modeButtonActive]}
            onPress={() => {
              Haptics.selectionAsync();
              setIsScanMode(true);
            }}
          >
            <Scan size={18} color={isScanMode ? colors.accent : colors.textSecondary} />
            <Text style={[styles.modeButtonText, isScanMode && styles.modeButtonTextActive]}>
              Scan Bottle
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeButton, !isScanMode && styles.modeButtonActive]}
            onPress={() => {
              Haptics.selectionAsync();
              setIsScanMode(false);
            }}
          >
            <Edit3 size={18} color={!isScanMode ? colors.accent : colors.textSecondary} />
            <Text style={[styles.modeButtonText, !isScanMode && styles.modeButtonTextActive]}>
              Manual Entry
            </Text>
          </TouchableOpacity>
        </View>

        {isScanMode ? (
          <>
            {/* Bottle Volume Section */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Your Bottle</Text>
                {hasBeenSet && (
                  <TouchableOpacity onPress={handleChangeBottle}>
                    <Text style={styles.changeText}>Change</Text>
                  </TouchableOpacity>
                )}
              </View>

              {!hasBeenSet ? (
                <View style={styles.card}>
                  <View style={styles.infoRow}>
                    <Info size={16} color={colors.accent} />
                    <Text style={styles.infoText}>
                      Select your bottle size for accurate scanning
                    </Text>
                  </View>
                  
                  {showCustomInput ? (
                    <View style={styles.customVolumeSection}>
                      <View style={styles.customVolumeInputRow}>
                        <TextInput
                          style={styles.customVolumeInput}
                          placeholder="Enter volume"
                          placeholderTextColor={colors.textTertiary}
                          keyboardType="number-pad"
                          value={customBottleVolume}
                          onChangeText={setCustomBottleVolume}
                          autoFocus
                        />
                        <Text style={styles.customVolumeSuffix}>ml</Text>
                      </View>
                      <View style={styles.customVolumeButtons}>
                        <TouchableOpacity
                          style={styles.cancelButton}
                          onPress={() => {
                            setShowCustomInput(false);
                            setCustomBottleVolume('');
                          }}
                        >
                          <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.confirmButton} onPress={handleCustomVolumeSubmit}>
                          <Text style={styles.confirmButtonText}>Confirm</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.presetGrid}>
                      {bottlePresets.map((preset) => (
                        <TouchableOpacity
                          key={preset.id}
                          style={styles.bottlePreset}
                          onPress={() => handleBottlePresetSelect(preset)}
                        >
                          <BottleIcon variant={preset.id} size={36} color={colors.textSecondary} />
                          <Text style={styles.bottlePresetLabel}>{preset.label}</Text>
                          <Text style={styles.bottlePresetVolume}>{preset.displayVolume}</Text>
                        </TouchableOpacity>
                      ))}
                      <TouchableOpacity style={styles.bottlePreset} onPress={handleCustomBottleSelect}>
                        <BottleIcon variant="custom" size={36} color={colors.textSecondary} />
                        <Text style={styles.bottlePresetLabel}>Custom</Text>
                        <Text style={styles.bottlePresetVolume}>Any size</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ) : (
                <View style={styles.card}>
                  <View style={styles.selectedBottleRow}>
                    <BottleIcon variant={presetId || 'custom'} size={44} color={colors.textSecondary} />
                    <View style={styles.selectedBottleInfo}>
                      <Text style={styles.selectedBottleLabel}>
                        {bottlePresets.find((p) => p.id === presetId)?.label || 'Custom'}
                    </Text>
                      <Text style={styles.selectedBottleVolume}>
                      {volumeMl && volumeMl >= 1000 
                        ? `${(volumeMl / 1000).toFixed(2)}L capacity`
                        : `${volumeMl}ml capacity`}
                    </Text>
                  </View>
                    <CheckCircle2 size={22} color={colors.success} />
                  </View>
                </View>
              )}
            </View>

            {/* Scan Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Scan Your Bottle</Text>
              
              {!hasBeenSet && (
                <Text style={styles.warningText}>Please select your bottle size first</Text>
              )}

              <View style={styles.scanButtonsRow}>
                <TouchableOpacity
                  style={[styles.scanButton, styles.scanButtonPrimary, !hasBeenSet && styles.scanButtonDisabled]}
                  onPress={() => hasBeenSet && handleImagePick(true)}
                  disabled={!hasBeenSet}
                >
                  <View style={[styles.scanButtonIcon, styles.scanButtonIconPrimary]}>
                    <Camera size={26} color={hasBeenSet ? colors.accent : colors.textTertiary} />
                  </View>
                  <Text style={[styles.scanButtonTitle, !hasBeenSet && styles.scanButtonTitleDisabled]}>
                    Camera
                  </Text>
                  <Text style={styles.scanButtonSubtitle}>Take photo</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.scanButton, !hasBeenSet && styles.scanButtonDisabled]}
                  onPress={() => hasBeenSet && handleImagePick(false)}
                  disabled={!hasBeenSet}
                >
                  <View style={styles.scanButtonIcon}>
                    <ImageIcon size={26} color={hasBeenSet ? colors.textSecondary : colors.textTertiary} />
                  </View>
                  <Text style={[styles.scanButtonTitle, !hasBeenSet && styles.scanButtonTitleDisabled]}>
                    Gallery
                  </Text>
                  <Text style={styles.scanButtonSubtitle}>Choose photo</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.tipCard}>
                <Lightbulb size={16} color={colors.warning} />
                <Text style={styles.tipText}>
                  For best results, place your bottle against a plain background
                </Text>
              </View>
            </View>

            {/* Image Preview & Scan Result */}
            {selectedImage && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Scan Result</Text>
                  {!isScanning && (
                    <TouchableOpacity onPress={handleRescan} style={styles.rescanButton}>
                      <RefreshCw size={14} color={colors.accent} />
                      <Text style={styles.rescanText}>Rescan</Text>
                    </TouchableOpacity>
                  )}
                </View>
                
                <View style={styles.scanResultContainer}>
                  <Image source={{ uri: selectedImage }} style={styles.imagePreview} resizeMode="cover" />
                  
                  {isScanning && (
                    <View style={styles.scanningOverlay}>
                      <ActivityIndicator size="large" color={colors.accent} />
                      <Text style={styles.scanningText}>Analyzing water level...</Text>
                    </View>
                  )}

                  {scanResult && !isScanning && (
                    <Animated.View 
                      style={[
                        styles.resultOverlay,
                        {
                          opacity: scanAnimation,
                          transform: [
                            {
                              scale: scanAnimation.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.9, 1],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      <View style={styles.resultCard}>
                        <View style={styles.resultMain}>
                          <Text style={styles.resultAmount}>{scanResult.estimatedMl}</Text>
                          <Text style={styles.resultUnit}>ml</Text>
                        </View>
                        <Text style={styles.resultFillLevel}>{formatFillLevel(scanResult.fillRatio)}</Text>
                        <View style={styles.resultMeta}>
                          <Text style={styles.resultConfidence}>
                            {getConfidenceLabel(scanResult.confidence)} confidence
                          </Text>
                          <View style={styles.fillBar}>
                            <View style={[styles.fillBarProgress, { width: `${scanResult.fillRatio * 100}%` }]} />
                          </View>
                        </View>
                      </View>
                    </Animated.View>
                  )}
                </View>

                {scanResult && !isScanning && (
                  <View style={styles.adjustmentSection}>
                    <Text style={styles.adjustmentLabel}>Adjust if needed</Text>
                    <View style={styles.adjustmentButtons}>
                      {[-50, -25, 25, 50].map((adjustment) => (
                        <TouchableOpacity
                          key={adjustment}
                          style={styles.adjustmentButton}
                          onPress={() => {
                            const newAmount = Math.max(0, (selectedAmount || 0) + adjustment);
                            setSelectedAmount(newAmount);
                            Haptics.selectionAsync();
                          }}
                        >
                          <Text style={styles.adjustmentButtonText}>
                            {adjustment > 0 ? `+${adjustment}` : adjustment}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            )}
          </>
        ) : (
          <>
            {/* Manual Amount Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Amount</Text>
              <View style={styles.presetsRow}>
                {HYDRATION_PRESETS.map((amount) => (
                  <TouchableOpacity
                    key={amount}
                    style={[styles.presetButton, selectedAmount === amount && styles.presetButtonActive]}
                    onPress={() => handlePresetSelect(amount)}
                  >
                    <Text
                      style={[styles.presetButtonText, selectedAmount === amount && styles.presetButtonTextActive]}
                    >
                      {amount} ml
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.customInputContainer}>
                <TextInput
                  style={styles.customInput}
                  placeholder="Custom amount"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="number-pad"
                  value={customAmount}
                  onChangeText={(text) => {
                    setCustomAmount(text);
                    setSelectedAmount(null);
                  }}
                />
                <Text style={styles.customInputSuffix}>ml</Text>
              </View>
            </View>

            {/* Photo Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Photo (Optional)</Text>
              {selectedImage ? (
                <View style={styles.imagePreviewContainer}>
                  <Image source={{ uri: selectedImage }} style={styles.imagePreviewSmall} resizeMode="cover" />
                  <TouchableOpacity style={styles.removeImageButton} onPress={() => setSelectedImage(null)}>
                    <X size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.photoButtonsRow}>
                  <TouchableOpacity style={styles.photoButton} onPress={() => handleImagePick(true)}>
                    <Camera size={24} color={colors.accent} />
                    <Text style={styles.photoButtonText}>Camera</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.photoButton} onPress={() => handleImagePick(false)}>
                    <ImageIcon size={24} color={colors.accent} />
                    <Text style={styles.photoButtonText}>Gallery</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </>
        )}

        {/* Note Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Note (Optional)</Text>
          <View style={styles.noteInputContainer}>
            <TextInput
              style={styles.noteInput}
              placeholder="Add a note..."
              placeholderTextColor={colors.textTertiary}
              multiline
              numberOfLines={2}
              value={note}
              onChangeText={setNote}
            />
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={!canSubmit}
        >
          <Droplets size={18} color={canSubmit ? '#FFFFFF' : colors.textTertiary} />
          <Text style={[styles.submitButtonText, !canSubmit && styles.submitButtonTextDisabled]}>
            {canSubmit ? `Log ${selectedAmount || customAmount || 0} ml` : 'Select or scan amount'}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ReturnType<typeof import('../../core/theme/useColors').useColors>) =>
  StyleSheet.create({
  container: {
    flex: 1,
      backgroundColor: colors.backgroundSecondary,
  },
  scrollContent: {
      paddingHorizontal: AppSizes.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: AppSizes.sm,
      marginBottom: AppSizes.lg,
  },
  title: {
    fontSize: AppSizes.fontXxxl,
    fontWeight: '700',
      color: colors.textPrimary,
  },
  resetText: {
      fontSize: AppSizes.fontMd,
      color: colors.accent,
  },

    // Progress Card
  progressCard: {
    flexDirection: 'row',
    alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusLg,
    padding: AppSizes.md,
      marginBottom: AppSizes.lg,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
  },
  progressInfo: {
    flex: 1,
    marginLeft: AppSizes.md,
  },
  progressLabel: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
  },
  progressValues: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  progressCurrent: {
      fontSize: AppSizes.fontXl,
      fontWeight: '600',
      color: colors.accent,
  },
  progressGoal: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
  },
  progressPercentage: {
      fontSize: AppSizes.fontLg,
      fontWeight: '600',
      color: colors.accent,
  },

    // Mode Toggle
  modeToggle: {
    flexDirection: 'row',
      backgroundColor: colors.surface,
    borderRadius: AppSizes.radiusMd,
    padding: AppSizes.xs,
      marginBottom: AppSizes.lg,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: AppSizes.sm,
    borderRadius: AppSizes.radiusSm,
    gap: AppSizes.sm,
  },
  modeButtonActive: {
      backgroundColor: colors.accentMuted,
  },
  modeButtonText: {
      fontSize: AppSizes.fontMd,
      fontWeight: '500',
      color: colors.textSecondary,
  },
  modeButtonTextActive: {
      color: colors.accent,
      fontWeight: '600',
  },

    // Sections
  section: {
      marginBottom: AppSizes.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: AppSizes.sm,
  },
    sectionTitle: {
      fontSize: AppSizes.fontXl,
    fontWeight: '600',
      color: colors.textPrimary,
    marginBottom: AppSizes.sm,
  },
  changeText: {
      fontSize: AppSizes.fontMd,
      color: colors.accent,
  },

    // Card
    card: {
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusLg,
    padding: AppSizes.md,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSizes.sm,
    marginBottom: AppSizes.md,
  },
  infoText: {
    flex: 1,
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: AppSizes.sm,
  },
  bottlePreset: {
    width: '23%',
      backgroundColor: colors.backgroundSecondary,
      borderRadius: AppSizes.radiusMd,
    padding: AppSizes.sm,
    alignItems: 'center',
      minHeight: 90,
  },
  bottlePresetLabel: {
      fontSize: AppSizes.fontSm,
    fontWeight: '600',
      color: colors.textPrimary,
    marginTop: AppSizes.xs,
  },
  bottlePresetVolume: {
      fontSize: AppSizes.fontXs,
      color: colors.textSecondary,
    marginTop: 2,
  },
  customVolumeSection: {
    gap: AppSizes.md,
  },
  customVolumeInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
      backgroundColor: colors.backgroundSecondary,
      borderRadius: AppSizes.radiusMd,
      paddingHorizontal: AppSizes.md,
  },
  customVolumeInput: {
    flex: 1,
      fontSize: AppSizes.fontLg,
      color: colors.textPrimary,
      paddingVertical: AppSizes.md,
  },
  customVolumeSuffix: {
    fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
  },
  customVolumeButtons: {
    flexDirection: 'row',
    gap: AppSizes.sm,
  },
  cancelButton: {
    flex: 1,
      backgroundColor: colors.backgroundSecondary,
      borderRadius: AppSizes.radiusMd,
      padding: AppSizes.md,
    alignItems: 'center',
  },
  cancelButtonText: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
  },
  confirmButton: {
    flex: 1,
      backgroundColor: colors.accent,
      borderRadius: AppSizes.radiusMd,
      padding: AppSizes.md,
    alignItems: 'center',
  },
  confirmButtonText: {
      fontSize: AppSizes.fontMd,
    fontWeight: '600',
      color: '#FFFFFF',
  },
    selectedBottleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSizes.md,
  },
    selectedBottleInfo: {
    flex: 1,
  },
    selectedBottleLabel: {
      fontSize: AppSizes.fontLg,
    fontWeight: '600',
      color: colors.textPrimary,
  },
    selectedBottleVolume: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
      marginTop: 2,
  },
  warningText: {
      fontSize: AppSizes.fontMd,
      color: colors.warning,
    marginBottom: AppSizes.sm,
  },
  scanButtonsRow: {
    flexDirection: 'row',
    gap: AppSizes.sm,
  },
  scanButton: {
    flex: 1,
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusLg,
    padding: AppSizes.lg,
    alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
  },
  scanButtonPrimary: {
      backgroundColor: colors.accentMuted,
  },
  scanButtonDisabled: {
    opacity: 0.5,
  },
  scanButtonIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
      backgroundColor: colors.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: AppSizes.md,
  },
  scanButtonIconPrimary: {
      backgroundColor: colors.accentMuted,
  },
  scanButtonTitle: {
      fontSize: AppSizes.fontLg,
    fontWeight: '600',
      color: colors.textPrimary,
  },
  scanButtonTitleDisabled: {
      color: colors.textTertiary,
  },
  scanButtonSubtitle: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
    marginTop: AppSizes.xs,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
      backgroundColor: colors.warningMuted,
    borderRadius: AppSizes.radiusMd,
    padding: AppSizes.md,
    marginTop: AppSizes.md,
    gap: AppSizes.sm,
  },
  tipText: {
    flex: 1,
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
  },
  rescanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSizes.xs,
  },
  rescanText: {
      fontSize: AppSizes.fontMd,
      color: colors.accent,
  },
  scanResultContainer: {
    position: 'relative',
      borderRadius: AppSizes.radiusLg,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: 240,
  },
  scanningOverlay: {
    ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: AppSizes.md,
  },
  scanningText: {
      fontSize: AppSizes.fontMd,
      color: '#FFFFFF',
  },
  resultOverlay: {
    position: 'absolute',
    bottom: AppSizes.md,
    left: AppSizes.md,
    right: AppSizes.md,
  },
  resultCard: {
      backgroundColor: colors.surface,
    borderRadius: AppSizes.radiusMd,
    padding: AppSizes.md,
  },
  resultMain: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  resultAmount: {
    fontSize: 36,
    fontWeight: '700',
      color: colors.accent,
  },
  resultUnit: {
    fontSize: AppSizes.fontLg,
      color: colors.accent,
    marginLeft: AppSizes.xs,
  },
  resultFillLevel: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
    textAlign: 'center',
    marginTop: AppSizes.xs,
  },
  resultMeta: {
    marginTop: AppSizes.sm,
    alignItems: 'center',
  },
  resultConfidence: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
    marginBottom: AppSizes.xs,
  },
  fillBar: {
    width: '100%',
    height: 4,
      backgroundColor: colors.surfaceBorder,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fillBarProgress: {
    height: '100%',
      backgroundColor: colors.accent,
    borderRadius: 2,
  },
  adjustmentSection: {
    marginTop: AppSizes.md,
      backgroundColor: colors.surface,
    borderRadius: AppSizes.radiusMd,
      padding: AppSizes.md,
  },
  adjustmentLabel: {
      fontSize: AppSizes.fontSm,
      color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: AppSizes.sm,
  },
  adjustmentButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: AppSizes.sm,
  },
  adjustmentButton: {
      paddingHorizontal: AppSizes.lg,
    paddingVertical: AppSizes.sm,
      backgroundColor: colors.backgroundSecondary,
      borderRadius: AppSizes.radiusMd,
  },
  adjustmentButtonText: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
      fontWeight: '500',
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: AppSizes.sm,
  },
  presetButton: {
      backgroundColor: colors.surface,
    borderRadius: AppSizes.radiusMd,
    paddingHorizontal: AppSizes.lg,
    paddingVertical: AppSizes.md,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
  },
  presetButtonActive: {
      backgroundColor: colors.accentMuted,
  },
  presetButtonText: {
    fontSize: AppSizes.fontMd,
    fontWeight: '600',
      color: colors.textSecondary,
  },
  presetButtonTextActive: {
      color: colors.accent,
  },
  customInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
      backgroundColor: colors.surface,
    borderRadius: AppSizes.radiusMd,
    marginTop: AppSizes.md,
      paddingHorizontal: AppSizes.md,
  },
  customInput: {
    flex: 1,
      fontSize: AppSizes.fontLg,
      color: colors.textPrimary,
      paddingVertical: AppSizes.md,
  },
  customInputSuffix: {
    fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
  },
  photoButtonsRow: {
    flexDirection: 'row',
    gap: AppSizes.sm,
  },
  photoButton: {
    flex: 1,
      backgroundColor: colors.surface,
      borderRadius: AppSizes.radiusLg,
    padding: AppSizes.lg,
    alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
  },
  photoButtonText: {
      fontSize: AppSizes.fontMd,
      color: colors.textSecondary,
    marginTop: AppSizes.sm,
  },
  imagePreviewContainer: {
    position: 'relative',
  },
  imagePreviewSmall: {
    width: '100%',
    height: 160,
      borderRadius: AppSizes.radiusLg,
  },
  removeImageButton: {
    position: 'absolute',
    top: AppSizes.sm,
    right: AppSizes.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
      backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  noteInputContainer: {
      backgroundColor: colors.surface,
    borderRadius: AppSizes.radiusMd,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
  },
  noteInput: {
      fontSize: AppSizes.fontLg,
      color: colors.textPrimary,
    padding: AppSizes.md,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  submitButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
      backgroundColor: colors.accent,
    borderRadius: AppSizes.radiusMd,
    paddingVertical: AppSizes.md,
    gap: AppSizes.sm,
  },
  submitButtonDisabled: {
      backgroundColor: colors.surfaceBorder,
  },
  submitButtonText: {
      fontSize: AppSizes.fontLg,
    fontWeight: '600',
      color: '#FFFFFF',
  },
  submitButtonTextDisabled: {
      color: colors.textTertiary,
  },
});
