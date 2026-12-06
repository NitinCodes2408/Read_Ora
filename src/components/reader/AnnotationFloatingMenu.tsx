import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, BorderRadius } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';
import { useAppTheme } from '@/context/ThemeContext';
import { HIGHLIGHT_COLORS } from '@/types';

interface AnnotationFloatingMenuProps {
  visible: boolean;
  selectedText: string;
  onApplyHighlight: (color: string) => void;
  onApplyUnderline: (color: string) => void;
  onDismiss: () => void;
}

export const AnnotationFloatingMenu: React.FC<AnnotationFloatingMenuProps> = ({
  visible,
  selectedText,
  onApplyHighlight,
  onApplyUnderline,
  onDismiss,
}) => {
  const { theme } = useAppTheme();

  if (!visible || !selectedText.trim()) return null;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.bg.surface,
            borderColor: theme.accent.border,
          },
        ]}
      >
        <View style={[styles.titleRow, { borderBottomColor: theme.bg.border }]}>
          <Text style={[styles.snippetText, { color: theme.text.secondary }]} numberOfLines={1}>
            {`"${selectedText.trim()}"`}
          </Text>
          <Pressable onPress={onDismiss} hitSlop={8} style={styles.closeBtn}>
            <Ionicons name="close" size={16} color={theme.text.secondary} />
          </Pressable>
        </View>

        <View style={styles.actionsRow}>
          <View style={styles.colorsRow}>
            {HIGHLIGHT_COLORS.map((c) => (
              <Pressable
                key={c.name}
                style={[styles.colorDot, { backgroundColor: c.hex }]}
                onPress={() => onApplyHighlight(c.hex)}
                accessibilityLabel={`Highlight in ${c.name}`}
              />
            ))}
          </View>

          <View style={[styles.separator, { backgroundColor: theme.bg.border }]} />

          <Pressable
            style={[styles.actionBtn, { backgroundColor: theme.accent.glow }]}
            onPress={() => onApplyUnderline('#F5D061')}
            accessibilityLabel="Underline selected text"
          >
            <Ionicons name="remove-outline" size={18} color={theme.accent.primary} />
            <Text style={[styles.actionBtnText, { color: theme.accent.primary }]}>
              Underline
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 84,
    left: Spacing.md,
    right: Spacing.md,
    alignItems: 'center',
    zIndex: 9999,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
    paddingBottom: 4,
    borderBottomWidth: 1,
  },
  snippetText: {
    flex: 1,
    fontSize: FontSize.xs,
    fontStyle: 'italic',
    marginRight: Spacing.xs,
  },
  closeBtn: {
    padding: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  colorsRow: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  separator: {
    width: 1,
    height: 20,
    marginHorizontal: Spacing.xs,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  actionBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semiBold,
  },
});
