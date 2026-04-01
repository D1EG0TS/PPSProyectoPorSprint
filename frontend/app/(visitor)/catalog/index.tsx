import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, Platform, Dimensions, TouchableOpacity, Image, Pressable } from 'react-native';
import { Text, Searchbar, ActivityIndicator, useTheme, Button } from 'react-native-paper';
import { useRouter } from 'expo-router';
import Animated, { 
  FadeIn, 
  FadeInDown, 
  Layout, 
  SlideInRight,
  useSharedValue,
  useAnimatedStyle,
  withTiming
} from 'react-native-reanimated';
import { useAuth } from '../../../hooks/useAuth';
import { Product, Category, getProducts, getCategories } from '../../../services/productService';
import { ProductCard } from '../../../components/products/ProductCard';
import { CategorySidebar } from '../../../components/catalog/CategorySidebar';
import { Colors } from '../../../constants/Colors';
import { USER_ROLES } from '../../../constants/roles';

const { width } = Dimensions.get('window');
const isDesktop = width > 768;

export default function CatalogScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(undefined);
  const [selectedSubCategory, setSelectedSubCategory] = useState<number | undefined>(undefined);
  
  const router = useRouter();
  const { user } = useAuth();
  const theme = useTheme();

  const searchBorderOpacity = useSharedValue(0);

  useEffect(() => {
    searchBorderOpacity.value = withTiming(isSearchFocused ? 1 : 0, { duration: 200 });
  }, [isSearchFocused]);

  const animatedSearchStyle = useAnimatedStyle(() => ({
    borderColor: Colors.primary,
    borderWidth: 2,
    borderRadius: 14,
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    opacity: searchBorderOpacity.value,
    pointerEvents: 'none',
  }));

  const loadData = async () => {
    try {
      setLoading(true);
      const [productsData, categoriesData] = await Promise.all([
        getProducts({ 
          search: searchQuery, 
          category_id: selectedSubCategory || selectedCategory,
        }),
        getCategories()
      ]);
      setProducts(productsData);
      setCategories(categoriesData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchQuery, selectedCategory, selectedSubCategory]);

  const numColumns = isDesktop ? 4 : 2;

  const renderHeader = () => (
    <Animated.View entering={FadeIn.duration(800)} style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.outlineVariant }]}>
      <View style={styles.headerContent}>
        <View style={styles.logoContainer}>
          <Text variant="headlineSmall" style={[styles.logoText, { color: theme.colors.onSurface }]}>EXPROOF</Text>
          <Text variant="labelSmall" style={[styles.logoSubtext, { color: theme.colors.onSurfaceVariant }]}>INDUSTRIAL TECHNOLOGY</Text>
        </View>

        <View style={styles.searchWrapper}>
          <View style={{ position: 'relative' }}>
            <Searchbar
              placeholder="Search products..."
              onChangeText={setSearchQuery}
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              style={[styles.searchBar, { backgroundColor: theme.colors.surfaceVariant }]}
              inputStyle={[styles.searchInput, { color: theme.colors.onSurface }]}
              iconColor={theme.colors.onSurfaceVariant}
              placeholderTextColor={theme.colors.onSurfaceVariant}
              elevation={0}
            />
            <Animated.View style={animatedSearchStyle} />
          </View>
        </View>

        <View style={styles.headerActions}>
          {user ? (
            <Button 
              mode="contained" 
              style={styles.adminButton}
              labelStyle={styles.adminButtonLabel}
              onPress={() => router.push('/(dashboard)')}
            >
              Dashboard
            </Button>
          ) : (
            <Button 
              mode="text" 
              textColor={theme.colors.onSurface}
              onPress={() => router.push('/login')}
            >
              Log In
            </Button>
          )}
        </View>
      </View>
    </Animated.View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {renderHeader()}
      
      <View style={styles.mainContent}>
        {isDesktop && (
          <Animated.View entering={SlideInRight.duration(600)} style={[styles.sidebarContainer, { borderRightColor: theme.colors.outlineVariant }]}>
            <CategorySidebar
              categories={categories}
              selectedCategory={selectedCategory}
              selectedSubCategory={selectedSubCategory}
              onSelectCategory={setSelectedCategory}
              onSelectSubCategory={setSelectedSubCategory}
            />
          </Animated.View>
        )}

        <View style={styles.catalogArea}>
          <View style={styles.breadcrumbsContainer}>
            <Text style={[styles.breadcrumbText, { color: theme.colors.onSurfaceVariant }]}>Catalog</Text>
            {selectedCategory && (
              <>
                <Text style={[styles.breadcrumbSeparator, { color: theme.colors.outline }]}>/</Text>
                <Animated.View entering={FadeIn} style={[styles.breadcrumbPill, { backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outlineVariant }]}>
                  <Text style={[styles.breadcrumbPillText, { color: theme.colors.onSurface }]}>
                    {categories.find(c => c.id === selectedCategory)?.name}
                  </Text>
                </Animated.View>
              </>
            )}
            {selectedSubCategory && (
              <>
                <Text style={[styles.breadcrumbSeparator, { color: theme.colors.outline }]}>/</Text>
                <Animated.View entering={FadeIn} style={[styles.breadcrumbPill, { backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outlineVariant }]}>
                  <Text style={[styles.breadcrumbPillText, { color: theme.colors.onSurface }]}>
                    {categories.find(c => c.id === selectedCategory)?.subcategories?.find(s => s.id === selectedSubCategory)?.name}
                  </Text>
                </Animated.View>
              </>
            )}
            {(selectedCategory || selectedSubCategory) && (
              <TouchableOpacity 
                style={[styles.clearFiltersButton, { backgroundColor: theme.dark ? 'rgba(238, 182, 0, 0.15)' : 'rgba(238, 182, 0, 0.05)' }]}
                onPress={() => { setSelectedCategory(undefined); setSelectedSubCategory(undefined); }}
              >
                <Text style={styles.clearFilters}>Clear filters</Text>
              </TouchableOpacity>
            )}
          </View>

          {loading ? (
            <View style={styles.loaderContainer}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : (
            <FlatList
              data={products}
              keyExtractor={(item) => item.id.toString()}
              numColumns={numColumns}
              key={numColumns}
              renderItem={({ item, index }) => (
                <View style={{ flex: 1/numColumns }}>
                  <ProductCard product={item} index={index} />
                </View>
              )}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              itemLayoutAnimation={Layout.springify()}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Text variant="titleMedium" style={{ color: theme.colors.onSurfaceVariant }}>No products found</Text>
                </View>
              }
            />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: 80,
    borderBottomWidth: 1,
    zIndex: 10,
    ...Platform.select({
      web: {
        backdropFilter: 'blur(20px)',
        position: 'sticky',
        top: 0,
      }
    })
  },
  headerContent: {
    flex: 1,
    maxWidth: 1200,
    marginHorizontal: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    width: '100%',
  },
  logoContainer: {
    flexDirection: 'column',
  },
  logoText: {
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  logoSubtext: {
    fontSize: 8,
    marginTop: -4,
  },
  searchWrapper: {
    flex: 1,
    maxWidth: 500,
    marginHorizontal: 20,
  },
  searchBar: {
    borderRadius: 12,
    height: 40,
  },
  searchInput: {
    minHeight: 0,
    fontSize: 14,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  adminButton: {
    backgroundColor: Colors.primary,
    borderRadius: 20,
  },
  adminButtonLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#000', // Black on yellow for contrast
  },
  mainContent: {
    flex: 1,
    flexDirection: 'row',
    maxWidth: 1400,
    marginHorizontal: 'auto',
    width: '100%',
  },
  sidebarContainer: {
    width: 280,
    borderRightWidth: 1,
    padding: 20,
  },
  catalogArea: {
    flex: 1,
    padding: 20,
  },
  breadcrumbsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    flexWrap: 'wrap',
    gap: 8,
  },
  breadcrumbText: {
    fontSize: 14,
    fontWeight: '500',
  },
  breadcrumbSeparator: {
    fontSize: 14,
  },
  breadcrumbPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  breadcrumbPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  clearFiltersButton: {
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  clearFilters: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 40,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
  },
});