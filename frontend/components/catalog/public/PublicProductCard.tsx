import React from 'react';
import { StyleSheet, View, Image, TouchableOpacity, Platform, Pressable } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { PublicCatalogItem } from '../../../types/catalog';
import { useRouter } from 'expo-router';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  FadeInDown 
} from 'react-native-reanimated';
import { Colors } from '../../../constants/Colors';

interface PublicProductCardProps {
  item: PublicCatalogItem;
  index?: number;
}

export const PublicProductCard: React.FC<PublicProductCardProps> = ({ item, index = 0 }) => {
  const router = useRouter();
  const theme = useTheme();
  const scale = useSharedValue(1);

  const handlePress = () => {
    router.push({
      pathname: '/(visitor)/catalog/[id]',
      params: { id: item.id, item: JSON.stringify(item) }
    });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 10, stiffness: 200 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 10, stiffness: 200 });
  };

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
          Platform.OS === 'web' && { cursor: 'pointer' }
        ]}
      >
        <View style={styles.content}>
          <Text variant="titleMedium" numberOfLines={2} style={styles.title}>
            {item.name}
          </Text>
          <Text variant="labelSmall" style={styles.sku}>
            SKU: {item.sku}
          </Text>
          <Text variant="bodyMedium" numberOfLines={3} style={styles.description}>
            {item.description || 'No description available.'}
          </Text>
          
          <View style={styles.footer}>
            <View style={styles.badges}>
               {item.category && (
                 <View style={styles.categoryBadge}>
                   <Text style={styles.categoryBadgeText}>
                     {item.category.name}
                   </Text>
                 </View>
               )}
               {item.unit && (
                  <View style={styles.unitBadge}>
                    <Text style={styles.unitBadgeText}>{item.unit.abbreviation}</Text>
                  </View>
               )}
            </View>
            
            <View style={styles.viewDetails}>
              <Text style={styles.viewDetailsText}>View Details</Text>
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  animatedContainer: {
    marginBottom: 16,
    width: '100%',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
        transition: 'all 0.3s ease',
      },
    }),
  },
  content: {
    padding: 20,
  },
  title: {
    fontWeight: '600',
    color: '#1D1D1F',
    marginBottom: 4,
  },
  sku: {
    color: '#86868B',
    marginBottom: 12,
    fontWeight: '500',
  },
  description: {
    marginBottom: 16,
    color: '#424245',
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  badges: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryBadge: {
    backgroundColor: 'rgba(238, 182, 0, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryBadgeText: {
    fontSize: 10,
    color: Colors.primary,
    fontWeight: '600',
  },
  unitBadge: {
    backgroundColor: '#F5F5F7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  unitBadgeText: {
    fontSize: 10,
    color: '#86868B',
    fontWeight: '600',
  },
  viewDetails: {
    backgroundColor: '#F5F5F7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  viewDetailsText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
  }
});