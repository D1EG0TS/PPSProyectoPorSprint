import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Platform, TouchableOpacity } from 'react-native';
import { Text, Card, Button, Chip, ActivityIndicator, DataTable, Avatar, Divider, useTheme, IconButton } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import * as FileSystem from 'expo-file-system/src/legacy';
import * as Sharing from 'expo-sharing';

import { LoadingScreen } from '../../../components/LoadingScreen';
import { getProductLedger, getProductById, Product } from '../../../services/productService';
import { Colors } from '../../../constants/Colors';
import { Layout } from '../../../constants/Layout';

interface LedgerItem {
  id: number;
  created_at: string;
  type: string;
  quantity: number;
  previous_balance: number;
  new_balance: number;
  warehouse_id: number;
  location_id?: number;
  movement_request_id?: number;
  reference?: string;
  notes?: string;
}

export default function ProductLedgerScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const theme = useTheme();
  const [product, setProduct] = useState<Product | null>(null);
  const [ledger, setLedger] = useState<LedgerItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [productData, ledgerData] = await Promise.all([
        getProductById(Number(id)),
        getProductLedger(Number(id), { limit: 100 })
      ]);
      setProduct(productData);
      setLedger(ledgerData);
    } catch (error) {
      console.error(error);
      Toast.show({ type: 'error', text1: 'Error cargando kardex' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return {
      full: date.toLocaleString(),
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
  };

  const exportToCSV = async () => {
    if (ledger.length === 0) return;

    const header = "ID,Fecha,Tipo,Cantidad,Saldo Anterior,Saldo Nuevo,Almacen\n";
    const rows = ledger.map(item => 
      `${item.id},"${formatDate(item.created_at).full}",${item.type},${item.quantity},${item.previous_balance},${item.new_balance},${item.warehouse_id}`
    ).join("\n");
    const csvContent = header + rows;

    if (Platform.OS === 'web') {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", `kardex_${product?.sku || 'export'}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    } else {
        const fileUri = FileSystem.documentDirectory + `kardex_${product?.sku || 'export'}.csv`;
        await FileSystem.writeAsStringAsync(fileUri, csvContent, { encoding: FileSystem.EncodingType.UTF8 });
        await Sharing.shareAsync(fileUri);
    }
  };

  const getTypeStyle = (type: string) => {
    switch (type) {
      case 'IN': return { color: '#10B981', bg: '#ECFDF5', icon: 'arrow-down-circle-outline', label: 'ENTRADA' };
      case 'OUT': return { color: '#EF4444', bg: '#FEE2E2', icon: 'arrow-up-circle-outline', label: 'SALIDA' };
      case 'TRANSFER': return { color: '#3B82F6', bg: '#DBEAFE', icon: 'swap-horizontal-circle-outline', label: 'TRANSFER' };
      case 'ADJUSTMENT': return { color: '#F59E0B', bg: '#FEF3C7', icon: 'alert-circle-outline', label: 'AJUSTE' };
      default: return { color: '#6B7280', bg: '#F3F4F6', icon: 'help-circle-outline', label: type };
    }
  };

  if (loading && !product) {
    return <LoadingScreen />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <IconButton 
          icon="arrow-left" 
          mode="contained-tonal" 
          onPress={() => router.back()} 
          size={20}
        />
        <View style={styles.titleContainer}>
          <Text variant="headlineSmall" style={styles.title}>Detalle de Producto</Text>
          <Text variant="bodySmall" style={styles.subtitle}>Kardex e Historial de Movimientos</Text>
        </View>
        <Button 
          mode="contained" 
          icon="download" 
          onPress={exportToCSV}
          style={styles.exportButton}
        >
          Exportar
        </Button>
      </View>

      <Card style={styles.infoCard} elevation={0}>
        <Card.Content style={styles.infoContent}>
          <View style={styles.productMainInfo}>
            <Avatar.Icon 
              size={64} 
              icon="package-variant-closed" 
              style={{ backgroundColor: theme.colors.primaryContainer }} 
              color={theme.colors.primary}
            />
            <View style={styles.nameSection}>
              <Text variant="headlineMedium" style={styles.productName}>{product?.name}</Text>
              <View style={styles.skuRow}>
                <Chip mode="outlined" style={styles.skuChip} textStyle={styles.skuText}>
                  SKU: {product?.sku}
                </Chip>
                <Chip icon="tag-outline" style={styles.categoryChip}>
                  ID: {product?.id}
                </Chip>
              </View>
            </View>
          </View>

          <Divider style={styles.divider} />

          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text variant="labelSmall" style={styles.statLabel}>STOCK MÍNIMO</Text>
              <Text variant="titleLarge" style={styles.statValue}>{product?.min_stock || 0}</Text>
            </View>
            <View style={styles.statItem}>
              <Text variant="labelSmall" style={styles.statLabel}>UNIDAD</Text>
              <Text variant="titleLarge" style={styles.statValue}>PZA</Text>
            </View>
            <View style={styles.statItem}>
              <Text variant="labelSmall" style={styles.statLabel}>CATEGORÍA</Text>
              <Text variant="titleLarge" style={styles.statValue}>General</Text>
            </View>
            <View style={styles.statItem}>
              <Text variant="labelSmall" style={styles.statLabel}>COSTO PROM.</Text>
              <Text variant="titleLarge" style={[styles.statValue, { color: '#10B981' }]}>$0.00</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      <Text variant="titleMedium" style={styles.sectionTitle}>Historial de Movimientos</Text>
      
      <Card style={styles.tableCard} elevation={0}>
        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
          <View>
            <DataTable style={styles.dataTable}>
              <DataTable.Header style={styles.tableHeader}>
                <DataTable.Title style={{width: 180}}>FECHA Y HORA</DataTable.Title>
                <DataTable.Title style={{width: 140}}>TIPO</DataTable.Title>
                <DataTable.Title numeric style={{width: 100}}>CANTIDAD</DataTable.Title>
                <DataTable.Title numeric style={{width: 100}}>SALDO</DataTable.Title>
                <DataTable.Title style={{width: 120}}>ALMACÉN</DataTable.Title>
                <DataTable.Title style={{width: 120}}>UBICACIÓN</DataTable.Title>
              </DataTable.Header>

              {ledger.map((item) => {
                const typeStyle = getTypeStyle(item.type);
                const dateInfo = formatDate(item.created_at);
                return (
                  <DataTable.Row key={item.id} style={styles.tableRow}>
                    <DataTable.Cell style={{width: 180}}>
                      <View>
                        <Text variant="bodyMedium" style={{ fontWeight: '500' }}>{dateInfo.date}</Text>
                        <Text variant="bodySmall" style={{ color: '#6B7280' }}>{dateInfo.time}</Text>
                      </View>
                    </DataTable.Cell>
                    <DataTable.Cell style={{width: 140}}>
                      <View style={[styles.typeBadge, { backgroundColor: typeStyle.bg }]}>
                        <IconButton icon={typeStyle.icon} size={14} iconColor={typeStyle.color} style={{ margin: 0 }} />
                        <Text variant="labelSmall" style={{ color: typeStyle.color, fontWeight: '700' }}>
                          {typeStyle.label}
                        </Text>
                      </View>
                    </DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 100}}>
                      <Text style={{ 
                        color: item.quantity > 0 ? '#10B981' : '#EF4444', 
                        fontWeight: 'bold',
                        fontSize: 15
                      }}>
                        {item.quantity > 0 ? '+' : ''}{item.quantity}
                      </Text>
                    </DataTable.Cell>
                    <DataTable.Cell numeric style={{width: 100}}>
                      <Text style={{ fontWeight: '700', fontSize: 15 }}>{item.new_balance}</Text>
                    </DataTable.Cell>
                    <DataTable.Cell style={{width: 120}}>
                      <Chip compact style={styles.warehouseChip}>WH-{item.warehouse_id}</Chip>
                    </DataTable.Cell>
                    <DataTable.Cell style={{width: 120}}>
                      <Text variant="bodyMedium">{item.location_id ? `L-${item.location_id}` : '—'}</Text>
                    </DataTable.Cell>
                  </DataTable.Row>
                );
              })}

              {ledger.length === 0 && (
                <View style={styles.emptyState}>
                  <Avatar.Icon size={48} icon="database-off" style={{ backgroundColor: '#F3F4F6' }} color="#9CA3AF" />
                  <Text variant="bodyLarge" style={{ marginTop: 12, color: '#6B7280' }}>No hay movimientos registrados.</Text>
                </View>
              )}
            </DataTable>
          </View>
        </ScrollView>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContent: {
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 16,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: '#6B7280',
    marginTop: -2,
  },
  exportButton: {
    borderRadius: 12,
  },
  infoCard: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    marginBottom: 32,
  },
  infoContent: {
    padding: 24,
  },
  productMainInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  nameSection: {
    flex: 1,
  },
  productName: {
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  skuRow: {
    flexDirection: 'row',
    gap: 8,
  },
  skuChip: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
  },
  skuText: {
    fontWeight: '700',
    color: '#374151',
  },
  categoryChip: {
    backgroundColor: 'transparent',
  },
  divider: {
    marginVertical: 24,
    backgroundColor: '#F3F4F6',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 16,
  },
  statItem: {
    flex: 1,
    minWidth: 120,
  },
  statLabel: {
    color: '#6B7280',
    fontWeight: '700',
    marginBottom: 4,
  },
  statValue: {
    fontWeight: '800',
    color: '#111827',
  },
  sectionTitle: {
    fontWeight: '700',
    color: '#374151',
    marginBottom: 16,
  },
  tableCard: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    overflow: 'hidden',
  },
  dataTable: {
    minWidth: 800,
  },
  tableHeader: {
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tableRow: {
    borderBottomWidth: 1,
    borderBottomColor: '#F9FAFB',
    height: 64,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 10,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  warehouseChip: {
    backgroundColor: '#EEF2FF',
    height: 24,
  },
  emptyState: {
    padding: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
