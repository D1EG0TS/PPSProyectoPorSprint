import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Platform, Pressable } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import Animated, { 
  useAnimatedStyle, 
  withSpring, 
  useSharedValue,
  FadeIn
} from 'react-native-reanimated';
import { Category } from '../../services/productService';
import { Colors } from '../../constants/Colors';
import { useTheme } from 'react-native-paper';

interface CategorySidebarProps {
  categories: Category[];
  selectedCategory?: number;
  selectedSubCategory?: number;
  onSelectCategory: (id?: number) => void;
  onSelectSubCategory: (id?: number) => void;
}

const SelectionPill = ({ active }: { active: boolean }) => {
  const width = useSharedValue(active ? 3 : 0);
  const opacity = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    width.value = withSpring(active ? 3 : 0, { damping: 15 });
    opacity.value = withSpring(active ? 1 : 0, { damping: 15 });
  }, [active]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: width.value,
    opacity: opacity.value,
    height: '60%',
    backgroundColor: Colors.primary,
    borderRadius: 2,
    position: 'absolute',
    left: -4,
  }));

  return <Animated.View style={animatedStyle} />;
};

export const CategorySidebar = ({ 
  categories, 
  selectedCategory, 
  selectedSubCategory, 
  onSelectCategory, 
  onSelectSubCategory 
}: CategorySidebarProps) => {
  const [expandedCategories, setExpandedCategories] = useState<number[]>([]);
  const theme = useTheme();

  const toggleExpand = (id: number) => {
    if (expandedCategories.includes(id)) {
      setExpandedCategories(expandedCategories.filter(c => c !== id));
    } else {
      setExpandedCategories([...expandedCategories, id]);
    }
  };

  const renderCategory = (category: Category) => {
    const isExpanded = expandedCategories.includes(category.id) || selectedCategory === category.id;
    const isSelected = selectedCategory === category.id && !selectedSubCategory;
    const subCategories = category.subcategories || [];

    return (
      <View key={category.id} style={styles.categoryItem}>
        <Pressable 
          style={({ pressed }) => [
            styles.categoryHeader, 
            isSelected && { backgroundColor: theme.dark ? 'rgba(238, 182, 0, 0.15)' : 'rgba(238, 182, 0, 0.12)' },
            pressed && { backgroundColor: theme.colors.surfaceVariant }
          ]}
          onPress={() => {
            onSelectCategory(category.id);
            if (subCategories.length > 0) {
              toggleExpand(category.id);
            }
          }}
        >
          <SelectionPill active={isSelected} />
          <Text 
            variant="bodyLarge" 
            style={[
              styles.categoryText, 
              isSelected ? { color: Colors.primary, fontWeight: '600' } : { color: theme.colors.onSurface }
            ]}
          >
            {category.name}
          </Text>
          {subCategories.length > 0 && (
            <IconButton 
              icon={isExpanded ? "chevron-down" : "chevron-right"} 
              size={18}
              iconColor={isSelected ? Colors.primary : theme.colors.onSurfaceVariant}
              style={styles.iconButton}
            />
          )}
        </Pressable>

        {isExpanded && subCategories.length > 0 && (
          <Animated.View entering={FadeIn.duration(300)} style={[styles.subCategoryList, { borderLeftColor: theme.colors.outlineVariant }]}>
            {subCategories.map(sub => {
              const subSelected = selectedSubCategory === sub.id;
              return (
                <Pressable
                  key={sub.id}
                  style={({ pressed }) => [
                    styles.subCategoryItem,
                    subSelected && { backgroundColor: theme.dark ? 'rgba(238, 182, 0, 0.1)' : 'rgba(238, 182, 0, 0.08)' },
                    pressed && { backgroundColor: theme.colors.surfaceVariant }
                  ]}
                  onPress={() => onSelectSubCategory(sub.id)}
                >
                  <SelectionPill active={subSelected} />
                  <Text 
                    variant="bodyMedium" 
                    style={[
                      styles.subCategoryText,
                      subSelected ? { color: theme.colors.onSurface, fontWeight: '600' } : { color: theme.colors.onSurfaceVariant }
                    ]}
                  >
                    {sub.name}
                  </Text>
                </Pressable>
              );
            })}
          </Animated.View>
        )}
      </View>
    );
  };

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
    >
      <Text variant="titleSmall" style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>CATEGORIES</Text>
      <Pressable 
        style={({ pressed }) => [
          styles.allProducts, 
          !selectedCategory && { backgroundColor: theme.dark ? 'rgba(238, 182, 0, 0.15)' : 'rgba(238, 182, 0, 0.12)' },
          pressed && { backgroundColor: theme.colors.surfaceVariant }
        ]}
        onPress={() => { onSelectCategory(undefined); onSelectSubCategory(undefined); }}
      >
        <SelectionPill active={!selectedCategory} />
        <Text style={[styles.categoryText, !selectedCategory ? { color: Colors.primary, fontWeight: '600' } : { color: theme.colors.onSurface }]}>
          All Products
        </Text>
      </Pressable>
      
      {categories.map(renderCategory)}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  categoryItem: {
    marginBottom: 4,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    position: 'relative',
  },
  categoryText: {
    fontSize: 15,
  },
  iconButton: {
    margin: 0,
  },
  subCategoryList: {
    marginLeft: 16,
    marginTop: 4,
    borderLeftWidth: 1,
    paddingLeft: 4,
  },
  subCategoryItem: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginVertical: 1,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  subCategoryText: {
    fontSize: 14,
  },
  allProducts: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 12,
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  }
});