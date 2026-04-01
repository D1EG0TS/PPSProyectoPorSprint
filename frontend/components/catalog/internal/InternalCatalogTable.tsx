import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Image, Platform } from 'react-native';
import { DataTable, IconButton, Text, Tooltip, ActivityIndicator, List, Divider } from 'react-native-paper';
import { InternalCatalogItem, AdminCatalogItem, CatalogPermissions } from '../../../types/catalog';
import { StockIndicator } from '../common/StockIndicator';
import { WarehouseStockCell } from './WarehouseStockCell';
import { LocationViewModal } from './LocationViewModal';
import { Colors } from '../../../constants/Colors';
import { getImageUrl } from '../../../services/api';

interface InternalCatalogTableProps {
  items: (InternalCatalogItem | AdminCatalogItem)[];
  loading?: boolean;
  permissions: CatalogPermissions;
  onAdjustStock: (item: InternalCatalogItem | AdminCatalogItem) => void;
  onRequest: (item: InternalCatalogItem | AdminCatalogItem) => void;
}

export const InternalCatalogTable: React.FC<InternalCatalogTableProps> = ({
  items,
  loading = false,
  permissions,
  onAdjustStock,
  onRequest
}) => {
  const [selectedLocationItem, setSelectedLocationItem] = useState<AdminCatalogItem | null>(null);
  const [expandedRow, setExpandedRow] = useState<number | null>(null);

  const toggleRow = (id: number) => {
    if (expandedRow === id) {
      setExpandedRow(null);
    } else {
      setExpandedRow(id);
    }
  };

  if (loading) {
      return (
          <View style={[styles.container, styles.centered]}>
              <ActivityIndicator size="large" />
          </View>
      );
  }

  if (items.length === 0) {
    return (
      <View style={styles.empty}>
        <Text>No items found matching filters.</Text>
      </View>
    );
  }

  // Helper to check if item is AdminCatalogItem
  const isAdminItem = (item: any): item is AdminCatalogItem => {
    return 'locations' in item;
  };

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={true}>
        <View>
          <DataTable style={{ minWidth: 900 }}> 
            <DataTable.Header style={styles.tableHeader}>
              <DataTable.Title style={{ width: 60 }}>ID</DataTable.Title>
              <DataTable.Title style={{ width: 100 }}>SKU</DataTable.Title>
              <DataTable.Title style={{ width: 250 }}>NOMBRE</DataTable.Title>
              <DataTable.Title style={{ width: 120 }}>CATEGORÍA</DataTable.Title>
              <DataTable.Title style={{ width: 140 }}>STOCK</DataTable.Title>
              {permissions.can_see_stock && (
                 <DataTable.Title style={{ width: 150 }}>ALMACENES</DataTable.Title>
              )}
              {permissions.can_see_costs && (
                <DataTable.Title numeric style={{ width: 100 }}>COSTO</DataTable.Title>
              )}
              <DataTable.Title style={{ width: 160 }}>ACCIONES</DataTable.Title>
            </DataTable.Header>

            {items.map((item) => (
              <React.Fragment key={item.id}>
              <DataTable.Row 
                onPress={() => toggleRow(item.id)} 
                style={[styles.tableRow, expandedRow === item.id && styles.activeRow]}
              >
                <DataTable.Cell style={{ width: 60 }}>
                  <Text variant="bodySmall" style={{ color: '#8E8E93' }}>{item.id}</Text>
                </DataTable.Cell>
                <DataTable.Cell style={{ width: 100 }}>
                  <Text variant="labelMedium" style={{ fontWeight: '600' }}>{item.sku}</Text>
                </DataTable.Cell>
                <DataTable.Cell style={{ width: 250 }}>
                  <Text variant="bodyMedium" style={{ fontWeight: '500' }}>{item.name}</Text>
                </DataTable.Cell>
                <DataTable.Cell style={{ width: 120 }}>
                  <Text variant="bodySmall">{item.category?.name || '-'}</Text>
                </DataTable.Cell>
                <DataTable.Cell style={{ width: 140 }}>
                  <StockIndicator productId={item.id} minStock={item.min_stock} />
                </DataTable.Cell>
                
                {permissions.can_see_stock && (
                  <DataTable.Cell style={{ width: 150 }}>
                    <WarehouseStockCell stocks={item.stock_by_warehouse} productId={item.id} />
                  </DataTable.Cell>
                )}

                {permissions.can_see_costs && (
                  <DataTable.Cell numeric style={{ width: 100 }}>
                    <Text variant="bodyMedium" style={{ color: '#34C759', fontWeight: '600' }}>
                      {isAdminItem(item) ? `$${item.cost.toLocaleString()}` : '-'}
                    </Text>
                  </DataTable.Cell>
                )}

                <DataTable.Cell style={{ width: 160 }}>
                  <View style={styles.actions}>
                    {permissions.can_see_locations && isAdminItem(item) && (
                      <IconButton 
                        icon="map-marker-outline" 
                        size={18} 
                        onPress={() => setSelectedLocationItem(item)}
                        iconColor="#007AFF"
                      />
                    )}
                    
                    {permissions.can_add_to_request && (
                      <IconButton 
                        icon="cart-plus" 
                        size={18} 
                        onPress={() => onRequest(item)}
                        iconColor="#34C759"
                      />
                    )}

                    <IconButton 
                      icon="pencil-outline" 
                      size={18} 
                      onPress={() => onAdjustStock(item)}
                      iconColor="#FF9500"
                    />
                    <IconButton 
                      icon={expandedRow === item.id ? "chevron-up" : "chevron-down"}
                      size={18}
                      onPress={() => toggleRow(item.id)}
                      iconColor="#8E8E93"
                    />
                  </View>
                </DataTable.Cell>
              </DataTable.Row>
              {expandedRow === item.id && (
                  <View style={styles.expandedRow}>
                      <View style={styles.detailHeader}>
                        <Text variant="labelLarge" style={styles.detailTitle}>DETALLES DEL PRODUCTO</Text>
                      </View>
                      <View style={styles.detailGrid}>
                          <DetailField label="Marca" value={item.brand} />
                          <DetailField label="Modelo" value={item.model} />
                          <DetailField label="Código de Barras" value={item.barcode} />
                          <DetailField label="Unidad" value={item.unit?.abbreviation || item.unit?.name} />
                      </View>
                      
                      <View style={styles.descriptionBox}>
                        <Text variant="labelSmall" style={styles.descriptionLabel}>DESCRIPCIÓN</Text>
                        <Text variant="bodyMedium" style={styles.descriptionText}>{item.description || 'Sin descripción.'}</Text>
                      </View>

                      {!!item.image_url && (
                        <View style={styles.imageWrapper}>
                          <View style={styles.imageContainer}>
                            <Image 
                              source={{ uri: getImageUrl(item.image_url) }} 
                              style={{ width: '100%', height: '100%' }} 
                              resizeMode="contain"
                            />
                          </View>
                        </View>
                      )}
                  </View>
              )}
              </React.Fragment>
            ))}
          </DataTable>
        </View>
      </ScrollView>

      {selectedLocationItem && (
        <LocationViewModal
          visible={!!selectedLocationItem}
          onDismiss={() => setSelectedLocationItem(null)}
          productName={selectedLocationItem.name}
          locations={selectedLocationItem.locations}
        />
      )}
    </View>
  );
};

const DetailField = ({ label, value }: { label: string, value?: string | number | null }) => (
  <View style={styles.detailField}>
    <Text variant="labelSmall" style={styles.fieldLabel}>{label}</Text>
    <Text variant="bodyMedium" style={styles.fieldValue}>{value || '-'}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  tableHeader: {
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#D1D1D6',
    height: 44,
  },
  tableRow: {
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
    height: 52,
  },
  activeRow: {
    backgroundColor: '#007AFF08',
  },
  empty: {
    padding: 48,
    alignItems: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  expandedRow: {
      padding: 20,
      backgroundColor: '#F9FAFB',
      borderBottomWidth: 1,
      borderBottomColor: '#D1D1D6',
  },
  detailHeader: {
    marginBottom: 16,
  },
  detailTitle: {
      fontWeight: '700',
      color: '#1C1C1E',
      letterSpacing: 0.5,
  },
  detailGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 24,
      marginBottom: 20,
  },
  detailField: {
    minWidth: 120,
  },
  fieldLabel: {
    color: '#8E8E93',
    fontWeight: '600',
    marginBottom: 2,
  },
  fieldValue: {
    color: '#1C1C1E',
    fontWeight: '500',
  },
  descriptionBox: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    marginBottom: 16,
  },
  descriptionLabel: {
    color: '#8E8E93',
    fontWeight: '700',
    marginBottom: 6,
  },
  descriptionText: {
    color: '#3A3A3C',
    lineHeight: 20,
  },
  imageWrapper: {
    alignItems: 'flex-start',
  },
  imageContainer: { 
    width: 140, 
    height: 140, 
    borderRadius: 12, 
    overflow: 'hidden', 
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    padding: 8,
  }
});
