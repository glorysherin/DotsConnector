import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@DotsConnector:hapticsEnabled';

/**
 * HapticsManager - Provides tactile feedback for game events
 *
 * Haptic Types:
 * - Impact: Physical tap feeling (light, medium, heavy)
 * - Notification: Status feedback (success, warning, error)
 * - Selection: Subtle selection feedback
 */
class HapticsManager {
  constructor() {
    this.isEnabled = true;
    this.isInitialized = false;
  }

  /**
   * Initialize - load preference
   */
  async init() {
    if (this.isInitialized) return;

    try {
      const savedPref = await AsyncStorage.getItem(STORAGE_KEY);
      if (savedPref !== null) {
        this.isEnabled = savedPref === 'true';
      }
      this.isInitialized = true;
    } catch (e) {
      console.error('HapticsManager init error:', e);
    }
  }

  /**
   * Play pop haptic (path extend) - light tap
   */
  playPop() {
    if (!this.isEnabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  /**
   * Play success haptic (path complete) - medium tap
   */
  playSuccess() {
    if (!this.isEnabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }

  /**
   * Play win haptic (level complete) - success notification
   */
  playWin() {
    if (!this.isEnabled) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  /**
   * Play click haptic (button press) - selection feedback
   */
  playClick() {
    if (!this.isEnabled) return;
    Haptics.selectionAsync();
  }

  /**
   * Toggle haptics on/off
   */
  async toggle() {
    this.isEnabled = !this.isEnabled;
    await AsyncStorage.setItem(STORAGE_KEY, this.isEnabled.toString());

    // Give feedback when turning on
    if (this.isEnabled) {
      this.playClick();
    }
    return this.isEnabled;
  }

  /**
   * Set haptics enabled state
   */
  async setEnabled(enabled) {
    this.isEnabled = enabled;
    await AsyncStorage.setItem(STORAGE_KEY, enabled.toString());
  }

  /**
   * Get current enabled state
   */
  getEnabled() {
    return this.isEnabled;
  }

  /**
   * Release (no-op for haptics, kept for API compatibility)
   */
  release() {
    // No cleanup needed for haptics
  }
}

// Export singleton instance (keeping same name for compatibility)
export default new HapticsManager();
