import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, Image, Platform, Dimensions, TouchableOpacity } from 'react-native';
import { Text, Button, Divider, ActivityIndicator, useTheme, Card, IconButton } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown, SlideInUp } from 'react-native-reanimated';
import { PublicCatalogItem } from '../../../types/catalog';
import { catalogService } from '../../../services/catalogService';
import { getImageUrl } from '../../../services/api';
import { Colors } from '../../../constants/Colors';

const { width } = Dimensions.get('window');
const isDesktop = width > 768;

export default function PublicProductDetailScreen() {
  const { id, item } = useLocalSearchParams();
  const [product, setProduct] = useState<PublicCatalogItem | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const theme = useTheme();

  useEffect(() => {
    const loadProduct = async () => {
      if (item) {
        try {
          setProduct(JSON.parse(item as string));
          setLoading(false);
          return;
        } catch (e) {
          console.error("Error parsing item param", e);
        }
      }

      if (id) {
        try {
          setLoading(true);
          const fetchedProduct = await catalogService.getPublicProduct(Number(id));
          if (fetchedProduct) {
            setProduct(fetchedProduct);
          }
        } catch (error) {
          console.error('Failed to load product:', error);
        } finally {
          setLoading(false);
        }
      }
    };

    loadProduct();
  }, [id, item]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <Text variant="titleMedium" style={{ color: theme.colors.onSurface }}>Product not found.</Text>
        <Button mode="contained" onPress={() => router.back()} style={{ marginTop: 16, backgroundColor: Colors.primary }}>Go Back</Button>
      </View>
    );
  }

  const imageSource = { uri: getImageUrl(product.image_url) };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Animated.View entering={FadeIn.duration(400)} style={styles.header}>
            <TouchableOpacity 
                onPress={() => router.back()} 
                style={[styles.backButtonCircle, { backgroundColor: theme.colors.surface }]}
            >
                <IconButton icon="arrow-left" size={20} iconColor={theme.colors.onSurface} />
            </TouchableOpacity>
            <Text variant="titleMedium" style={[styles.headerTitle, { color: theme.colors.onSurface }]}>Product Details</Text>
        </Animated.View>

      <View style={styles.contentWrapper}>
        <Animated.View entering={SlideInUp.duration(600).springify()} style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant }]}>
          <View style={[styles.imageContainer, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.05)' : '#F2F2F7' }]}>
            <Image 
              source={imageSource} 
              style={styles.image} 
              resizeMode="contain" 
            />
          </View>
          
          <Card.Content style={styles.content}>
            <View style={styles.mainInfo}>
              <View style={styles.titleSection}>
                <Text variant="headlineMedium" style={[styles.title, { color: theme.colors.onSurface }]}>
                  {product.name}
                </Text>
                <View style={[styles.brandBadge, { backgroundColor: theme.colors.surfaceVariant }]}>
                   <Text variant="labelSmall" style={[styles.brandText, { color: theme.colors.onSurfaceVariant }]}>
                     {product.brand?.toUpperCase() || 'GENERAL'}
                   </Text>
                </View>
              </View>
              
              <Text variant="titleSmall" style={[styles.sku, { color: theme.colors.onSurfaceVariant }]}>
                {product.sku}
              </Text>
            </View>
            
            <Divider style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />
            
            <View style={styles.detailsGrid}>
              <Animated.View entering={FadeInDown.delay(100)} style={styles.detailItem}>
                <Text variant="labelSmall" style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>CATEGORY</Text>
                <Text variant="bodyLarge" style={[styles.detailValue, { color: theme.colors.onSurface }]}>
                  {product.category?.name || 'Uncategorized'}
                </Text>
              </Animated.View>

              <Animated.View entering={FadeInDown.delay(200)} style={styles.detailItem}>
                <Text variant="labelSmall" style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>UNIT</Text>
                <Text variant="bodyLarge" style={[styles.detailValue, { color: theme.colors.onSurface }]}>
                  {product.unit?.name} ({product.unit?.abbreviation})
                </Text>
              </Animated.View>

              {product.barcode && (
                <Animated.View entering={FadeInDown.delay(300)} style={styles.detailItem}>
                  <Text variant="labelSmall" style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>BARCODE</Text>
                  <Text variant="bodyLarge" style={[styles.detailValue, { color: theme.colors.onSurface }]}>
                    {product.barcode}
                  </Text>
                </Animated.View>
              )}
            </View>

            <Divider style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />

            <Animated.View entering={FadeInDown.delay(400)}>
              <Text variant="titleSmall" style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>DESCRIPTION</Text>
              <Text variant="bodyMedium" style={[styles.description, { color: theme.colors.onSurface }]}>
                {product.description || 'No detailed description available.'}
              </Text>
            </Animated.View>

            <View style={styles.actionSection}>
              <Button 
                mode="contained" 
                style={styles.primaryButton}
                labelStyle={styles.primaryButtonLabel}
                onPress={() => router.back()}
              >
                Back to Catalog
              </Button>
            </View>
          </Card.Content>
        </Animated.View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingTop: 40,
    paddingHorizontal: 20,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  backButtonCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }
    })
  },
  headerTitle: {
    fontWeight: '600',
    fontSize: 18,
  },
  contentWrapper: {
    padding: 20,
    maxWidth: 900,
    alignSelf: 'center',
    width: '100%',
  },
  card: {
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20 },
      android: { elevation: 6 },
      web: { boxShadow: '0 20px 40px rgba(0,0,0,0.08)' },
    }),
  },
  imageContainer: {
    width: '100%',
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  content: {
    padding: 30,
  },
  mainInfo: {
    marginBottom: 20,
  },
  titleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 15,
    flexWrap: 'wrap',
  },
  title: {
    fontWeight: '700',
    fontSize: 28,
    flex: 1,
  },
  brandBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  brandText: {
    fontWeight: '700',
    fontSize: 10,
    letterSpacing: 0.5,
  },
  sku: {
    marginTop: 4,
    fontWeight: '500',
    fontSize: 14,
  },
  divider: {
    marginVertical: 25,
    height: 1,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 30,
  },
  detailItem: {
    minWidth: 120,
  },
  detailLabel: {
    fontWeight: '700',
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 6,
  },
  detailValue: {
    fontWeight: '600',
    fontSize: 16,
  },
  sectionTitle: {
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 1,
    marginBottom: 12,
  },
  description: {
    lineHeight: 24,
    fontSize: 16,
  },
  actionSection: {
    marginTop: 40,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 15,
    paddingHorizontal: 30,
    paddingVertical: 4,
  },
  primaryButtonLabel: {
    fontWeight: '700',
    fontSize: 14,
    color: '#000',
  },
});
