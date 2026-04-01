import React from 'react';
import { StyleSheet, Image, View, Platform, Pressable } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useRouter } from 'expo-router';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  FadeInDown 
} from 'react-native-reanimated';
import { Product } from '../../services/productService';
import { Colors } from '../../constants/Colors';
import { getImageUrl } from '../../services/api';

interface ProductCardProps {
  product: Product;
  onPress?: () => void;
  index?: number;
}

export const ProductCard = ({ product, onPress, index = 0 }: ProductCardProps) => {
  const router = useRouter();
  const theme = useTheme();
  const scale = useSharedValue(1);

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      router.push(`/(visitor)/catalog/${product.id}`);
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 10, stiffness: 200 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 10, stiffness: 200 });
  };

  const imageSource = { uri: getImageUrl(product.image_url) };
  const stock = (product as any).total_stock ?? (product.batches?.reduce((acc: number, b: any) => acc + b.quantity, 0) || 0);

  return (
    <Animated.View 
      entering={FadeInDown.delay(index * 50).springify().damping(15)}
      style={[styles.animatedContainer, animatedStyle]}
    >
      <Pressable 
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={({ pressed }) => [
          styles.card,
          { 
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant 
          },
          Platform.OS === 'web' && { cursor: 'pointer' }
        ]}
      >
        <View style={[styles.imageContainer, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.05)' : '#F2F2F7' }]}>
          <Image 
            source={imageSource} 
            style={styles.image} 
            resizeMode="cover" 
          />
          
          <View style={[styles.glassBadge, { backgroundColor: theme.dark ? 'rgba(0,0,0,0.6)' : 'rgba(255, 255, 255, 0.8)' }]}>
            <Text style={[styles.badgeText, { color: theme.colors.onSurface }]}>
              {stock > 0 ? `${stock} EN EXISTENCIA` : 'DISPONIBLE'}
            </Text>
          </View>
        </View>

        <View style={styles.content}>
          <View>
            {product.price !== undefined && product.price !== null && (
              <Text variant="titleLarge" style={styles.price}>
                ${Number(product.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            )}
            
            <Text variant="titleMedium" style={[styles.title, { color: theme.colors.onSurface }]} numberOfLines={2}>
              {product.name}
            </Text>
          </View>
          
          <View style={styles.detailsContainer}>
            <View style={[styles.brandContainer, { backgroundColor: theme.colors.surfaceVariant }]}>
              <Text variant="labelSmall" style={[styles.brand, { color: theme.colors.onSurfaceVariant }]}>
                {product.brand?.toUpperCase() || 'GENERAL'}
              </Text>
            </View>
            <Text variant="labelSmall" style={[styles.sku, { color: theme.colors.onSurfaceVariant }]}>
               {product.sku}
            </Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  animatedContainer: {
    marginBottom: 20,
    width: '100%',
    padding: 4,
  },
  card: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 15,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0 10px 30px rgba(0,0,0,0.06)',
        transition: 'all 0.3s ease-in-out',
      },
    }),
    height: '100%',
  },
  imageContainer: {
    height: 200,
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  glassBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    ...Platform.select({
      web: {
        backdropFilter: 'blur(10px)',
      }
    })
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  content: {
    padding: 20,
    flex: 1,
    justifyContent: 'space-between',
  },
  price: {
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: 6,
    fontSize: 22,
  },
  title: {
    fontWeight: '500',
    marginBottom: 12,
    lineHeight: 22,
    fontSize: 16,
  },
  detailsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  brandContainer: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  brand: {
    fontWeight: '600',
    fontSize: 10,
  },
  sku: {
    fontWeight: '400',
    fontSize: 10,
  },
});