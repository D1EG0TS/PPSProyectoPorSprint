import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Searchbar, FAB, Text, Card, Button, Badge, IconButton } from 'react-native-paper';
import { useRequestCart } from '@/context/RequestCartContext';
import { BarcodeScanner } from '@/components/catalog/operational/BarcodeScanner';
import { RequestCart } from '@/components/catalog/operational/RequestCart';
import { FrequentProducts } from '@/components/catalog/operational/FrequentProducts';
import { OperationalProductCard } from '@/components/catalog/operational/OperationalProductCard';
import { catalogService } from '@/services/catalogService';
import { OperationalCatalogItem } from '@/types/catalog';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/hooks/useAuth';

export default function OperationalCatalogScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState<OperationalCatalogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [scannerVisible, setScannerVisible] = useState(false);
  const [cartVisible, setCartVisible] = useState(false);
  const { addToCart, getItemCount, getItemQuantity } = useRequestCart();

  const loadCatalog = useCallback(async (query: string = '') => {
    setLoading(true);
    try {
      const data = await catalogService.getOperationalCatalog(0, 50, query);
      setItems(data);
    } catch (error) {
      console.error('Failed to load catalog', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Debounce search
    const timer = setTimeout(() => {
      loadCatalog(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery, loadCatalog]);

  const handleScan = (data: string) => {
    setScannerVisible(false);
    setSearchQuery(data); // Auto-search the scanned code
  };

  const handleAddToCart = (item: OperationalCatalogItem, realTimeStock?: number) => {
    const stock = realTimeStock !== undefined ? realTimeStock : item.available_stock;
    const currentInCart = getItemQuantity(item.id);
    
    if (stock <= 0 || currentInCart >= stock) {
        // Ideally show a toast here
        console.warn('Not enough stock');
        return;
    }
    addToCart(item, 1);
  };

  const renderItem = ({ item }: { item: OperationalCatalogItem }) => (
    <OperationalProductCard 
        item={item} 
        onAddToCart={handleAddToCart} 
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleSection}>
          <Text variant="headlineSmall" style={styles.title}>Catálogo Operativo</Text>
          <Text variant="bodySmall" style={styles.subtitle}>Selecciona productos para tu solicitud</Text>
        </View>
        <Searchbar
          placeholder="Buscar por nombre, SKU o categoría..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
          inputStyle={styles.searchInput}
          iconColor="#8E8E93"
          elevation={0}
          right={() => (
             <IconButton icon="barcode-scan" onPress={() => setScannerVisible(true)} />
          )}
        />
      </View>

      <FlatList
        data={items}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          !searchQuery ? (
            <FrequentProducts onSelect={handleAddToCart} />
          ) : null
        }
        refreshing={loading}
        onRefresh={() => loadCatalog(searchQuery)}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <IconButton icon="package-variant-closed" size={48} iconColor="#D1D1D6" />
            <Text variant="bodyLarge" style={{ color: '#8E8E93' }}>No se encontraron productos</Text>
          </View>
        }
      />

      <FAB
        icon="cart"
        style={[styles.fab, { backgroundColor: '#007AFF' }]}
        onPress={() => setCartVisible(true)}
        label={getItemCount() > 0 ? getItemCount().toString() : undefined}
        color="white"
      />

      <BarcodeScanner
        visible={scannerVisible}
        onDismiss={() => setScannerVisible(false)}
        onScan={handleScan}
      />

      <RequestCart
        visible={cartVisible}
        onDismiss={() => setCartVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#D1D1D6',
    gap: 16,
  },
  titleSection: {
    marginBottom: 4,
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
  searchBar: {
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    height: 40,
  },
  searchInput: {
    fontSize: 14,
    minHeight: 0,
  },
  listContent: {
    paddingVertical: 16,
    paddingBottom: 100,
  },
  fab: {
    position: 'absolute',
    margin: 20,
    right: 0,
    bottom: 0,
    borderRadius: 28,
    elevation: 4,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  }
});
