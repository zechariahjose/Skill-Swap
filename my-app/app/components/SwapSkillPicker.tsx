import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Theme } from '../../src/constants/Theme';
import { useTheme } from '../../src/context/ThemeContext';
import { Skill } from '../../src/types';

interface SwapSkillPickerProps {
  visible: boolean;
  offeredSkills: Skill[];
  requestedSkill: Skill | null;
  onSelect: (skill: Skill) => void;
  onClose: () => void;
}

export default function SwapSkillPicker({
  visible,
  offeredSkills,
  requestedSkill,
  onSelect,
  onClose,
}: SwapSkillPickerProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close skill selection"
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.eyebrow}>YOUR OFFER</Text>
          <Text style={styles.title}>Choose a skill to offer</Text>
          <Text style={styles.description}>
            Pick which skill you want to exchange for {requestedSkill?.title ?? 'this skill'}.
          </Text>

          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {offeredSkills.map((skill) => (
              <TouchableOpacity
                key={skill.id}
                onPress={() => onSelect(skill)}
                accessibilityRole="button"
                accessibilityLabel={`Offer ${skill.title}, ${skill.category}`}
                style={styles.skillOption}
                activeOpacity={0.75}
              >
                <View style={styles.skillCopy}>
                  <Text style={styles.skillTitle} numberOfLines={2}>{skill.title}</Text>
                  <Text style={styles.skillCategory}>{skill.category}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            style={styles.cancelButton}
            activeOpacity={0.75}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const getStyles = (colors: typeof import('../../src/constants/Colors').Colors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: 'rgba(20, 19, 18, 0.48)',
    },
    sheet: {
      maxHeight: '82%',
      paddingHorizontal: Theme.spacing.lg,
      paddingTop: 12,
      paddingBottom: 28,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      backgroundColor: colors.background,
    },
    handle: {
      width: 40,
      height: 4,
      alignSelf: 'center',
      borderRadius: 2,
      marginBottom: 20,
      backgroundColor: colors.border,
    },
    eyebrow: {
      color: colors.muted,
      fontFamily: 'Nunito_700Bold',
      fontSize: 10,
      letterSpacing: 1.5,
      marginBottom: 7,
    },
    title: {
      color: colors.ink,
      fontFamily: 'DMSerifDisplay_400Regular',
      fontSize: 26,
      lineHeight: 32,
    },
    description: {
      color: colors.muted,
      fontFamily: 'Nunito_400Regular',
      fontSize: 13,
      lineHeight: 19,
      marginTop: 5,
      marginBottom: 18,
    },
    list: {
      flexShrink: 1,
    },
    listContent: {
      gap: 10,
      paddingBottom: 4,
    },
    skillOption: {
      minHeight: 66,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 14,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      backgroundColor: colors.surface,
    },
    skillCopy: {
      flex: 1,
    },
    skillTitle: {
      color: colors.ink,
      fontFamily: 'Nunito_700Bold',
      fontSize: 15,
    },
    skillCategory: {
      color: colors.muted,
      fontFamily: 'Nunito_400Regular',
      fontSize: 12,
      marginTop: 3,
    },
    cancelButton: {
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: Theme.borderRadius.full,
      marginTop: 14,
      backgroundColor: colors.softSurface,
    },
    cancelText: {
      color: colors.body,
      fontFamily: 'Nunito_700Bold',
      fontSize: 14,
    },
  });
