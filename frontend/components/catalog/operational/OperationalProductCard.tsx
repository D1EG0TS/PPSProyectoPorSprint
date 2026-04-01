import React, { useState } from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { Card, Text, Button, Divider, IconButton, Badge } from 'react-native-paper';
import { OperationalCatalogItem } from '@/types/catalog';
import { Colors } from '@/constants/Colors';
import { useRealTimeStock } from '@/hooks/useRealTimeStock';
import { useAuth } from '@/hooks/useAuth';
import { getImageUrl } from '@/services/api';

interface OperationalProductCardProps {
  item: OperationalCatalogItem;
  onAddToCart: (item: OperationalCatalogItem, currentStock: number) => void;
}

export const OperationalProductCard: React.FC<OperationalProductCardProps> = ({ item, onAddToCart }) => {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  
  // Use real-time stock
  const { stock, loading } = useRealTimeStock(item.id, undefined, undefined, 0, user?.id); 
  
  // Fallback to item.available_stock if loading first time or error
  const currentStock = stock !== null ? stock : item.available_stock;

  return (
    <Card 
      style={[
        styles.card, 
        expanded && styles.cardExpanded,
        currentStock <= 0 && styles.cardOutOfStock
      ]} 
      onPress={() => setExpanded(!expanded)}
      elevation={expanded ? 4 : 1}
    >
      <View style={styles.cardInner}>
        {!!item.image_url && (
          <View style={styles.imageContainer}>
            <Image 
              source={{ uri: getImageUrl(item.image_url) }} 
              style={styles.image}
              resizeMode="contain"
            />
            {currentStock > 0 ? (
              <View style={styles.stockBadge}>
                <Text style={styles.stockBadgeText}>EN EXISTENCIA</Text>
              </View>
            ) : (
              <View style={[styles.stockBadge, { backgroundColor: '#EF4444' }]}>
                <Text style={styles.stockBadgeText}>AGOTADO</Text>
              </View>
            )}
          </View>
        )}

        <Card.Content style={styles.content}>
          <View style={styles.cardHeader}>
            <View style={{ flex: 1 }}>
              <Text variant="titleLarge" style={styles.productName}>{item.name}</Text>
              <Text variant="labelMedium" style={styles.skuText}>SKU: {item.sku}</Text>
            </View>
            <IconButton 
              icon={expanded ? "chevron-up" : "chevron-down"} 
              size={20} 
              onPress={() => setExpanded(!expanded)}
            />
          </View>

          <View style={styles.priceRow}>
            <Text variant="headlineSmall" style={styles.priceText}>
              ${item.price?.toFixed(2) || '0.00'}
            </Text>
            <View style={styles.stockInfo}>
              <View style={[
                styles.stockDot, 
                { backgroundColor: currentStock > 0 ? '#10B981' : '#EF4444' }
              ]} />
              <Text variant="bodyMedium" style={styles.stockText}>
                {loading && stock === null ? 'Actualizando...' : `${currentStock} disponibles`}
              </Text>
            </View>
          </View>
          
          {expanded && (
            <View style={styles.detailsContainer}>
               <Divider style={styles.divider} />
               
               <View style={styles.detailGrid}>
                 <DetailItem label="Categoría" value={item.category?.name || item.category?.id || 'General'} icon="tag-outline" />
                 <DetailItem label="Marca" value={item.brand || 'N/A'} icon="factory" />
                 <DetailItem label="Modelo" value={item.model || 'N/A'} icon="identifier" />
                 <DetailItem label="Código de Barras" value={item.barcode || 'N/A'} icon="barcode" />
               </View>

               <View style={styles.descriptionSection}>
                 <Text variant="labelLarge" style={styles.sectionLabel}>Descripción</Text>
                 <Text variant="bodyMedium" style={styles.descriptionText}>
                   {item.description || 'Sin descripción disponible.'}
                 </Text>
               </View>
               
               {item.locations && item.locations.length > 0 && (
                 <View style={styles.locationsSection}>
                   <Text variant="labelLarge" style={styles.sectionLabel}>Ubicaciones en Almacén</Text>
                   {item.locations.map((loc, idx) => (
                     <View key={idx} style={styles.locationItem}>
                       <IconButton icon="map-marker-outline" size={16} style={{ margin: 0 }} />
                       <Text variant="bodyMedium" style={styles.locationText}>
                         {loc.warehouse_name} <Text style={{ fontWeight: '700' }}>[{loc.location_code}]</Text>
                       </Text>
                       <Badge style={styles.locationBadge}>{loc.quantity}</Badge>
                     </View>
                   ))}
                 </View>
               )}
            </View>
          )}

          <View style={styles.cardFooter}>
            <Button 
              mode="contained" 
              icon="cart-plus" 
              onPress={() => onAddToCart(item, currentStock)}
              disabled={!item.can_add_to_request || currentStock <= 0}
              style={styles.addButton}
              contentStyle={styles.addButtonContent}
            >
              {currentStock > 0 ? 'AGREGAR AL PEDIDO' : 'SIN STOCK'}
            </Button>
          </View>
        </Card.Content>
      </View>
    </Card>
  );
};

const DetailItem = ({ label, value, icon }: { label: string, value: string | number, icon: string }) => (
  <View style={styles.detailItem}>
    <IconButton icon={icon} size={16} style={styles.detailIcon} />
    <View>
      <Text variant="labelSmall" style={styles.detailLabel}>{label}</Text>
      <Text variant="bodyMedium" style={styles.detailValue} numberOfLines={1}>{value}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D1D6',
    overflow: 'hidden',
  },
  cardExpanded: {
    borderColor: '#007AFF',
    borderWidth: 1.5,
  },
  cardOutOfStock: {
    opacity: 0.8,
  },
  cardInner: {
    flexDirection: 'column',
  },
  imageContainer: {
    width: '100%',
    height: 180,
    backgroundColor: '#FFFFFF',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
  },
  image: {
    width: '85%',
    height: '85%',
  },
  stockBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#34C759',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  stockBadgeText: {
    color: 'white',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  content: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  productName: {
    fontWeight: '600',
    color: '#1C1C1E',
    fontSize: 17,
  },
  skuText: {
    color: '#8E8E93',
    marginTop: 1,
    fontSize: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  priceText: {
    fontWeight: '700',
    color: '#1C1C1E',
    fontSize: 20,
  },
  stockInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  stockDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  stockText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#3A3A3C',
  },
  detailsContainer: {
    marginTop: 4,
  },
  divider: {
    marginVertical: 12,
    backgroundColor: '#F2F2F7',
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  detailItem: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailIcon: {
    margin: 0,
    marginRight: 2,
    opacity: 0.5,
  },
  detailLabel: {
    color: '#8E8E93',
    fontSize: 9,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  detailValue: {
    color: '#1C1C1E',
    fontWeight: '500',
    fontSize: 13,
  },
  descriptionSection: {
    backgroundColor: '#F9FAFB',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F2F2F7',
  },
  sectionLabel: {
    fontWeight: '700',
    color: '#1C1C1E',
    marginBottom: 4,
    fontSize: 11,
  },
  descriptionText: {
    color: '#3A3A3C',
    lineHeight: 18,
    fontSize: 13,
  },
  locationsSection: {
    marginBottom: 4,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    paddingRight: 10,
    marginBottom: 4,
  },
  locationText: {
    flex: 1,
    fontSize: 12,
    color: '#3A3A3C',
  },
  locationBadge: {
    backgroundColor: '#E5E5EA',
    color: '#1C1C1E',
    fontWeight: '600',
    fontSize: 10,
  },
  cardFooter: {
    marginTop: 12,
  },
  addButton: {
    borderRadius: 8,
    elevation: 0,
    backgroundColor: '#007AFF',
  },
  addButtonContent: {
    height: 40,
  },
});
