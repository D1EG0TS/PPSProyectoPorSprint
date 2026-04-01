import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Searchbar, Button, Chip } from 'react-native-paper';
import { InternalCatalogTable } from '@/components/catalog/internal/InternalCatalogTable';
import { useInternalCatalog } from '@/hooks/useInternalCatalog';
import { catalogService } from '@/services/catalogService';
import { CatalogPermissions } from '@/types/catalog';
import { Colors } from '@/constants/Colors';
import { useFocusEffect } from 'expo-router';

export default function InternalCatalogScreen() {
  const { 
    items, 
    loading, 
    error, 
    filters, 
    updateFilters, 
    refresh, 
    metrics, 
    exportData 
  } = useInternalCatalog();

  const [permissions, setPermissions] = useState<CatalogPermissions>({
    can_see_stock: false,
    can_see_locations: false,
    can_see_costs: false,
    can_add_to_request: false,
    can_export_data: false
  });

  useFocusEffect(
    useCallback(() => {
      refresh();
      loadPermissions();
    }, [refresh])
  );

  const loadPermissions = async () => {
    try {
      const perms = await catalogService.getPermissions();
      setPermissions(perms);
    } catch (e) {
      console.error("Failed to load permissions", e);
    }
  };

  const handleAdjustStock = (item: any) => {
    // TODO: Navigate to adjust stock screen
    console.log("Adjust stock for", item.id);
  };

  const handleRequest = (item: any) => {
    // TODO: Navigate to request creation with item pre-selected
    console.log("Request item", item.id);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text variant="headlineSmall" style={styles.title}>Catálogo Interno</Text>
          <Text variant="bodySmall" style={styles.subtitle}>Gestión y monitoreo de inventario global</Text>
        </View>
        {permissions.can_export_data && (
          <Button 
            mode="contained-tonal" 
            icon="export" 
            onPress={exportData}
            style={styles.exportButton}
          >
            Exportar
          </Button>
        )}
      </View>

      <View style={styles.metricsContainer}>
        <MetricCard label="Total Productos" value={metrics.totalProducts} icon="package-variant" />
        <MetricCard 
          label="Stock Bajo" 
          value={metrics.lowStockCount} 
          icon="alert-octagon" 
          color={metrics.lowStockCount > 0 ? '#FF3B30' : undefined} 
        />
        {permissions.can_see_costs && (
          <MetricCard 
            label="Valor Inventario" 
            value={`$${metrics.inventoryValue.toLocaleString()}`} 
            icon="currency-usd" 
            color="#34C759"
          />
        )}
      </View>

      <View style={styles.filtersSection}>
        <Searchbar
          placeholder="Buscar SKU, Nombre..."
          value={filters.search}
          onChangeText={(text) => updateFilters({ search: text })}
          style={styles.searchbar}
          inputStyle={styles.searchInput}
          iconColor="#8E8E93"
          elevation={0}
        />
        
        <View style={styles.chipsContainer}>
          <Chip 
            selected={filters.lowStock} 
            onPress={() => updateFilters({ lowStock: !filters.lowStock })}
            style={[styles.chip, filters.lowStock && styles.activeChip]}
            textStyle={[styles.chipText, filters.lowStock && styles.activeChipText]}
            showSelectedOverlay={false}
          >
            Stock Bajo
          </Chip>
          <Chip 
            selected={filters.noMovement} 
            onPress={() => updateFilters({ noMovement: !filters.noMovement })}
            style={[styles.chip, filters.noMovement && styles.activeChip]}
            textStyle={[styles.chipText, filters.noMovement && styles.activeChipText]}
            showSelectedOverlay={false}
          >
            Sin Movimiento
          </Chip>
           <Chip 
            selected={filters.needsReorder} 
            onPress={() => updateFilters({ needsReorder: !filters.needsReorder })}
            style={[styles.chip, filters.needsReorder && styles.activeChip]}
            textStyle={[styles.chipText, filters.needsReorder && styles.activeChipText]}
            showSelectedOverlay={false}
          >
            Reordenar
          </Chip>
        </View>
      </View>

      {error ? (
        <View style={styles.errorContainer}>
          <Text style={{ color: '#FF3B30' }}>{error}</Text>
          <Button onPress={refresh} mode="text">Reintentar</Button>
        </View>
      ) : (
        <View style={styles.tableWrapper}>
          <InternalCatalogTable 
            items={items} 
            loading={loading}
            permissions={permissions}
            onAdjustStock={handleAdjustStock}
            onRequest={handleRequest}
          />
        </View>
      )}
    </View>
  );
}

const MetricCard = ({ label, value, icon, color }: { label: string, value: string | number, icon: string, color?: string }) => (
  <View style={styles.metricCard}>
    <View style={[styles.metricIconContainer, color ? { backgroundColor: color + '15' } : undefined]}>
      <IconButton icon={icon} size={20} iconColor={color || '#8E8E93'} style={{ margin: 0 }} />
    </View>
    <View>
      <Text variant="labelSmall" style={styles.metricLabel}>{label.toUpperCase()}</Text>
      <Text variant="titleLarge" style={[styles.metricValue, color ? { color } : undefined]}>{value}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontWeight: '700',
    color: '#1C1C1E',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: '#8E8E93',
    marginTop: 2,
  },
  exportButton: {
    borderRadius: 8,
  },
  metricsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  metricCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  metricIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricLabel: {
    color: '#8E8E93',
    fontWeight: '600',
    fontSize: 10,
  },
  metricValue: {
    fontWeight: '700',
    color: '#1C1C1E',
  },
  filtersSection: {
    marginBottom: 20,
    gap: 12,
  },
  searchbar: {
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    height: 40,
  },
  searchInput: {
    fontSize: 14,
    minHeight: 0,
  },
  chipsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    backgroundColor: '#F2F2F7',
    borderWidth: 0,
    height: 28,
  },
  activeChip: {
    backgroundColor: '#007AFF',
  },
  chipText: {
    fontSize: 12,
    color: '#1C1C1E',
  },
  activeChipText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  tableWrapper: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D1D1D6',
    overflow: 'hidden',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
