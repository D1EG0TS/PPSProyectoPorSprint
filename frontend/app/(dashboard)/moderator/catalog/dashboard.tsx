import React from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Text, Card, IconButton, Divider } from 'react-native-paper';
import { PieChart, BarChart } from 'react-native-chart-kit';
import { useInternalCatalog } from '@/hooks/useInternalCatalog';
import { Colors } from '@/constants/Colors';

const screenWidth = Dimensions.get('window').width;

export default function CatalogDashboardScreen() {
  const { items, loading, metrics } = useInternalCatalog();

  if (loading) {
    return (
      <View style={styles.center}>
        <Text>Loading dashboard...</Text>
      </View>
    );
  }

  // Aggregate data for charts
  
  // Stock by Category
  const categoryCount: Record<string, number> = {};
  items.forEach((item: any) => {
    const catName = item.category?.name || 'Uncategorized';
    categoryCount[catName] = (categoryCount[catName] || 0) + item.total_stock;
  });

  const pieData = Object.keys(categoryCount).map((name, index) => ({
    name,
    population: categoryCount[name],
    color: [Colors.primary, Colors.secondary, Colors.warning, Colors.success, Colors.error][index % 5],
    legendFontColor: '#7F7F7F',
    legendFontSize: 12,
  }));

  // Warehouse Stock Distribution
  const warehouseStock: Record<string, number> = {};
  items.forEach((item: any) => {
    if ('stock_by_warehouse' in item) {
      item.stock_by_warehouse.forEach((w: any) => {
        warehouseStock[w.warehouse_name] = (warehouseStock[w.warehouse_name] || 0) + w.quantity;
      });
    }
  });

  const warehouseLabels = Object.keys(warehouseStock);
  const warehouseValues = Object.values(warehouseStock);

  const barData = {
    labels: warehouseLabels,
    datasets: [
      {
        data: warehouseValues,
      },
    ],
  };

  const chartConfig = {
    backgroundGradientFrom: '#fff',
    backgroundGradientTo: '#fff',
    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    strokeWidth: 2,
    barPercentage: 0.5,
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>Dashboard de Inventario</Text>
        <Text variant="bodySmall" style={styles.subtitle}>Análisis de stock y distribución global</Text>
      </View>

      <View style={styles.kpiContainer}>
        <KPICard label="Total Ítems" value={metrics.totalProducts} icon="package-variant" color="#007AFF" />
        <KPICard 
          label="Stock Bajo" 
          value={metrics.lowStockCount} 
          icon="alert-octagon" 
          color={metrics.lowStockCount > 0 ? '#FF3B30' : '#8E8E93'} 
        />
        <KPICard 
          label="Valor Total" 
          value={`$${metrics.inventoryValue.toLocaleString()}`} 
          icon="currency-usd" 
          color="#34C759" 
        />
      </View>

      <View style={styles.chartsGrid}>
        <Card style={styles.chartCard} elevation={0}>
          <Card.Title 
            title="Stock por Categoría" 
            titleStyle={styles.chartTitle}
            left={(props) => <IconButton {...props} icon="chart-pie" iconColor="#8E8E93" />}
          />
          <Divider style={styles.divider} />
          <Card.Content style={styles.chartContent}>
            <PieChart
              data={pieData}
              width={screenWidth > 600 ? (screenWidth / 2) - 80 : screenWidth - 64}
              height={220}
              chartConfig={chartConfig}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </Card.Content>
        </Card>

        <Card style={styles.chartCard} elevation={0}>
          <Card.Title 
            title="Distribución por Almacén" 
            titleStyle={styles.chartTitle}
            left={(props) => <IconButton {...props} icon="home-city-outline" iconColor="#8E8E93" />}
          />
          <Divider style={styles.divider} />
          <Card.Content style={styles.chartContent}>
            {warehouseLabels.length > 0 ? (
              <BarChart
                data={barData}
                width={screenWidth > 600 ? (screenWidth / 2) - 80 : screenWidth - 64}
                height={220}
                yAxisLabel=""
                yAxisSuffix=""
                chartConfig={chartConfig}
                verticalLabelRotation={0}
                style={{
                  marginVertical: 8,
                  borderRadius: 12,
                }}
              />
            ) : (
              <View style={styles.emptyChart}>
                <Text variant="bodyMedium" style={{ color: '#8E8E93' }}>No hay datos de almacenes disponibles</Text>
              </View>
            )}
          </Card.Content>
        </Card>
      </View>
    </ScrollView>
  );
}

const KPICard = ({ label, value, icon, color }: { label: string, value: string | number, icon: string, color: string }) => (
  <Card style={styles.kpiCard} elevation={0}>
    <Card.Content style={styles.kpiContent}>
      <View style={[styles.kpiIconBox, { backgroundColor: color + '15' }]}>
        <IconButton icon={icon} iconColor={color} size={24} style={{ margin: 0 }} />
      </View>
      <View>
        <Text variant="labelSmall" style={styles.kpiLabel}>{label.toUpperCase()}</Text>
        <Text variant="headlineSmall" style={[styles.kpiValue, { color: color === '#8E8E93' ? '#1C1C1E' : color }]}>
          {value}
        </Text>
      </View>
    </Card.Content>
  </Card>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    padding: 24,
  },
  header: {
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
  kpiContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
    flexWrap: 'wrap',
  },
  kpiCard: {
    flex: 1,
    minWidth: 200,
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D1D1D6',
  },
  kpiContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
  },
  kpiIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  kpiLabel: {
    color: '#8E8E93',
    fontWeight: '600',
    fontSize: 10,
  },
  kpiValue: {
    fontWeight: '700',
  },
  chartsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  chartCard: {
    flex: 1,
    minWidth: 300,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D1D1D6',
    overflow: 'hidden',
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  chartContent: {
    padding: 16,
    alignItems: 'center',
  },
  divider: {
    backgroundColor: '#F2F2F7',
  },
  emptyChart: {
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  }
});
